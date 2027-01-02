import { Order } from './models.js';
import { Record } from './records.js';
import { scope } from './sites.js';
import { changed } from './events.js';
import { HttpError } from '../common/index.js';

// Link lookup only. Never infer a shipment or payment state from an allocated URL.
export async function lookupTracking(vendor, orderId, send = fetch) {
  const response = await send('https://selloship.com/web_api/wordpress_track', {
    method: 'POST',
    body: new URLSearchParams({ vendor_id: vendor, order_id: orderId }),
    signal: AbortSignal.timeout(7500),
    redirect: 'error',
  });
  if (!response.ok) throw Error('Tracking service unavailable');
  const result = await response.json();
  const url = result.data?.[0]?.tracking_url;
  if (String(result.success) !== '1' || !url || url.length > 300 || new URL(url).protocol !== 'https:')
    throw Error('No secure tracking link');
  return url;
}
export async function syncTracking(req, res) {
  const vendor = (await Record.findOne({ ...scope(req), kind: 'delivery' }).lean())?.value.vendor;
  if (!vendor) throw new HttpError(422, 'Save your Selloship vendor ID under Delivery & payments first.');
  const orders = await Order.find({
    ...scope(req),
    selloshipId: { $type: 'string', $ne: '' },
    tracking: { $in: [null, ''] },
    status: { $in: ['paid', 'pending', 'packed', 'shipped', 'out for delivery'] },
  })
    .sort({ updatedAt: 1 })
    .limit(10);
  if (!orders.length)
    throw new HttpError(422, 'Add a Selloship order ID to a shipment without a tracking link first.');
  const result = await Promise.allSettled(
    orders.map(async (o) => {
      const tracking = await lookupTracking(vendor, o.selloshipId);
      const saved = await Order.updateOne(
        { _id: o._id, revision: o.revision },
        { $set: { tracking }, $inc: { revision: 1 } },
      );
      if (!saved.modifiedCount) throw Error('Order changed');
    }),
  );
  const updated = result.filter((r) => r.status === 'fulfilled').length;
  if (updated) changed('operations', scope(req).site);
  res.json({ updated, attempted: orders.length });
}
