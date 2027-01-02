import { siteId, scope, customerScope } from './sites.js';
import { queueBooking } from './shipping.js';
import { stock, verifyPools } from './stock.js';
export { stock };
import { discounts } from './discounts.js';
import { Record } from './records.js';
import mongoose from 'mongoose';
import { createHash, randomUUID, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { Product } from '../database/index.js';
import { HttpError } from '../common/index.js';
import { currentUser } from '../helper/sessions.js';
import { Cart, Order, Settings, settings, publicSettings } from './models.js';
import { changed } from './events.js';
import { createPayment } from './payments.js';

const hash = (value) => createHash('sha256').update(value).digest('hex');
const id = z.string().regex(/^[a-f0-9]{24}$/);
const line = z.strictObject({ variant: id, qty: z.number().int().min(1).max(99) });
const lines = z
  .array(line)
  .max(40)
  .refine((items) => new Set(items.map((r) => r.variant)).size === items.length);
export const basket = z.strictObject({ lines });
const method = z.enum(['cod', 'razorpay']);
const clean = (min, max) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .regex(/^[^<>\p{Cc}]+$/u);
const contact = z.strictObject({
  state: clean(2, 80).optional(),
  landmark: z.string().trim().max(150).optional(),
  country: z.literal('India').optional(),
  name: clean(2, 80),
  address: clean(5, 280),
  city: clean(2, 80),
  pin: z.string().regex(/^[1-9]\d{5}$/),
  phone: z.string().regex(/^(?:\+91)?[6-9]\d{9}$/),
  email: z.string().email().max(254).toLowerCase(),
});
export const pricing = z.strictObject({
  lines,
  method,
  code: z.string().trim().max(32).toUpperCase().optional(),
});
export const checkout = pricing.extend({
  buyerInfo: contact,
  requestId: z.uuid(),
  quote: z.string().regex(/^[a-f0-9]{64}$/),
});
export const manualPrice = pricing.extend({ method: z.enum(['cod', 'prepaid']) });
export const manualOrder = checkout
  .extend({
    method: manualPrice.shape.method,
    buyerInfo: contact.extend({ email: z.union([contact.shape.email, z.literal('')]).optional() }),
    orderCategory: z.string().trim().max(80).optional(),
    paymentReference: z.string().trim().max(120).optional(),
  })
  .refine((x) => x.method !== 'prepaid' || !!x.paymentReference, 'Enter the payment receipt reference.');
export async function identify(req, res, next) {
  const user = await currentUser(req.cookies.bn_site_access);
  if (user?.role === 'customer' && (user.scope || null) === customerScope(req)) req.customer = user;
  let guest = req.cookies.bn_basket;
  if (!/^[0-9a-f]{64}$/.test(guest || '')) {
    guest = randomBytes(32).toString('hex');
    res.cookie('bn_basket', guest, {
      httpOnly: true,
      sameSite: 'strict',
      secure: req.app.locals.config.secure,
      maxAge: 2592000000,
      path: '/',
    });
  }
  req.buyer = hash((scope(req).site || '') + String(req.customer?._id || guest));
  next();
}
export async function cart(req, res) {
  const key = req.buyer;
  if (req.method === 'PUT') {
    const before = await Cart.findById(key).lean();
    const old = before?.lines || [],
      next = req.body.lines;
    const ids = [...new Set([...old, ...next].map((l) => l.variant))];
    const products = await Product.find({ ...scope(req), 'variants._id': { $in: ids } }).lean();
    const find = (id) => products.find((p) => p.variants.some((v) => String(v._id) === id));
    const quantity = (rows, id) => rows.find((l) => l.variant === id)?.qty || 0;
    const total = next.reduce(
      (n, l) =>
        n + l.qty * (find(l.variant)?.variants.find((v) => String(v._id) === l.variant)?.pricePaise || 0),
      0,
    );
    const changes = ids.flatMap((id) => {
      const p = find(id),
        diff = quantity(next, id) - quantity(old, id);
      if (!diff || !p) return [];
      return [
        {
          ...scope(req),
          kind: 'activity',
          value: {
            name: req.customer?.name || 'Guest',
            action: diff > 0 ? 'Added' : 'Removed',
            product: p.name,
            size: p.variants.find((v) => String(v._id) === id).label,
            qty: Math.abs(diff),
            total,
          },
        },
      ];
    });
    await Cart.updateOne(
      { _id: key },
      { $set: { lines: req.body.lines, expires: new Date(Date.now() + 2592000000) } },
      { upsert: true },
    );
    if (changes.length) {
      await Record.insertMany(changes);
      changed('operations', scope(req).site);
    }
  }
  const data = await Cart.findById(key).lean();
  res.json({
    lines: data?.lines || [],
    user: req.customer ? { name: req.customer.name, email: req.customer.email } : null,
  });
}
const conflict = (message) => new HttpError(409, message);
export async function compute({ lines, method, code = '' }, s, session = null) {
  const prefs = publicSettings(s);
  if (method !== 'prepaid' && !prefs[method])
    throw conflict('This payment method is unavailable. Check payment settings.');
  if (!lines.length) throw new HttpError(422, 'Your cart is empty.');
  const products = await Product.find({
    site: s._id === 'store' ? null : s._id,
    archived: false,
    published: true,
    'variants._id': { $in: lines.map((l) => l.variant) },
  })
    .session(session)
    .lean();
  const items = lines.map(({ variant, qty }) => {
    const p = products.find((p) => p.variants.some((v) => String(v._id) === variant));
    const v = p?.variants.find((v) => String(v._id) === variant);
    if (!p || v.stock < qty)
      throw conflict('A size is unavailable or has insufficient stock. Review your cart.');
    return {
      product: String(p._id),
      name: p.name,
      category: p.category || '',
      gst: p.gst || 0,
      hsn: p.hsn || '',
      variant,
      size: v.label,
      qty,
      unit: v.pricePaise,
    };
  });
  const subtotal = items.reduce((a, i) => a + i.unit * i.qty, 0);
  const promo = await discounts(s._id === 'store' ? null : s._id, items, subtotal, method, code, session, s);
  const charge =
    method === 'cod'
      ? s.feeType === 'percent'
        ? Math.round(((subtotal - promo.discount) * s.fee) / 10000)
        : s.fee
      : 0;
  const extras = items.filter((i) => !products.some((p) => String(p._id) === i.product));
  if (extras.length)
    products.push(
      ...(await Product.find({
        site: s._id === 'store' ? null : s._id,
        _id: { $in: extras.map((i) => i.product) },
      })
        .session(session)
        .lean()),
    );
  verifyPools(items, products);
  const gstIncluded = Math.round(
    items.reduce(
      (s, l) => s + (l.qty * l.unit * (1 - promo.discount / subtotal) * (l.gst || 0)) / (100 + (l.gst || 0)),
      0,
    ),
  );
  const total = subtotal + charge + promo.shipping - promo.discount;
  if (method === 'razorpay' && total < 100) throw conflict('Online payment requires at least ₹1.');
  const data = { method, gstIncluded, lines: items, subtotal, charge, ...promo, total };
  return { ...data, quote: hash(JSON.stringify(data)) };
}
export async function quote(req, res) {
  res.json(await compute(req.body, await settings(siteId(req))));
}
export async function transition(order, state, session) {
  if (['cancelled', 'returned'].includes(state) && !order.released) {
    await stock(order, 1, session);
    order.released = true;
  }
  if (state === 'delivered' && order.method === 'cod') order.payment = 'paid';
  order.status = state;
  order.revision++;
  order.history.push({ state, date: new Date() });
  await order.save({ session });
}
export function receipt(order) {
  return {
    number: order.number,
    total: order.total,
    payment: order.payment,
    status: order.status,
    ...(order.method === 'razorpay' &&
    order.payment === 'pending' &&
    order.status === 'pending' &&
    order.providerOrder
      ? {
          gateway: {
            key: process.env.RAZORPAY_KEY_ID,
            order_id: order.providerOrder,
            amount: order.total,
            currency: 'INR',
          },
        }
      : {}),
  };
}
export async function place(req, res) {
  const { buyerInfo, requestId } = req.body,
    key = hash(req.buyer + ':' + requestId);
  const existing = await Order.findOne({ ...scope(req), key });
  if (existing) return res.json(receipt(existing));
  const number = 'BN-' + randomBytes(7).toString('hex').toUpperCase();
  const website =
    req.website?.brand?.name ||
    (await req.app.locals.resolveSite?.(req)) ||
    req.app.locals.site ||
    'BlockNest Shop';
  const source = new URL(req.storeOrigin || req.app.locals.origin || req.app.locals.config.publicUrl).host;
  await settings(siteId(req));
  let order;
  try {
    await mongoose.connection.transaction(async (session) => {
      // Serialize order acceptance with disabling payment methods and fee edits.
      const s = await Settings.findByIdAndUpdate(
        siteId(req),
        { $inc: { serial: 1 } },
        { session, returnDocument: 'after' },
      );
      const { quote, ...data } = await compute(req.body, s, session);
      if (req.body.quote !== quote) throw conflict('Your total changed. Review and confirm the new amount.');
      await stock({ ...data, ...scope(req) }, -1, session);
      order = new Order({
        ...data,
        ...scope(req),
        manual: Boolean(req.manual),
        orderCategory: req.body.orderCategory,
        paymentReference: req.body.paymentReference,
        storeOwner: req.website?.owner,
        key,
        number,
        buyer: req.buyer,
        customerId: req.customer?._id,
        source,
        website,
        buyerInfo,
        status: data.method === 'prepaid' ? 'paid' : 'pending',
        payment: data.method === 'cod' ? 'due' : data.method === 'prepaid' ? 'paid' : 'pending',
        released: false,
        ...(data.method === 'razorpay'
          ? { expires: new Date(Date.now() + 900000) }
          : { 'mail.next': new Date() }),
        history: [{ state: data.method === 'prepaid' ? 'paid' : 'pending', date: new Date() }],
      });
      if (order.payment !== 'pending') await queueBooking(order, session);
      await order.save({ session });
      await Cart.deleteOne({ _id: req.buyer }, { session });
    });
  } catch (e) {
    const prior = await Order.findOne({ ...scope(req), key });
    if (prior) return res.json(receipt(prior));
    if (e.code === 20)
      throw new HttpError(503, 'Checkout needs a MongoDB replica set. See the local setup guide.');
    throw e;
  }
  changed('catalog', scope(req).site);
  if (order.method === 'razorpay') order = await createPayment(order);
  res.status(201).json(receipt(order));
}
export async function expireOrders() {
  const due = await Order.find({ expires: { $lte: new Date() }, status: 'pending', payment: 'pending' })
    .limit(30)
    .select('_id');
  for (const row of due)
    await mongoose.connection.transaction(async (session) => {
      const order = await Order.findOne({ _id: row._id, status: 'pending', payment: 'pending' }).session(
        session,
      );
      if (order) {
        order.payment = 'expired';
        await transition(order, 'cancelled', session);
      }
    });
  if (due.length) changed();
}
