// Courier contracts vary by account. Endpoint paths and credentials never come from storefront requests.
import mongoose, { Schema, model } from 'mongoose';
import {
  createHash,
  randomBytes,
  createCipheriv,
  createDecipheriv,
  createHmac,
  timingSafeEqual,
} from 'node:crypto';
import { z } from 'zod';
import { Order } from './models.js';
import { HttpError } from '../common/index.js';
import { changed } from './events.js';
import { scope, siteId } from './sites.js';
import { transition } from './checkout.js';
import { limitRequests } from '../helper/security.js';

const profile = new Schema(
  {
    _id: String,
    settings: Schema.Types.Mixed,
    secrets: String,
    revision: Number,
    verified: Date,
    connection: String,
  },
  { timestamps: true },
);
export const Carrier = model('StoreCarrier', profile);
const logSchema = new Schema({
  site: String,
  mode: String,
  action: String,
  number: String,
  awb: String,
  ok: Boolean,
  code: Number,
  ms: Number,
  message: String,
  at: { type: Date, expires: 1296000, default: Date.now },
});
logSchema.index({ site: 1, at: -1 });
const Log = model('CourierLog', logSchema);
const str = z.string().trim().max(240),
  number = z.string().regex(/^BN-[A-F0-9]{14}$/),
  pin = z.string().regex(/^[1-9]\d{5}$/);
const address = z.strictObject({
  name: str,
  phone: str,
  email: str,
  line1: str,
  line2: str,
  pin: str,
  city: str,
  state: str,
  id: str,
});
const size = z.number().positive().max(1000000);
const preferences = z.strictObject({
  mode: z.enum(['sandbox', 'live']),
  enabled: z.boolean(),
  auto: z.boolean(),
  service: z.enum(['Air', 'Surface']),
  username: str,
  courier: str,
  courierId: str,
  vendor: str,
  weight: size,
  length: size,
  width: size,
  height: size,
  pickup: address,
  returns: address,
  same: z.boolean(),
});
const cost = z.strictObject({
  from: pin,
  to: pin,
  kg: size,
  method: z.enum(['cod', 'prepaid']),
  amount: z.number().nonnegative().max(1e8),
});
const fail = (message, status = 422) => {
  throw new HttpError(status, message);
};
const validate = (schema, body) => {
  const r = schema.safeParse(body);
  if (!r.success) fail('Check ' + (r.error.issues[0]?.path.join(' / ') || 'the form fields') + ' and retry.');
  return r.data;
};
const master = () =>
  /^[a-f0-9]{64}$/i.test(process.env.SHIP_SECRET_KEY || '')
    ? Buffer.from(process.env.SHIP_SECRET_KEY, 'hex')
    : null;
function protect(id, data) {
  if (!master()) fail('Set SHIP_SECRET_KEY on the server before saving credentials.');
  const iv = randomBytes(12),
    cipher = createCipheriv('aes-256-gcm', master(), iv);
  cipher.setAAD(Buffer.from(id));
  return Buffer.concat([
    iv,
    cipher.update(JSON.stringify(data)),
    cipher.final(),
    cipher.getAuthTag(),
  ]).toString('base64');
}
function secrets(row) {
  if (!row?.secrets) return {};
  try {
    const b = Buffer.from(row.secrets, 'base64'),
      cipher = createDecipheriv('aes-256-gcm', master(), b.subarray(0, 12));
    cipher.setAAD(Buffer.from(row._id));
    cipher.setAuthTag(b.subarray(-16));
    return JSON.parse(Buffer.concat([cipher.update(b.subarray(12, -16)), cipher.final()]).toString());
  } catch {
    fail('The server key cannot open these carrier credentials.', 503);
  }
}
const base = (mode) => process.env[mode === 'live' ? 'SHIP_LIVE_BASE' : 'SHIP_SANDBOX_BASE'] || '';
const paths = {
  test: 'test',
  rate: 'shipping_charges',
  book: 'waybill',
  sync: 'waybillDetails',
  manifest: 'manifest',
  reverse: 'reversePickup',
  cancel: 'cancel',
};
const config = () => {
  const cfg = JSON.parse(process.env.SHIP_CONTRACT_JSON || '{}');
  return { ...cfg, paths: { ...paths, ...cfg.paths } };
};
const connection = (mode) =>
  createHash('sha256')
    .update(JSON.stringify([base(mode), process.env.SHIP_CONTRACT_JSON || '']))
    .digest('hex');
const verified = (row) =>
  row?.verified && row.connection === connection(row.settings.mode) ? row.verified : null;
function read(data, path) {
  return path.split('.').reduce((o, k) => (o && Object.hasOwn(o, k) ? o[k] : undefined), data);
}
function payload(template, data) {
  if (typeof template === 'string' && template.startsWith('$')) return read(data, template.slice(1));
  if (Array.isArray(template)) return template.map((e) => payload(e, data));
  if (template && typeof template === 'object')
    return Object.fromEntries(Object.entries(template).map(([k, v]) => [k, payload(v, data)]));
  return template;
}
const safeLink = (s) => {
  try {
    const u = new URL(s);
    if (u.protocol === 'https:' && !u.username && !u.password && s.length <= 300) return u.href;
  } catch {}
  return '';
};
async function call(row, action, body, send = fetch) {
  const s = row.settings,
    endpoint = base(s.mode);
  if (!endpoint) fail('Set the server URL for ' + s.mode + ' mode first.');
  const cfg = config(),
    url = new URL(endpoint);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash)
    fail('The configured carrier URL must be HTTPS.');
  const path = cfg.paths[action];
  if (!/^[\w/-]+$/.test(path)) fail('Invalid carrier endpoint mapping.');
  url.pathname = url.pathname.replace(/\/$/, '') + '/' + path.replace(/^\//, '');
  const { password } = secrets(row);
  if (!password) fail('Save the carrier password or API token first.');
  const headers = {};
  if (cfg.auth === 'bearer') headers.Authorization = 'Bearer ' + password;
  else if (cfg.auth === 'token') headers.Authorization = password;
  else if (cfg.auth !== 'body')
    headers.Authorization = 'Basic ' + Buffer.from(s.username + ':' + password).toString('base64');
  if (['book', 'reverse', 'cancel'].includes(action))
    headers['Idempotency-Key'] = [row._id, s.mode, body.order_id, action, body.attempt || 0].join('-');
  const input = { ...body, ...(cfg.auth === 'body' ? { username: s.username, password } : {}) };
  const fields = cfg.requests?.[action] ? payload(cfg.requests[action], input) : input;
  headers['Content-Type'] = cfg.format === 'form' ? 'application/x-www-form-urlencoded' : 'application/json';
  const content =
    cfg.format === 'form'
      ? new URLSearchParams(
          Object.entries(fields).map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : v]),
        )
      : JSON.stringify(fields);
  const response = await send(url.href, {
    method: 'POST',
    body: content,
    headers,
    redirect: 'error',
    signal: AbortSignal.timeout(9000),
  });
  if (!response.ok)
    throw Object.assign(
      new HttpError(
        502,
        'Carrier returned HTTP ' + response.status + '. Check credentials and endpoint settings.',
      ),
      { carrierStatus: response.status },
    );
  const json = await response.json();
  const out = cfg.responses?.[action] ? payload(cfg.responses[action], json) : json;
  if (![true, 1, '1', 'success'].includes(out?.success))
    throw Object.assign(
      new HttpError(
        502,
        'Carrier declined the request or returned an unrecognized response. Verify the account mapping.',
      ),
      { carrierStatus: response.status },
    );
  const data = Array.isArray(out.data) ? out.data[0] : out.data || out;
  return { data, code: response.status };
}
export async function audit(site, action, details, task) {
  const start = Date.now();
  try {
    const value = await task();
    await Log.create({
      site,
      action,
      ...details,
      ok: true,
      code: value?.code || 200,
      ms: Date.now() - start,
      message: value?.message || 'Completed',
      awb: value?.awb || details.awb,
    }).catch(() => {});
    return value;
  } catch (e) {
    const known = e instanceof HttpError;
    const message = known ? e.message : 'Courier unavailable. Check the connection and response format.';
    await Log.create({
      site,
      action,
      ...details,
      ok: false,
      code: known ? e.carrierStatus || e.status || 502 : 502,
      ms: Date.now() - start,
      message,
    }).catch(() => {});
    if (known) throw e;
    fail(message, 502);
  }
}
function ready(s) {
  if (!s.username) fail('Enter the Selloship username.');
  for (const a of s.same ? [s.pickup] : [s.pickup, s.returns]) {
    if (
      !a.name ||
      !a.line1 ||
      !a.city ||
      !a.state ||
      !pin.safeParse(a.pin).success ||
      !/^([+]91)?[6-9]\d{9}$/.test(a.phone) ||
      (a.email && !z.email().safeParse(a.email).success)
    )
      fail(
        'Complete the warehouse name, Indian phone, address, PIN, city and state. Check the email if provided.',
      );
  }
}
function exposed(row) {
  const secret = secrets(row);
  return {
    settings: row?.settings,
    revision: row?.revision || 0,
    verified: verified(row),
    hasPassword: !!secret.password,
    hasWebhook: !!secret.webhook,
    canSaveSecret: !!master(),
    urls: { sandbox: base('sandbox'), live: base('live') },
  };
}
const states = ['packed', 'shipped', 'out for delivery', 'delivered'];
async function applyStatus(site, orderNo, awb, raw, mode) {
  const label = String(raw || '')
    .trim()
    .toLowerCase();
  const target =
    config().statuses?.[label] ||
    { 'in transit': 'shipped', out_for_delivery: 'out for delivery', 'rto delivered': 'returned' }[label] ||
    label;
  if (!['shipped', 'out for delivery', 'delivered', 'returned'].includes(target))
    fail('Status ignored. Configure the courier status mapping.');
  return mongoose.connection.transaction(async (session) => {
    const o = await Order.findOne({ site, number: orderNo, awb }).session(session);
    if (!o || !awb) fail('Order and waybill do not match.', 404);
    if (o.carrierMode && o.carrierMode !== mode)
      fail('This waybill belongs to a different environment.', 409);
    if (o.shippingLock) fail('A shipping action is in progress. Retry this status update.', 409);
    if (o.status === target || ['cancelled', 'refunded', 'returned', 'delivered'].includes(o.status))
      return 'Already processed';
    if (!['due', 'paid'].includes(o.payment)) fail('Payment is not confirmed.');
    if (target === 'returned' && !['shipped', 'out for delivery'].includes(o.status))
      fail('Confirm dispatch before recording a return.');
    if (target === 'returned') await transition(o, target, session);
    else {
      const i = states.indexOf(o.status),
        j = states.indexOf(target);
      if (j <= i) return 'Older status ignored';
      for (const state of states.slice(i + 1, j + 1)) await transition(o, state, session);
    }
    return 'Updated to ' + o.status;
  });
}
function shipment(s, o) {
  return {
    order_id: o.number,
    attempt: o.bookingCycle || 0,
    awb: o.awb || '',
    vendor_id: s.vendor,
    service_type: s.service,
    courier_id: s.courierId,
    courier: s.courier,
    weight_grams: s.weight,
    length_cm: s.length,
    width_cm: s.width,
    height_cm: s.height,
    pickup: s.pickup,
    return_address: s.same ? s.pickup : s.returns,
    customer: o.buyerInfo.toObject(),
    amount: o.total / 100,
    cod: o.method === 'cod' ? o.total / 100 : 0,
    items: o.lines.map((l) => ({
      name: l.name,
      pack: l.size,
      quantity: l.qty,
      price: l.unit / 100,
      hsn: l.hsn || '',
    })),
  };
}
export async function dispatch(site, action, number, send) {
  const row = await Carrier.findById(site || 'store').lean(),
    s = row?.settings;
  const o = await Order.findOne({ site, number });
  if (!o) fail('Order unavailable.', 404);
  return audit(site, action, { mode: s?.mode, number, awb: o.awb }, async () => {
    if (!s?.enabled || !verified(row)) fail('Enable and test the shipping connection first.');
    if (!['book', 'sync', 'manifest', 'reverse', 'cancel'].includes(action)) fail('Unknown action.');
    if (
      action === 'book' &&
      (o.awb || !['pending', 'paid', 'packed'].includes(o.status) || !['due', 'paid'].includes(o.payment))
    )
      fail('Only unbooked, confirmed orders can be booked.');
    if (action !== 'book' && !o.awb) fail('Save a waybill number first.');
    if (o.carrierMode && s.mode !== o.carrierMode) fail('Switch to the mode used to book this waybill.');
    if (action === 'reverse' && (o.status !== 'delivered' || o.returnAwb))
      fail('Reverse pickup needs a delivered order without a return booking.');
    if (action === 'cancel' && !['pending', 'paid', 'packed'].includes(o.status))
      fail('Only cancel a waybill before dispatch.');
    if (action === 'book' && (!o.buyerInfo.state || !o.buyerInfo.pin))
      fail('A state and PIN code are required to book this shipment.');
    const write = ['book', 'cancel', 'reverse'].includes(action);
    if (write) {
      const lock = await Order.updateOne(
        { _id: o._id, revision: o.revision, shippingLock: { $in: [null, ''] } },
        { $set: { shippingLock: action } },
      );
      if (!lock.modifiedCount) fail('A shipment action is in progress. Refresh the order.', 409);
    }
    try {
      const { data, code } = await call(
        row,
        action,
        action === 'book' || action === 'reverse'
          ? shipment(s, o)
          : { order_id: number, attempt: o.bookingCycle || 0, awb: o.awb, vendor_id: s.vendor },
        send,
      );
      const awb = String(data.awb || data.waybill || '').trim();
      if (awb && !/^[\w/-]{1,100}$/.test(awb)) fail('Invalid waybill in carrier response.', 502);
      if (action === 'sync') {
        if (awb && awb !== o.awb) fail('Returned waybill does not match.', 409);
        const message = await applyStatus(site, number, o.awb, data.status, s.mode);
        changed('catalog', site);
        return { message, code };
      }
      if (action === 'manifest') {
        const url = safeLink(data.url || data.manifest_url);
        if (!url) fail('Carrier did not provide a secure manifest link.', 502);
        return { url, message: 'Manifest ready', code };
      }
      if (action !== 'cancel' && !awb)
        fail('No waybill was returned. Check the carrier before retrying.', 502);
      const fields =
        action === 'cancel'
          ? { awb: '', tracking: '', carrierMode: '', selloshipId: '', autoState: 'cancelled' }
          : action === 'reverse'
            ? { returnAwb: awb }
            : {
                awb,
                courier: String(data.courier || s.courier || 'Selloship').slice(0, 100),
                tracking: safeLink(data.tracking_url),
                selloshipId: String(data.order_id || '').slice(0, 120),
                autoState: 'booked',
                carrierMode: s.mode,
              };
      const updated = await Order.updateOne(
        { _id: o._id, shippingLock: action },
        {
          $set: { ...fields, shippingLock: '' },
          $inc: { revision: 1, ...(action === 'cancel' ? { bookingCycle: 1 } : {}) },
        },
      );
      if (!updated.modifiedCount) fail('Order changed. Check the carrier before retrying.', 409);
      changed('operations', site);
      return {
        code,
        awb,
        message:
          action === 'cancel'
            ? 'Waybill cancelled. Order remains open.'
            : action === 'reverse'
              ? 'Return booked'
              : 'Waybill booked',
      };
    } finally {
      if (write) await Order.updateOne({ _id: o._id, shippingLock: action }, { $set: { shippingLock: '' } });
    }
  });
}
export function installCarrier(admin) {
  admin.get('/shipping', async (req, res) => res.json(exposed(await Carrier.findById(siteId(req)).lean())));
  admin.put('/shipping', async (req, res) => {
    if (req.staff) fail('Only the store owner can change carrier credentials.', 403);
    const id = siteId(req),
      row = await Carrier.findById(id).lean();
    const {
      settings: s,
      revision,
      password,
      webhook,
    } = validate(
      z.strictObject({
        settings: preferences,
        revision: z.number().int().nonnegative(),
        password: z.string().max(500),
        webhook: z.string().max(500),
      }),
      req.body,
    );
    if ((row?.revision || 0) !== revision) fail('Settings changed. Reopen delivery settings.', 409);
    const old = secrets(row),
      secret = { password: password || old.password, webhook: webhook || old.webhook };
    const changedAccount =
      row &&
      (s.mode !== row.settings.mode ||
        s.username !== row.settings.username ||
        s.vendor !== row.settings.vendor ||
        !!password);
    if (changedAccount && row.settings.mode !== s.mode && !password && old.password)
      fail('Re-enter credentials when changing mode.');
    if (row && row.settings.mode !== s.mode && old.webhook && (!webhook || old.webhook === webhook))
      fail('Use a separate webhook signing secret for each environment.');
    if (webhook && webhook.length < 16) fail('Use a webhook secret of at least 16 characters.');
    if (s.enabled) {
      ready(s);
      if (!secret.password || !base(s.mode))
        fail('Configure the server endpoint and save credentials before enabling.');
      if (changedAccount || !verified(row))
        fail('Save with shipping off and test the connection before enabling.');
    }
    if (s.auto && !s.enabled) fail('Enable shipping before automatic booking.');
    const fields = {
      settings: s,
      revision: revision + 1,
      secrets: secret.password || secret.webhook ? protect(id, secret) : '',
      verified: changedAccount ? null : verified(row),
    };
    const updated = await Carrier.findOneAndUpdate(
      { _id: id, revision },
      { $set: fields },
      { upsert: !row, returnDocument: 'after' },
    ).lean();
    if (!updated) fail('Settings changed. Reload this page.', 409);
    changed('operations', scope(req).site);
    res.json(exposed(updated));
  });
  admin.get('/shipping/logs', async (req, res) =>
    res.json(
      await Log.find({ ...scope(req), at: { $gt: new Date(Date.now() - 1296000000) } })
        .sort({ at: -1 })
        .select('-site')
        .lean(),
    ),
  );
  admin.post('/shipping/:action', limitRequests(20, 60000), async (req, res) => {
    const { action } = req.params,
      site = scope(req).site,
      row = await Carrier.findById(siteId(req)).lean();
    if (['test', 'rate'].includes(action)) {
      const r = await audit(site, action, { mode: row?.settings.mode }, async () => {
        if (!row) fail('Save your carrier settings first.');
        const body = action === 'test' ? {} : validate(cost, req.body);
        const { data, code } = await call(
          row,
          action,
          { ...body, vendor_id: row.settings.vendor },
          req.app.locals.carrierFetch,
        );
        if (action === 'test') {
          const done = await Carrier.updateOne(
            { _id: row._id, revision: row.revision },
            { $set: { verified: new Date(), connection: connection(row.settings.mode) } },
          );
          if (!done.matchedCount) fail('Settings changed during test.', 409);
          return { code, message: 'Connection verified' };
        }
        const rate = data.charge ?? data.amount;
        if (
          !['number', 'string'].includes(typeof rate) ||
          !String(rate).trim() ||
          !Number.isFinite(+rate) ||
          +rate < 0
        )
          fail('No valid rate was returned.', 502);
        return { code, message: 'Rate received', amount: +rate };
      });
      return res.json(r);
    }
    if (action === 'bulk') {
      const ids = validate(z.array(number).min(1).max(10), req.body.orders);
      const result = await Promise.allSettled(
        [...new Set(ids)].map((n) => dispatch(site, 'sync', n, req.app.locals.carrierFetch)),
      );
      return res.json({
        message:
          result.filter((r) => r.status === 'fulfilled').length +
          ' of ' +
          result.length +
          ' synced. Check API logs for details.',
      });
    }
    res.json(await dispatch(site, action, validate(number, req.body.number), req.app.locals.carrierFetch));
  });
}
export async function shippingHook(req, res) {
  const site = scope(req).site,
    row = await Carrier.findById(siteId(req)).lean();
  const secret = secrets(row).webhook,
    signature = req.get('x-selloship-signature') || '';
  if (
    !secret ||
    !verified(row) ||
    !row.settings.enabled ||
    !Buffer.isBuffer(req.body) ||
    !/^[a-f0-9]{64}$/i.test(signature) ||
    !timingSafeEqual(Buffer.from(signature, 'hex'), createHmac('sha256', secret).update(req.body).digest())
  )
    fail('Webhook signature invalid.', 401);
  let input;
  try {
    input = JSON.parse(req.body);
  } catch {
    fail('Invalid webhook JSON.');
  }
  const cfg = config();
  const data = cfg.webhook ? payload(cfg.webhook, input) : input;
  const { order_id, awb, status } = validate(
    z.object({ order_id: number, awb: str.min(1), status: str.min(1) }),
    data,
  );
  await audit(site, 'webhook', { number: order_id, awb, mode: row.settings.mode }, async () => ({
    message: await applyStatus(site, order_id, awb, status, row.settings.mode),
  }));
  changed('catalog', site);
  res.sendStatus(204);
}
export async function queueBooking(order, session) {
  const carrier = await Carrier.findOne({
    _id: order.site || 'store',
    'settings.enabled': true,
    'settings.auto': true,
  })
    .session(session)
    .lean();
  if (carrier) {
    order.autoState = verified(carrier) ? 'queued' : 'check required';
    order.autoMode = carrier.settings.mode;
  }
}
export async function processBookings(fixedId, send) {
  const filter = fixedId ? { site: fixedId === 'store' ? null : fixedId } : {};
  const o = await Order.findOneAndUpdate(
    {
      ...filter,
      autoState: 'queued',
      payment: { $in: ['due', 'paid'] },
      status: { $in: ['pending', 'paid', 'packed'] },
    },
    { $set: { autoState: 'processing' } },
    { returnDocument: 'after', sort: { createdAt: 1 } },
  );
  if (!o) return false;
  try {
    const carrier = await Carrier.findById(o.site || 'store').lean();
    if (!carrier?.settings.auto || carrier.settings.mode !== o.autoMode)
      throw Error('Automatic booking disabled');
    await dispatch(o.site || null, 'book', o.number, send);
  } catch {
    await Order.updateOne({ _id: o._id, autoState: 'processing' }, { $set: { autoState: 'check required' } });
    changed('operations', o.site);
  }
  return true;
}
