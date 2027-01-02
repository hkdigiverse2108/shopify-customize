import { Record } from './records.js';
import { Order } from './models.js';
import { Product } from '../database/index.js';
import { HttpError } from '../common/index.js';
export async function discounts(site, items, subtotal, method, code, session, settings = {}) {
  const rules = (await Record.findOne({ site, kind: 'rewards' }).session(session).lean())?.value || {};
  let discount = 0,
    couponId;
  if (code) {
    const coupon = await Record.findOne({ site, kind: 'coupon', key: code }).session(session).lean();
    const v = coupon?.value;
    const eligible = items
      .filter((i) => !v?.products?.length || v.products.includes(i.product))
      .reduce((a, i) => a + i.qty * i.unit, 0);
    if (
      !v?.active ||
      !eligible ||
      subtotal < v.minimum ||
      (v.limit &&
        (await Order.countDocuments({
          site,
          couponId: String(coupon._id),
          status: { $ne: 'cancelled' },
        }).session(session)) >= v.limit)
    )
      throw new HttpError(422, 'Coupon unavailable. Check the products, usage limit and minimum spend.');
    couponId = String(coupon._id);
    discount = Math.min(
      eligible,
      v.cap || Infinity,
      v.mode === 'Flat' ? v.amount : Math.round((eligible * v.amount) / 100),
    );
  }
  const unlocked = (n) => n > 0 && subtotal >= n;
  const shipping = unlocked(rules.freeAt) ? 0 : rules.shipping || 0;
  if (unlocked(rules.extraAt)) discount += Math.round(((subtotal - discount) * rules.percent) / 100);
  const prepaid = settings.prepaidValue ?? Math.round((rules.prepaid || 0) * 100);
  const prepaidDiscount = ['razorpay', 'prepaid'].includes(method)
    ? Math.min(
        subtotal - discount,
        settings.prepaidType === 'flat' ? prepaid : Math.round(((subtotal - discount) * prepaid) / 10000),
      )
    : 0;
  discount += prepaidDiscount;
  if (unlocked(rules.giftAt))
    for (const variant of rules.gifts) {
      const p = await Product.findOne({
        site,
        published: true,
        archived: false,
        'variants._id': variant,
      }).session(session);
      const v = p?.variants.id(variant);
      if (!v || v.stock <= items.filter((i) => i.variant === variant).reduce((a, i) => a + i.qty, 0))
        throw new HttpError(409, 'A promotional gift is out of stock. Please contact the store.');
      items.push({
        product: String(p._id),
        name: p.name,
        variant,
        size: v.label,
        qty: 1,
        unit: 0,
        gift: true,
      });
    }
  return { shipping, discount, prepaidDiscount, code, couponId };
}
