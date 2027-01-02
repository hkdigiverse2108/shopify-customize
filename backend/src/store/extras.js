import { model, Schema } from 'mongoose';
import { join } from 'node:path';
import { mkdir, open, rename, rm } from 'node:fs/promises';
import multer from 'multer';
import { HttpError } from '../common/index.js';
import { scope } from './sites.js';
import { Product } from '../database/index.js';
import { Order } from './models.js';
import { identify } from './checkout.js';
import { limitRequests } from '../helper/security.js';
export const Video = model(
  'StoreVideo',
  new Schema({ site: String, owner: Schema.Types.ObjectId, size: Number }, { timestamps: true }),
);
const visits = new Schema({
  site: String,
  product: String,
  visitor: String,
  until: { type: Date, expires: 0 },
});
visits.index({ site: 1, product: 1, visitor: 1 }, { unique: true });
const Visit = model('StoreView', visits);
const folder = (req) => join(req.app.locals.config.uploadDir, 'store-video');
const upload = multer({
  storage: multer.diskStorage({
    destination(req, file, cb) {
      mkdir(folder(req), { recursive: true }).then(() => cb(null, folder(req)), cb);
    },
  }),
  limits: { fileSize: 40 * 1024 * 1024, files: 1, fields: 0 },
}).single('file');
const valid = (id) => /^[a-f0-9]{24}$/.test(id);
const missing = () => new HttpError(404, 'Media unavailable.');
function send(req, res) {
  const name = req.params.id + '.mp4';
  res
    .type('video/mp4')
    .set('X-Content-Type-Options', 'nosniff')
    .sendFile(name, { root: folder(req), acceptRanges: true });
}
export function adminExtras(admin) {
  admin.post('/video', limitRequests(8, 60000), upload, async (req, res) => {
    const file = req.file;
    if (!file) throw new HttpError(422, 'Choose an MP4 video.');
    const video = new Video({ ...scope(req), owner: req.user._id, size: file.size });
    const path = join(folder(req), video.id + '.mp4');
    try {
      const handle = await open(file.path, 'r');
      const first = Buffer.alloc(12);
      try {
        await handle.read(first, 0, 12, 0);
      } finally {
        await handle.close();
      }
      if (file.mimetype !== 'video/mp4' || first.toString('ascii', 4, 8) !== 'ftyp' || file.size < 32)
        throw new HttpError(422, 'Select a valid MP4 video.');
      await rename(file.path, path);
      await video.save();
      res.status(201).json({ video: 'video:' + video.id });
    } catch (e) {
      await Promise.all([rm(file.path, { force: true }), rm(path, { force: true })]);
      throw e;
    }
  });
  admin.get('/video/:id', async (req, res) => {
    if (
      !valid(req.params.id) ||
      !(await Video.exists({ ...scope(req), owner: req.user._id, _id: req.params.id }))
    )
      throw missing();
    send(req, res);
  });
}
export function shopExtras(shop) {
  shop.get('/video/:id', async (req, res) => {
    if (
      !valid(req.params.id) ||
      !(await Product.exists({
        ...scope(req),
        video: 'video:' + req.params.id,
        published: true,
        archived: false,
      })) ||
      !(await Video.exists({ ...scope(req), _id: req.params.id }))
    )
      throw missing();
    send(req, res);
  });
  shop.post('/view/:id', identify, async (req, res) => {
    const product = req.params.id;
    if (!valid(product)) throw missing();
    const p = await Product.findOne({ ...scope(req), _id: product, published: true, archived: false })
      .select('display')
      .lean();
    if (!p) throw missing();
    const key = { ...scope(req), product };
    const result = {};
    if (p.display?.viewers) {
      await Visit.updateOne(
        { ...key, visitor: req.buyer },
        { $set: { until: new Date(Date.now() + 65000) } },
        { upsert: true },
      );
      result.viewers = await Visit.countDocuments({ ...key, until: { $gt: new Date() } });
    }
    if (p.display?.sold) {
      const rows = await Order.aggregate([
        {
          $match: {
            ...scope(req),
            createdAt: { $gte: new Date(Date.now() - 86400000) },
            status: { $nin: ['cancelled', 'returned', 'refunded'] },
            payment: { $in: ['due', 'paid'] },
            'lines.product': product,
          },
        },
        { $unwind: '$lines' },
        { $match: { 'lines.product': product, 'lines.gift': { $ne: true } } },
        { $group: { _id: null, qty: { $sum: '$lines.qty' } } },
      ]);
      result.sold = rows[0]?.qty || 0;
    }
    res.json(result);
  });
}
