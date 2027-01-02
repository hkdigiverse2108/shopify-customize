import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import request from 'supertest';
import { settings } from '../src/common/settings.js';
import { connectStorage, Page } from '../src/database/index.js';
import { createApp } from '../src/index.js';
import { site } from '../src/store/site.js';
import { lookup } from '../src/store/sites.js';

let database, dir, web, config;
const agentCookie = (res) => res.headers['set-cookie'].map((v) => v.split(';')[0]).join('; ');
const send = (app, path, body, cookie = '', method = 'post') =>
  request(app)
    [method]('/api/' + path)
    .set('Host', 'localhost:8090')
    .set('Cookie', cookie)
    .set('X-BlockNest', '1')
    .send(body);
const get = (app, path, cookie = '') =>
  request(app).get(path).set('Host', 'localhost:8090').set('Cookie', cookie);
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'multi-store-'));
  database = await MongoMemoryReplSet.create({
    binary: { version: '7.0.26' },
    replSet: { count: 1, args: process.platform === 'win32' ? [] : ['--nounixsocket'] },
  });
  config = settings({ MONGODB_URI: database.getUri('test'), UPLOAD_DIR: dir });
  await connectStorage(config);
  web = createApp(config);
});
after(async () => {
  await mongoose.disconnect();
  await database?.stop();
  if (dir) await rm(dir, { recursive: true, force: true });
});
import { lookupTracking } from '../src/store/tracking.js';
import { serveSEO } from '../src/store/seo.js';
import { writeFile } from 'node:fs/promises';
test('web submissions, approvals, promotion limits, cart, stock, returns and isolation', async () => {
  async function store() {
    const login = { email: randomUUID() + '@example.com', password: randomUUID() };
    const signed = await send(web, 'auth/create-account', { ...login, name: 'Test shop' }).expect(201);
    const info = (await get(web, '/api/admin/releases', agentCookie(signed))).body;
    const app = site(config, 'http://localhost:8090', info.websiteId);
    app.get('/', async (req, res) => {
      if (!(await serveSEO(req, res, dir))) res.sendStatus(404);
    });
    const cookie = agentCookie(await send(app, 'owner-login', login).expect(204));
    return {
      app,
      cookie,
      save: (kind, value, more = {}) => send(app, 'admin/commerce/records', { kind, value, ...more }, cookie),
      load: async () => (await get(app, '/api/admin/commerce', cookie).expect(200)).body,
    };
  }
  const a = await store(),
    b = await store();
  const p = (
    await send(
      a.app,
      'admin/products',
      {
        name: 'Rose',
        category: 'Soap',
        slug: 'rose',
        description: '',
        published: true,
        images: [],
        hsn: '3401',
        gst: 5,
        variants: [{ pricePaise: 25000, label: '100g', stock: 6 }],
      },
      a.cookie,
    ).expect(201)
  ).body;
  const variant = p.variants[0]._id;
  await send(
    a.app,
    'admin/commerce/payments',
    { cod: true, fee: 1000, razorpay: false, revision: 1 },
    a.cookie,
    'put',
  ).expect(200);
  await send(a.app, 'admin/commerce/records', {}).expect(401);
  const review = { name: 'Guest', message: 'Excellent', rating: 5, product: p._id };
  await send(a.app, 'store/submit/review', { ...review, status: 'Approved' }).expect(422);
  await send(a.app, 'store/submit/review', review).expect(204);
  await send(a.app, 'store/submit/inquiry', {
    name: 'Test',
    email: 'test@example.com',
    phone: '',
    subject: 'Support',
    message: 'Private',
  }).expect(204);
  for (let i = 0; i < 2; i++)
    await send(a.app, 'store/submit/subscriber', { email: 'test@example.com' }).expect(204);
  assert.equal((await get(a.app, '/api/store/content')).body.length, 0);
  const records = (await a.load()).records;
  assert.equal(records.length, 3);
  const r = records.find((x) => x.kind === 'review');
  const approve = () =>
    a.save(
      'review',
      { ...r.value, status: 'Approved', reply: 'Thanks' },
      { id: r._id, revision: r.revision },
    );
  await approve().expect(204);
  await approve().expect(409);
  assert.equal((await get(a.app, '/api/store/content')).body[0].reply, 'Thanks');
  assert.equal((await b.load()).records.length, 0);
  assert.equal((await get(b.app, '/api/store/content')).body.length, 0);
  await a
    .save('coupon', {
      code: 'TEST',
      amount: 10,
      mode: 'Percent',
      minimum: 10000,
      cap: 2000,
      limit: 1,
      products: [p._id],
      active: true,
    })
    .expect(204);
  await a
    .save('rewards', {
      shipping: 5000,
      freeAt: 25000,
      extraAt: 25000,
      percent: 10,
      giftAt: 25000,
      gifts: [variant],
      prepaid: 5,
    })
    .expect(204);
  const guest = agentCookie(await get(a.app, '/api/store/cart').expect(200));
  const lines = [{ variant, qty: 1 }];
  await send(a.app, 'store/cart', { lines }, guest, 'put').expect(200);
  assert.equal((await a.load()).activity[0].value.total, 25000);
  const body = { method: 'cod', code: 'test', lines };
  const quote = async () => send(a.app, 'store/quote', body, guest);
  const q = (await quote()).body;
  assert.equal(q.total, 21700);
  assert.equal(q.lines[1].gift, true);
  const checkout = {
    ...body,
    quote: q.quote,
    requestId: randomUUID(),
    buyerInfo: {
      email: 'guest@example.com',
      city: 'Surat',
      name: 'Customer',
      phone: '9876543210',
      address: 'A street',
      pin: '395001',
    },
  };
  const receipt = (await send(a.app, 'store/orders', checkout, guest).expect(201)).body;
  assert.equal((await quote()).status, 422);
  assert.equal((await a.load()).catalog[0].variants[0].stock, 4);
  const path = 'admin/commerce/orders/' + receipt.number;
  await send(
    a.app,
    path,
    { courier: 'Test', awb: '1234', tracking: 'https://example.com/track', revision: 1 },
    a.cookie,
    'patch',
  ).expect(204);
  const track = (app, email) => send(app, 'store/track', { number: receipt.number, email });
  await track(a.app, 'other@example.com').expect(404);
  await track(b.app, checkout.buyerInfo.email).expect(404);
  const tracked = (await track(a.app, checkout.buyerInfo.email).expect(200)).body;
  assert.equal(tracked.awb, '1234');
  assert.equal(tracked.buyerInfo, undefined);
  let revision = 2;
  for (const status of ['packed', 'shipped', 'out for delivery', 'returned'])
    await send(a.app, path, { status, revision: revision++ }, a.cookie, 'patch').expect(204);
  assert.equal((await a.load()).catalog[0].variants[0].stock, 6);
  await writeFile(join(dir, 'index.html'), '<html><head><title>Old</title></head></html>');
  await a
    .save('seo', {
      path: '/',
      title: 'Rose & Sage',
      description: 'Test',
      keywords: '',
      canonical: '',
      shareTitle: '',
      shareDescription: '',
      image: '',
      twitter: '',
      twitterDescription: '',
    })
    .expect(204);
  assert.match((await get(a.app, '/').expect(200)).text, /<title>Rose &amp; Sage<\/title>/);
});
test('shipment lookup accepts only successful HTTPS links with a mocked provider', async () => {
  const fake = (url) => async () => ({
    ok: true,
    json: async () => ({ success: '1', data: [{ tracking_url: url }] }),
  });
  assert.equal(
    await lookupTracking('1', '2', fake('https://example.org/track')),
    'https://example.org/track',
  );
  await assert.rejects(lookupTracking('1', '2', fake('javascript:example')));
});

import { createHmac, randomBytes } from 'node:crypto';
import { Carrier, processBookings } from '../src/store/shipping.js';
test('shared packs, manual prepaid receipts and configurable shipping with simulated carrier', async (t) => {
  const keys = ['SHIP_SECRET_KEY', 'SHIP_SANDBOX_BASE', 'SHIP_CONTRACT_JSON'];
  const old = keys.map((k) => process.env[k]);
  t.after(() =>
    keys.forEach((k, i) => (old[i] === undefined ? delete process.env[k] : (process.env[k] = old[i]))),
  );
  process.env.SHIP_SECRET_KEY = randomBytes(32).toString('hex');
  process.env.SHIP_SANDBOX_BASE = 'https://simulator.invalid/channel';
  process.env.SHIP_CONTRACT_JSON = JSON.stringify({
    auth: 'bearer',
    paths: { rate: 'fee' },
    requests: { rate: { destination: '$to' } },
    responses: { rate: { success: '$ok', data: { charge: '$price' } } },
    statuses: { moving: 'shipped' },
  });
  const login = { email: randomUUID() + '@example.com', password: randomUUID() };
  const signed = await send(web, 'auth/create-account', { ...login, name: 'Test shop' }).expect(201);
  const { websiteId } = (await get(web, '/api/admin/releases', agentCookie(signed))).body;
  const app = site(config, 'http://localhost:8090', websiteId);
  const cookie = agentCookie(await send(app, 'owner-login', login).expect(204));
  const load = async () => (await get(app, '/api/admin/commerce', cookie).expect(200)).body;
  const admin = (path, body, method) => send(app, 'admin/commerce/' + path, body, cookie, method);
  const address = {
    name: 'Test shop',
    phone: '9876543210',
    email: '',
    line1: 'A street',
    line2: '',
    pin: '395001',
    city: 'Surat',
    state: 'Gujarat',
    id: '',
  };
  const settings = {
    mode: 'sandbox',
    enabled: false,
    auto: false,
    service: 'Air',
    username: 'Store',
    courier: '',
    courierId: '',
    vendor: '',
    weight: 500,
    length: 10,
    width: 10,
    height: 5,
    pickup: address,
    returns: address,
    same: true,
  };
  const webhook = randomUUID(),
    password = randomUUID();
  const save = (revision, credentials = { password: '', webhook: '' }) =>
    admin('shipping', { revision, settings, ...credentials }, 'put');
  const calls = [];
  let down = true;
  app.locals.carrierFetch = async (url, options) => {
    assert.equal(options.headers.Authorization, 'Bearer ' + password);
    assert.equal(new URL(url).origin, 'https://simulator.invalid');
    const key = url.split('/').at(-1),
      input = JSON.parse(options.body);
    calls.push({ key, input });
    if (down) return Response.json({ success: false }, { status: 503 });
    if (key === 'fee') {
      assert.deepEqual(input, { destination: '110001' });
      return Response.json({ ok: 1, price: 82.5 });
    }
    const data = {
      test: {},
      cancel: {},
      waybill: { awb: input.attempt ? 'WAY2' : 'WAY1', tracking_url: 'https://simulator.invalid/order' },
      manifest: { url: 'https://simulator.invalid/manifest' },
      waybillDetails: { status: 'moving' },
      reversePickup: { awb: 'REV1' },
    }[key];
    assert.ok(data);
    return Response.json({ success: true, data });
  };
  const saved = await save(0, { password, webhook }).expect(200);
  assert.ok(!saved.text.includes(password) && !saved.text.includes(webhook));
  assert.ok(!(await Carrier.findById(websiteId)).secrets.includes(password));
  settings.enabled = true;
  settings.auto = true;
  await save(1).expect(422);
  await admin('shipping/test', {}).expect(502);
  down = false;
  await admin('shipping/test', {}).expect(200);
  await save(1).expect(200);
  await save(1).expect(409);
  const rate = await admin('shipping/rate', {
    from: '395001',
    to: '110001',
    kg: 0.5,
    amount: 300,
    method: 'cod',
  }).expect(200);
  assert.equal(rate.body.amount, 82.5);
  const product = {
    name: 'Mint',
    slug: 'mint',
    stockMode: 'shared',
    pieces: 10,
    published: true,
    images: [],
    gst: 5,
    description: '',
    variants: [
      { pricePaise: 24900, stock: 0, label: 'Three', units: 3 },
      { pricePaise: 39900, stock: 0, label: 'Five', units: 5, best: true },
    ],
  };
  const { variants } = (await send(app, 'admin/products', product, cookie).expect(201)).body;
  assert.deepEqual(
    variants.map((v) => v.stock),
    [3, 2],
  );
  await admin('payments', { cod: true, fee: 1000, razorpay: false, revision: 1 }, 'put').expect(200);
  const guest = agentCookie(await get(app, '/api/store/cart').expect(200));
  const form = { method: 'cod', lines: variants.map((v) => ({ variant: v._id, qty: 1 })) };
  await send(
    app,
    'store/quote',
    { ...form, lines: [{ ...form.lines[0], qty: 2 }, form.lines[1]] },
    guest,
  ).expect(409);
  const q = (await send(app, 'store/quote', form, guest).expect(200)).body;
  assert.equal(q.total, 65800);
  const buyerInfo = {
    name: 'Test Buyer',
    city: 'Surat',
    state: 'Gujarat',
    country: 'India',
    pin: '395001',
    phone: '9876543210',
    address: 'A street',
    landmark: 'Park',
    email: 'guest@example.com',
  };
  const { number } = (
    await send(
      app,
      'store/orders',
      { ...form, buyerInfo, quote: q.quote, requestId: randomUUID() },
      guest,
    ).expect(201)
  ).body;
  assert.equal((await load()).catalog[0].pieces, 2);
  assert.ok(await processBookings(websiteId, app.locals.carrierFetch));
  assert.equal(await processBookings(websiteId, app.locals.carrierFetch), false);
  const booked = (await load()).orders[0];
  assert.equal(
    booked.awb,
    'WAY1',
    JSON.stringify((await get(app, '/api/admin/commerce/shipping/logs', cookie)).body),
  );
  assert.equal(calls.find((c) => c.key === 'waybill').input.cod, 658);
  await admin('shipping/book', { number }).expect(422);
  assert.equal(calls.filter((c) => c.key === 'waybill').length, 1);
  await admin('shipping/manifest', { number }).expect(200);
  await admin('shipping/sync', { number }).expect(200);
  assert.equal((await load()).orders[0].status, 'shipped');
  function push(status, secret = webhook, awb = 'WAY1', id = number) {
    const text = JSON.stringify({ order_id: id, awb, status });
    return request(app)
      .post('/api/webhooks/selloship/order-status')
      .set('Host', 'localhost:8090')
      .set('Content-Type', 'application/json')
      .set('X-Selloship-Signature', createHmac('sha256', secret).update(text).digest('hex'))
      .send(text);
  }
  await push('delivered', 'invalid').expect(401);
  await push('delivered', webhook, 'wrong').expect(404);
  await push('out_for_delivery').expect(204);
  await push('moving').expect(204);
  assert.equal((await load()).orders[0].status, 'out for delivery');
  for (let i = 0; i < 2; i++) await push('rto delivered').expect(204);
  assert.equal((await load()).catalog[0].pieces, 10);
  await admin(
    'payments',
    {
      cod: true,
      fee: 1000,
      feeType: 'percent',
      prepaidValue: 3000,
      prepaidType: 'flat',
      razorpay: false,
      revision: 2,
    },
    'put',
  ).expect(200);
  assert.equal((await admin('manual-quote', form).expect(200)).body.charge, 6480);
  const prep = { ...form, method: 'prepaid' };
  const price = (await admin('manual-quote', prep).expect(200)).body;
  assert.equal(price.total, 61800);
  assert.equal(price.prepaidDiscount, 3000);
  const manual = {
    ...prep,
    quote: price.quote,
    buyerInfo: { ...buyerInfo, email: '' },
    requestId: randomUUID(),
    orderCategory: 'Trade',
  };
  await admin('manual', manual).expect(422);
  manual.paymentReference = 'Local receipt 123';
  const receipt = (await admin('manual', manual).expect(201)).body;
  assert.equal((await admin('manual', manual).expect(200)).body.number, receipt.number);
  assert.equal((await load()).orders[0].payment, 'paid');
  assert.equal((await load()).catalog[0].pieces, 2);
  assert.equal(await processBookings(websiteId, app.locals.carrierFetch), true);
  const second = { number: receipt.number };
  await admin('shipping/cancel', second).expect(200);
  await admin('shipping/book', second).expect(200);
  await push('delivered', webhook, 'WAY1', second.number).expect(404);
  await push('delivered', webhook, 'WAY2', second.number).expect(204);
  await admin('shipping/reverse', second).expect(200);
  await admin('shipping/reverse', second).expect(422);
  assert.equal((await load()).orders[0].returnAwb, 'REV1');
  process.env.SHIP_SANDBOX_BASE += '-changed';
  await admin('shipping/manifest', second).expect(422);
  const logs = await get(app, '/api/admin/commerce/shipping/logs', cookie).expect(200);
  assert.ok(logs.body.some((l) => !l.ok) && logs.body.some((l) => l.ok && l.action === 'webhook'));
  assert.ok(
    !logs.text.includes(password) && !logs.text.includes(webhook) && !logs.text.includes(buyerInfo.phone),
  );
});
