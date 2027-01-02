import { processBookings } from './shipping.js';
import { User } from '../database/index.js';
import { Order } from './models.js';
import { expireOrders } from './checkout.js';
async function deliver(order, role, address, config) {
  if (order.mail[role]) return;
  if (!address) {
    if (role === 'customer') await Order.updateOne({ _id: order.id }, { $set: { 'mail.customer': true } });
    return;
  }
  const body = [
    role === 'customer' ? 'We received your order.' : 'You have a new order.',
    order.number,
    order.source,
    ...order.lines.map((line) => line.qty + ' × ' + line.name + ' · ' + line.size),
    'Discount ₹' + (order.discount || 0) / 100,
    'Shipping ₹' + (order.shipping || 0) / 100,
    'COD fee ₹' + order.charge / 100,
    'Total ₹' + order.total / 100,
    'Method ' + order.method.toUpperCase(),
  ].join('\n');
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + config.mailKey,
      'Content-Type': 'application/json',
      'Idempotency-Key': order.number + '-' + role,
    },
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
    body: JSON.stringify({
      from: config.mailFrom,
      to: [address],
      subject: 'Order ' + order.number,
      text: body,
    }),
  });
  if (r.ok) await Order.updateOne({ _id: order.id }, { $set: { ['mail.' + role]: true } });
}
export function startJobs(config, fixedId) {
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await expireOrders();
      for (let i = 0; i < 10; i++) if (!(await processBookings(fixedId))) break;
      if (!config.mailKey || !config.mailFrom) return;
      const owner = await User.findOne({ role: 'owner' }).select('email');
      for (let i = 0; i < 10; i++) {
        const o = await Order.findOneAndUpdate(
          {
            'mail.next': { $lte: new Date() },
            'mail.attempts': { $not: { $gte: 8 } },
            $or: [{ 'mail.owner': { $ne: true } }, { 'mail.customer': { $ne: true } }],
            status: { $nin: ['cancelled', 'refunded'] },
          },
          { $set: { 'mail.next': new Date(Date.now() + 120000) }, $inc: { 'mail.attempts': 1 } },
          { returnDocument: 'after' },
        );
        if (!o) break;
        const recipient = o.storeOwner ? await User.findById(o.storeOwner).select('email') : owner;
        await Promise.allSettled([
          deliver(o, 'customer', o.buyerInfo.email, config),
          deliver(o, 'owner', recipient?.email, config),
        ]);
      }
    } catch (err) {
      console.warn('Order jobs unavailable', err.name);
    } finally {
      running = false;
    }
  };
  setInterval(tick, 15000).unref();
}
