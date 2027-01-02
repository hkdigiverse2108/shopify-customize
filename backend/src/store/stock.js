// Only sellable whole packs appear in the catalog. A shared pool is measured in pieces.
import { Product } from '../database/index.js';
import { HttpError } from '../common/index.js';
const conflict = () =>
  new HttpError(409, 'Stock changed or there are not enough pieces for these packs. Review quantities.');
export function syncStock(p) {
  for (const v of p.variants) {
    if (p.stockMode === 'shared') v.stock = Math.floor(p.pieces / (v.units || 1));
    if (p.stockMode === 'untracked') v.stock = 1000000;
  }
  return p;
}
export function verifyPools(items, products) {
  const needed = new Map();
  for (const item of items) {
    const p = products.find((p) => String(p._id) === item.product);
    if (!p) throw conflict();
    const variant = p.variants.find((v) => String(v._id) === item.variant);
    if (!variant) throw conflict();
    item.units = variant.units || 1;
    if (p.stockMode === 'shared') {
      const units = (needed.get(item.product) || 0) + item.units * item.qty;
      if (units > p.pieces) throw conflict();
      needed.set(item.product, units);
    }
  }
}
export async function stock(order, sign, session) {
  for (const [product, lines] of Object.entries(Object.groupBy(order.lines, (l) => l.product))) {
    const p = await Product.findOne({
      _id: product,
      site: order.site || null,
      ...(sign < 0 ? { published: true, archived: false } : {}),
    }).session(session);
    if (!p) throw conflict();
    if (p.stockMode === 'untracked') continue;
    for (const item of lines) {
      const v = p.variants.id(item.variant);
      if (!v) throw conflict();
      if (p.stockMode === 'shared') {
        p.pieces += sign * item.qty * (item.units || 1);
        if (p.pieces < 0) throw conflict();
      } else {
        v.stock += sign * item.qty;
        if (v.stock < 0) throw conflict();
      }
    }
    syncStock(p);
    p.revision++;
    await p.save({ session });
  }
}
