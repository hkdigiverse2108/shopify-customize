import { Carrier } from './shipping.js';
import { scope, siteId, customerScope } from './sites.js';
import { Record } from './records.js';
import mongoose from 'mongoose';
import { z } from 'zod';
import { User, Product } from '../database/index.js';
import { HttpError } from '../common/index.js';
import { Order, Settings, settings, publicSettings, razorReady } from './models.js';
import { transition } from './checkout.js';
import { changed } from './events.js';
const prefs = z.strictObject({
  cod: z.boolean(),
  razorpay: z.boolean(),
  feeType: z.enum(['flat', 'percent']).optional(),
  prepaidType: z.enum(['flat', 'percent']).optional(),
  prepaidValue: z.number().int().min(0).max(10000000).optional(),
  fee: z.number().int().min(0).max(10000000),
  revision: z.number().int().positive(),
});
const next = {
  pending: ['packed', 'cancelled'],
  paid: ['packed'],
  packed: ['shipped'],
  shipped: ['delivered', 'out for delivery', 'returned'],
  'out for delivery': ['delivered', 'returned'],
  delivered: ['refunded'],
};
function options(o) {
  if (o.payment === 'pending' || o.status === 'cancelled') return [];
  const list = next[o.status] || [];
  return o.method === 'razorpay' ? list.filter((s) => s !== 'refunded') : list;
}
const stale = () => new HttpError(409, 'This record changed. Reload before editing.');
export async function changeStatus(req, res) {
  const { status, revision, courier, awb, tracking, selloshipId = '' } = req.body;
  if (!Number.isInteger(revision) || !/^BN-[A-Z0-9]{14}$/.test(req.params.number)) throw stale();
  await mongoose.connection.transaction(async (session) => {
    const order = await Order.findOne({ ...scope(req), number: req.params.number, revision }).session(
      session,
    );
    if (!order) throw stale();
    if (order.shippingLock) throw new HttpError(409, 'A carrier operation is in progress.');
    if (
      order.carrierMode &&
      order.awb &&
      (status === 'cancelled' || (courier !== undefined && awb !== order.awb))
    )
      throw new HttpError(409, 'Cancel the active waybill first.');
    if (courier !== undefined) {
      if (
        ![courier, awb, tracking, selloshipId].every((v) => typeof v === 'string' && v.length <= 300) ||
        (tracking && !/^https:\/\//.test(tracking))
      )
        throw new HttpError(422, 'Check the shipment and HTTPS tracking link.');
      Object.assign(order, { courier, awb, tracking, selloshipId });
      if (!status) {
        order.revision++;
        await order.save({ session });
        return;
      }
    }
    if (!options(order).includes(status)) throw stale();
    if (status === 'refunded') order.payment = 'refunded';
    await transition(order, status, session);
  });
  changed('catalog', scope(req).site);
  res.sendStatus(204);
}
export async function paymentSettings(req, res) {
  const input = prefs.safeParse(req.body);
  if (!input.success) throw new HttpError(422, 'Enter a valid COD fee.');
  const { revision, ...body } = input.data;
  body.feeType ||= 'flat';
  if (
    (body.feeType === 'percent' && body.fee > 10000) ||
    (body.prepaidType === 'percent' && body.prepaidValue > 10000) ||
    Boolean(body.prepaidType) !== (body.prepaidValue !== undefined)
  )
    throw new HttpError(422, 'Set a discount type and keep percentages within 0 to 100.');
  if (body.razorpay && !razorReady())
    throw new HttpError(422, 'Set all three Razorpay keys before enabling it.');
  await settings(siteId(req));
  const item = await Settings.findOneAndUpdate(
    { _id: siteId(req), revision },
    { $set: body, $inc: { revision: 1 } },
    { returnDocument: 'after' },
  );
  if (!item) throw stale();
  changed('payments', scope(req).site);
  res.json(publicSettings(item));
}
export async function dashboard(req, res) {
  const [profile, s, orders, people, catalog] = await Promise.all([
    Carrier.findById(siteId(req)).select('settings.courier settings.enabled settings.mode').lean(),
    settings(siteId(req)),
    Order.find(scope(req)).select('-buyer -key -_id -storeOwner').sort({ createdAt: -1 }).lean(),
    User.find({ role: 'customer', scope: customerScope(req) })
      .select('name email createdAt')
      .lean(),
    Product.find({ ...scope(req), archived: false })
      .select('name variants category slug published images badge stockMode pieces gst')
      .lean(),
  ]);
  const low = catalog.flatMap((p) =>
    p.stockMode === 'shared'
      ? p.pieces <= 5
        ? [{ name: p.name, size: 'Pieces', stock: p.pieces }]
        : []
      : p.variants.filter((v) => v.stock <= 5).map((v) => ({ name: p.name, size: v.label, stock: v.stock })),
  );
  const records = await Record.find({ ...scope(req), kind: { $ne: 'activity' } })
    .sort({ createdAt: -1 })
    .lean();
  const activity = await Record.find({ ...scope(req), kind: 'activity' })
    .sort({ createdAt: -1 })
    .limit(1000)
    .lean();

  res.json({
    carrier: profile?.settings,
    records,
    activity,
    catalog,
    preferences: publicSettings(s),
    ready: razorReady(),
    people,
    low,
    revenue: orders.reduce((t, o) => t + (o.payment === 'paid' ? o.total : 0), 0),
    orders: orders.map((o) => ({ ...o, options: options(o) })),
  });
}
export async function history(req, res) {
  if (!req.customer) throw new HttpError(401, 'Sign in as a customer.');
  res.json({
    orders: await Order.find({ ...scope(req), customerId: req.customer._id })
      .sort({ createdAt: -1 })
      .select('courier awb tracking number createdAt lines total status payment method charge')
      .lean(),
  });
}
