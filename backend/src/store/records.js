import { Schema, model } from 'mongoose';
import { z } from 'zod';
import { scope } from './sites.js';
import { Product } from '../database/index.js';
import { HttpError } from '../common/index.js';
import { changed } from './events.js';
import { limitRequests } from '../helper/security.js';
const schema = new Schema(
  {
    site: String,
    kind: String,
    value: Schema.Types.Mixed,
    key: String,
    revision: { type: Number, default: 1 },
  },
  { timestamps: true },
);
schema.index({ site: 1, kind: 1, createdAt: -1 });
schema.index(
  { site: 1, kind: 1, key: 1 },
  { unique: true, partialFilterExpression: { key: { $type: 'string' } } },
);
export const Record = model('ShopRecord', schema);
const str = (max = 120) => z.string().trim().max(max),
  required = str().min(1);
const id = z.string().regex(/^[a-f0-9]{24}$/),
  cash = z.number().int().min(0).max(100000000);
const email = z.email().max(254).toLowerCase(),
  note = str(3000).min(1);
const review = z.strictObject({
  name: required,
  product: z.union([id, z.literal('')]),
  rating: z.number().int().min(1).max(5),
  message: note,
});
const inquiry = z.strictObject({ name: required, email, phone: str(18), subject: required, message: note });
const subscriber = z.strictObject({ email });
const types = {
  review: review.extend({ status: z.enum(['Pending', 'Approved', 'Rejected']), reply: str(1500) }),
  inquiry: inquiry.extend({ status: z.enum(['New', 'In progress', 'Resolved']) }),
  subscriber,
  orderGroup:z.strictObject({name:str(80).min(1)}),
  customer: z.strictObject({ email, name: required, phone: str(18), city: str(), address: str(350) }),
  faq: z.strictObject({ category: required, question: str(350).min(1), answer: note }),
  coupon: z
    .strictObject({
      code: str(32).regex(/^[A-Z0-9_-]+$/),
      mode: z.enum(['Flat', 'Percent']),
      amount: cash.positive(),
      minimum: cash,
      cap: cash,
      limit: cash,
      products: z.array(id).max(100),
      active: z.boolean(),
    })
    .refine((v) => v.mode === 'Flat' || v.amount <= 100),
  rewards: z
    .strictObject({
      shipping: cash,
      freeAt: cash,
      extraAt: cash,
      percent: z.number().min(0).max(100),
      giftAt: cash,
      gifts: z
        .array(id)
        .max(6)
        .refine((ids) => new Set(ids).size === ids.length),
      prepaid: z.number().min(0).max(100),
    })
    .refine((v) => (!v.giftAt || v.gifts.length) && (!v.extraAt || v.percent)),
  delivery: z.strictObject({
    vendor: str(80).regex(/^[a-zA-Z0-9_-]*$/),
    courier: str(),
    service: z.enum(['Air', 'Surface']),
    weight: cash,
    length: cash,
    width: cash,
    height: cash,
    warehouse: str(500),
    returns: str(500),
    phone: str(18),
  }),
  seo: z.strictObject({
    path: str(200).regex(/^\/(?:[\w-]+\.html)?$/),
    title: required,
    description: str(500),
    keywords: str(500),
    canonical: str(500),
    shareTitle: str(200),
    shareDescription: str(500),
    image: str(500),
    twitter: str(200),
    twitterDescription: str(500),
  }),
  content: z.strictObject({ heading: required, body: note, active: z.boolean() }),
};
function parse(schema, data) {
  const result = schema?.safeParse(data);
  if (!result?.success) throw new HttpError(422, 'Check the required fields, amounts and formats.');
  return result.data;
}
function key(kind, v) {
  if(kind==='orderGroup')return v.name.toLowerCase();
  return ['delivery', 'rewards'].includes(kind)
    ? kind
    : v.code || v.path || (['subscriber', 'customer'].includes(kind) ? v.email : undefined);
}
async function validateProduct(req, v) {
  if (
    v.product &&
    !(await Product.exists({ ...scope(req), _id: v.product, published: true, archived: false }))
  )
    throw new HttpError(422, 'Choose a published product.');
}
export function publicRecords(shop) {
  shop.get('/content', async (req, res) => {
    const list = await Record.find({
      ...scope(req),
      $or: [
        { kind: 'faq' },
        { kind: 'content', 'value.active': true },
        { kind: 'review', 'value.status': 'Approved' },
      ],
    })
      .sort({ createdAt: -1 })
      .lean();
    res.json(list.map(({ kind, value }) => ({ kind, ...value })));
  });
  shop.post('/submit/:kind', limitRequests(15, 60000), async (req, res) => {
    const { kind } = req.params;
    if (!['review', 'inquiry', 'subscriber'].includes(kind)) throw new HttpError(404, 'Unknown form.');
    const value = parse({ review, inquiry, subscriber }[kind], req.body);
    await validateProduct(req, value);
    if (kind === 'review') Object.assign(value, { status: 'Pending', reply: '' });
    if (kind === 'inquiry') value.status = 'New';
    try {
      await Record.create({ ...scope(req), kind, value, key: key(kind, value) });
    } catch (e) {
      if (e.code !== 11000) throw e;
    }
    changed('operations', scope(req).site);
    res.sendStatus(204);
  });
}
export function adminRecords(admin) {
  admin.post('/records', async (req, res) => {
    const { kind, value: input, id: raw, revision, remove } = req.body;
    if (typeof kind !== 'string' || (!Object.hasOwn(types, kind) && kind !== 'activity'))
      throw new HttpError(422, 'Unknown record.');
    const filter = { ...scope(req), kind };
    if (raw) Object.assign(filter, { _id: parse(id, raw), revision: parse(cash, revision) });
    let result;
    try {
      if (remove && raw) result = await Record.findOneAndDelete(filter);
      else {
        const value = parse(types[kind], input);
        await validateProduct(req, value);
        if (kind === 'seo' && value.path === '/index.html') value.path = '/';
        if (kind === 'rewards' && value.gifts.length) {
          const gifts = await Product.find({
            ...scope(req),
            published: true,
            archived: false,
            'variants._id': { $in: value.gifts },
          }).lean();
          if (!value.gifts.every((id) => gifts.some((p) => p.variants.some((v) => String(v._id) === id))))
            throw new HttpError(422, 'Select published gift variants.');
        }
        const fields = { value, key: key(kind, value) };
        result = raw
          ? await Record.findOneAndUpdate(filter, { $set: fields, $inc: { revision: 1 } })
          : await Record.create({ ...filter, ...fields });
      }
    } catch (e) {
      if (e.code === 11000) throw new HttpError(409, 'This entry already exists. Refresh and edit it.');
      throw e;
    }
    if (!result) throw new HttpError(409, 'Record changed. Refresh and try again.');
    changed(
      ['faq', 'content', 'review', 'rewards'].includes(kind) ? 'content' : 'operations',
      scope(req).site,
    );
    res.sendStatus(204);
  });
}
