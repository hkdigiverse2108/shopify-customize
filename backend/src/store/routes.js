import { installCarrier, shippingHook } from './shipping.js';
import { adminExtras, shopExtras } from './extras.js';
import { Record } from './records.js';
import { scope } from './sites.js';
import { syncTracking } from './tracking.js';
import { adminRecords, publicRecords } from './records.js';
import { siteId } from './sites.js';
import { Router, json, raw } from 'express';
import { validate } from '../validation/index.js';
import { limitRequests } from '../helper/security.js';
import { stream } from './events.js';
import {
  manualPrice,
  manualOrder,
  basket,
  pricing,
  checkout,
  cart,
  identify,
  place,
  quote,
} from './checkout.js';
import { dashboard, paymentSettings, changeStatus, history } from './admin.js';
import { gateway, callback, verify, webhook } from './payments.js';
import { z } from 'zod';
import { Order, settings, publicSettings } from './models.js';
export function hooks(router) {
  router.post(
    '/webhooks/selloship/order-status',
    limitRequests(180, 60000),
    raw({ type: 'application/json', limit: '64kb' }),
    shippingHook,
  );
  router.post(
    '/store/razorpay/webhook',
    limitRequests(180, 60000),
    raw({ type: 'application/json', limit: '128kb' }),
    webhook,
  );
}
export function ownerStore(router) {
  const admin = Router();
  admin.use(limitRequests(120, 60000), json({ limit: '16kb' }));
  admin.get('/', dashboard);
  admin.get('/events', (req, res) => {
    req.adminEvents = true;
    stream(req, res);
  });
  installCarrier(admin);
  adminExtras(admin);
  adminRecords(admin);
  admin.post('/sync-links', limitRequests(6, 60000), syncTracking);
  admin.post('/test-payment', async (req, res) => {
    await gateway('orders?count=1');
    res.sendStatus(204);
  });
  admin.post('/manual-quote', validate(manualPrice), quote);
  admin.post('/manual', validate(manualOrder), (req, res) => {
    req.manual = true;
    req.buyer = 'manual:' + siteId(req) + ':' + req.user._id;
    return place(req, res);
  });
  admin.put('/payments', paymentSettings);
  admin.patch('/orders/:number', changeStatus);
  router.use('/admin/commerce', admin);
}
export function commerce(router) {
  const shop = Router();
  shop.get('/events', limitRequests(60, 60000), stream);
  shop.use(limitRequests(240, 60000), json({ limit: '24kb' }));
  shopExtras(shop);
  publicRecords(shop);
  shop.post(
    '/track',
    limitRequests(20, 60000),
    validate(
      z.strictObject({
        number: z.string().regex(/^BN-[A-Z0-9]{14}$/),
        email: z.email().max(254).toLowerCase(),
      }),
    ),
    async (req, res) => {
      const order = await Order.findOne({
        ...scope(req),
        number: req.body.number,
        'buyerInfo.email': req.body.email,
      })
        .select('-_id status courier awb tracking')
        .lean();
      if (!order) return res.status(404).json({ message: 'Order unavailable.' });
      res.json(order);
    },
  );
  shop.get('/settings', async (req, res) => {
    const rewards = (await Record.findOne({ ...scope(req), kind: 'rewards' }).lean())?.value;
    res.json({ ...publicSettings(await settings(siteId(req))), ...(rewards ? { rewards } : {}) });
  });
  shop.get('/cart', identify, cart);
  shop.put('/cart', identify, validate(basket), cart);
  shop.get('/mine', identify, history);
  shop.post('/quote', validate(pricing), quote);
  shop.post('/orders', limitRequests(15, 60000), identify, validate(checkout), place);
  shop.post('/verify', identify, validate(callback), verify);
  router.use('/store', shop);
}
