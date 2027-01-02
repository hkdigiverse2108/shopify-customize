import { model, Schema } from 'mongoose';
const make = (name, fields, indexes = []) => {
  const schema = new Schema(fields, { timestamps: true, strict: 'throw', versionKey: false });
  for (const [keys, opts] of indexes) schema.index(keys, opts);
  return model(name, schema);
};
export const Settings = make('PaymentSettings', {
  _id: String,
  revision: { type: Number, default: 1 },
  cod: { type: Boolean, default: false },
  razorpay: { type: Boolean, default: false },
  feeType: String,
  prepaidType: String,
  prepaidValue: Number,
  fee: { type: Number, default: 0 },
  serial: { type: Number, default: 0 },
});
export const Order = make(
  'Order',
  {
    site: { type: String, default: null, index: true },
    storeOwner: Schema.Types.ObjectId,
    number: { type: String, unique: true },
    key: { type: String, unique: true },
    buyer: String,
    customerId: Schema.Types.ObjectId,
    source: String,
    website: String,
    orderCategory: String,
    paymentReference: String,
    buyerInfo: {
      landmark: String,
      state: String,
      country: String,
      name: String,
      email: String,
      address: String,
      city: String,
      phone: String,
      pin: String,
    },
    lines: [
      {
        product: String,
        variant: String,
        name: String,
        size: String,
        qty: Number,
        units: Number,
        unit: Number,
        gift: Boolean,
        category: String,
        hsn: String,
        gst: Number,
      },
    ],
    manual: Boolean,
    shipping: Number,
    discount: Number,
    prepaidDiscount: Number,
    code: String,
    couponId: String,
    bookingCycle: Number,
    autoState: String,
    autoMode: String,
    shippingLock: String,
    returnAwb: String,
    carrierMode: String,
    selloshipId: String,
    courier: String,
    awb: String,
    tracking: String,
    gstIncluded: Number,
    subtotal: Number,
    charge: Number,
    total: Number,
    method: String,
    status: String,
    payment: String,
    providerOrder: { type: String, unique: true, sparse: true },
    paymentId: { type: String, unique: true, sparse: true },
    expires: Date,
    released: Boolean,
    history: [{ state: String, date: Date }],
    revision: { type: Number, default: 1 },
    mail: { customer: Boolean, owner: Boolean, attempts: Number, next: Date },
  },
  [
    [{ createdAt: -1 }, {}],
    [{ customerId: 1, createdAt: -1 }, {}],
    [{ status: 1, createdAt: -1 }, {}],
  ],
);
export const Event = make('PaymentEvent', { _id: String, order: String, type: String });
export const Cart = make('Cart', {
  _id: String,
  lines: [{ _id: false, variant: String, qty: Number }],
  expires: { type: Date, expires: 0 },
});
// Normal reads must not alter updatedAt. Change streams would notify every
// checkout about a change after each read and trigger another settings read.
export async function settings(id = 'store') {
  const current = await Settings.findById(id);
  if (current) return current;
  return Settings.findOneAndUpdate(
    { _id: id },
    { $setOnInsert: { _id: id } },
    { upsert: true, returnDocument: 'after' },
  );
}
export const razorReady = () =>
  (process.env.RAZORPAY_LIVE === '1'
    ? /^rzp_live_\w+$/.test(process.env.RAZORPAY_KEY_ID || '')
    : /^rzp_test_\w+$/.test(process.env.RAZORPAY_KEY_ID || '')) &&
  !!process.env.RAZORPAY_KEY_SECRET &&
  !!process.env.RAZORPAY_WEBHOOK_SECRET;
export const publicSettings = (s) => ({
  live: process.env.RAZORPAY_LIVE === '1',
  cod: s.cod,
  razorpay: s.razorpay && razorReady(),
  feeType: s.feeType || 'flat',
  prepaidType: s.prepaidType || 'percent',
  prepaidValue: s.prepaidValue,
  fee: s.fee,
  revision: s.revision,
});
