// Shared by BlockNest local releases and the generated Express website.
import { Staff, companyRoutes, staffMedia } from './company.js';
import { brandCss } from './brand.js';
import { Router, json } from 'express';
import { Schema, model } from 'mongoose';
import { createHash, randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { User, Media, Page } from '../database/index.js';
import { HttpError, hashPassword, matchesPassword } from '../common/index.js';
import { limitRequests } from '../helper/security.js';
import { validate, login, mediaFields, validateId } from '../validation/index.js';
import * as media from '../controllers/media/index.js';
import { productsRouter } from '../Routes/products.js';
import { creator } from './sites.js';
import { ownerStore } from './routes.js';

const AdminSession = model(
  'WebsiteAdminSession',
  new Schema({
    _id: String,
    owner: Schema.Types.ObjectId,
    clientId: { type: Schema.Types.ObjectId, default: null },
    website: String,
    version: Number,
    expires: { type: Date, expires: 0 },
  }),
);
const clientSchema = new Schema(
  {
    website: { type: String, required: true, index: true },
    owner: { type: Schema.Types.ObjectId, required: true },
    email: { type: String, required: true },
    name: { type: String, default: 'Client' },
    passwordHash: { type: String, required: true, select: false },
    credentialVersion: { type: Number, default: 0 },
  },
  { timestamps: true },
);
clientSchema.index({ website: 1, email: 1 }, { unique: true });
export const StoreClient = model('StoreClient', clientSchema);
const hash = (value) => createHash('sha256').update(value).digest('hex');
const cookie = (req) => 'bn_admin_' + req.website._id;
const cookieOpts = (req) => ({
  httpOnly: true,
  secure: req.app.locals.config.secure,
  sameSite: 'strict',
  path: '/',
});
function current(req) {
  const token = req.cookies[cookie(req)];
  if (!/^[a-f0-9]{64}$/.test(token || '')) return;
  return { _id: hash(token), website: req.website._id, owner: req.website.owner };
}
async function authenticate(req, res) {
  const email = String(req.body.email || '')
    .trim()
    .toLowerCase();
  const user = await User.findOne({ _id: req.website.owner, email, scope: null }).select('+passwordHash');
  let client = null;
  if (user && creator(user) && (await matchesPassword(req.body.password, user.passwordHash))) {
    client = null;
  } else {
    client =
      (await Staff.findOne({ site: req.website._id, owner: req.website.owner, email }).select(
        '+passwordHash',
      )) || (await StoreClient.findOne({ website: req.website._id, email }).select('+passwordHash'));
    if (!client || !(await matchesPassword(req.body.password, client.passwordHash)))
      throw new HttpError(401, 'Invalid email or password for this website.');
  }
  const existing = current(req);
  if (existing) await AdminSession.deleteOne(existing);
  const token = randomBytes(32).toString('hex');
  const maxAge = Math.min(8 * 3600000, req.app.locals.config.sessionMs);
  await AdminSession.create({
    _id: hash(token),
    website: req.website._id,
    owner: req.website.owner,
    clientId: client ? client._id : null,
    expires: new Date(Date.now() + maxAge),
    version: client ? client.version || client.credentialVersion || 0 : user.credentialVersion || 0,
  });
  res.cookie(cookie(req), token, { ...cookieOpts(req), maxAge }).sendStatus(204);
}
async function protect(req, res, next) {
  const filter = current(req);
  const session = filter && (await AdminSession.findOne({ ...filter, expires: { $gt: new Date() } }).lean());
  if (!session) {
    if (req.baseUrl === '/admin' && req.path === '/') return res.redirect(302, '/admin/login');
    throw new HttpError(401, 'Sign in to this website to continue.');
  }
  if (session.clientId) {
    const staff = await Staff.findOne({
      _id: session.clientId,
      site: req.website._id,
      owner: req.website.owner,
    }).lean();
    if (staff && staff.version === session.version) {
      req.staff = staff;
      req.user = {
        _id: req.website.owner,
        clientId: staff._id,
        email: staff.email,
        name: staff.name,
        isClient: true,
        role: 'owner',
      };
      return next();
    }
    const client = await StoreClient.findOne({ _id: session.clientId, website: req.website._id })
      .select('email name credentialVersion')
      .lean();
    if (!client || (client.credentialVersion || 0) !== session.version) {
      if (req.baseUrl === '/admin' && req.path === '/') return res.redirect(302, '/admin/login');
      throw new HttpError(401, 'Sign in to this website to continue.');
    }
    req.staff = client;
    req.user = {
      _id: req.website.owner,
      email: client.email,
      name: client.name,
      role: 'owner',
      clientId: client._id,
      isClient: true,
    };
    return next();
  }
  const user = await User.findById(session.owner).select('email role name credentialVersion').lean();
  if (!creator(user) || (user.credentialVersion || 0) !== session.version) {
    if (req.baseUrl === '/admin' && req.path === '/') return res.redirect(302, '/admin/login');
    throw new HttpError(401, 'Sign in to this website to continue.');
  }
  req.user = user;
  next();
}
// Only the packaged, trusted admin entry points are built here. No uploaded code.
const assets = new Map();
async function script(name) {
  if (!assets.has(name)) {
    const task = build({
      entryPoints: [fileURLToPath(new URL('../../admin/' + name + '.jsx', import.meta.url))],
      write: false,
      bundle: true,
      jsx: 'automatic',
      platform: 'browser',
      format: 'iife',
      outdir: 'admin',
      minify: true,
      legalComments: 'inline',
      define: { 'process.env.NODE_ENV': '"production"' },
    })
      .then((result) =>
        Object.fromEntries(result.outputFiles.map((f) => [f.path.split('.').pop(), f.contents])),
      )
      .catch((e) => {
        assets.delete(name);
        throw e;
      });
    assets.set(name, task);
  }
  return assets.get(name);
}
const escapeAttr = (s) =>
  String(s || '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
function darken(hex, amount = 0.14) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.round(((n >> 16) & 255) * (1 - amount)));
  const g = Math.max(0, Math.round(((n >> 8) & 255) * (1 - amount)));
  const b = Math.max(0, Math.round((n & 255) * (1 - amount)));
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}
function toHex(r, g, b) {
  return (
    '#' +
    [r, g, b]
      .map((v) =>
        Math.max(0, Math.min(255, Math.round(v)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
function isVivid(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255,
    g = (n >> 8) & 255,
    b = n & 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  return max - min > 22 && max > 35 && min < 220;
}
async function siteTheme(website) {
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const folderFilter = website.folder
    ? { folder: new RegExp('^' + esc(website.folder) + '$', 'i') }
    : { folder: { $in: ['', null] } };
  const pages = await Page.find({ owner: website.owner, ...folderFilter })
    .select('design css html rules')
    .limit(4)
    .lean();
  let accent = '';
  for (const p of pages) {
    const blob = JSON.stringify([p.design, p.rules]) + ' ' + (p.css || '') + ' ' + (p.html || '');
    const named = blob.match(
      /"(?:accentColor|buttonColor|accent)"\s*:\s*"(#[a-f0-9]{6})"|data-accent="(#[a-f0-9]{6})"|--(?:accent|brand|primary|btn)\s*:\s*(#[a-f0-9]{6})/i,
    );
    const pick = named?.slice(1).find(Boolean);
    if (pick && isVivid(pick)) {
      accent = pick;
      break;
    }
  }
  if (!accent) {
    const counts = new Map();
    for (const p of pages) {
      const blob = (p.css || '') + ' ' + JSON.stringify([p.design, p.rules]) + ' ' + (p.html || '');
      for (const m of blob.matchAll(/#[a-f0-9]{6}\b/gi)) {
        const c = m[0].toLowerCase();
        if (isVivid(c)) counts.set(c, (counts.get(c) || 0) + 1);
      }
      for (const m of blob.matchAll(/rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)/gi)) {
        const c = toHex(+m[1], +m[2], +m[3]);
        if (isVivid(c)) counts.set(c, (counts.get(c) || 0) + 1);
      }
    }
    accent = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  }
  const base = website.brand || {};
  const primary = base.accent || accent || '#08635b';
  const palette = brandCss({
    name: base.name || 'Store',
    accent: primary,
    ink: base.ink || darken(primary, 0.58),
    surface: base.surface || '#f6f8f7',
    type: base.type || 'modern',
  });
  if (palette) return palette;
  if (!accent) return '';
  const hover = darken(accent, 0.16);
  return `:root{--accent:${accent};--action:${accent};--hover:${hover};--tint:${accent}18;--focus:${accent}30;--panel-base:${accent}22;--panel-bloom:${accent}33;--art-accent:${accent};--art-tint:${accent}18;--action-shadow:0 3px 8px ${accent}33,inset 0 1px 1px #ffffff35;}`;
}
const html = (name) => (req, res) => {
  const brand = escapeAttr(req.website?.brand?.name || req.website?.label || 'Store admin');
  res
    .type('html')
    .send(
      '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="bn-brand" content="' +
        brand +
        '"><title>' +
        brand +
        ' · Store administration</title><link rel="stylesheet" href="/admin/' +
        name +
        '.css"><link rel="stylesheet" href="/admin/theme.css"></head><body><div id="root"></div><script defer src="/admin/' +
        name +
        '.js"></script></body></html>',
    );
};
export function mountAdmin(app, router) {
  const panel = Router();
  panel.use((req, res, next) => {
    res.set(
      'Content-Security-Policy',
      "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'self'; img-src 'self' data:; script-src 'self'; style-src 'self'",
    );
    next();
  });
  panel.get('/theme.css', async (req, res) => res.type('css').send(await siteTheme(req.website)));
  function mount(name) {
    for (const ext of ['css', 'js'])
      panel.get('/' + name + '.' + ext, async (req, res) => {
        res.type(ext).send(Buffer.from((await script(name))[ext]));
      });
  }
  panel.get('/', (req, res, next) => {
    const host = req.website.domain;
    if (host && req.query.local !== '1' && req.get('host')?.toLowerCase() !== host)
      return res.redirect(302, 'https://' + host + '/admin');
    next();
  });
  panel.get('/brand.css', (req, res) => res.type('css').send(brandCss(req.website.brand)));
  panel.get('/brand.json', (req, res) => res.json({ name: req.website.label }));
  panel.get('/login', html('login'));
  mount('login');
  panel.use(protect);
  panel.get('/', html('dashboard'));
  mount('dashboard');
  panel.use((req, res) => res.sendStatus(404));
  app.use('/admin', panel);
  router.post(
    '/owner-login',
    limitRequests(15, 900000),
    json({ limit: '4kb' }),
    validate(login),
    authenticate,
  );
  router.use('/admin', protect);
  router.get('/admin/me', async (req, res) =>
    res.json({
      id: req.user.id || String(req.user.clientId || req.user._id),
      name: req.user.name,
      email: req.user.email,
      isClient: Boolean(req.user.isClient),
      role: req.user.isClient ? 'subadmin' : 'superadmin',
      storeLink: req.app.locals.storeLink ? await req.app.locals.storeLink(req) : '/',
      website:
        req.website.brand?.name ||
        (await req.app.locals.resolveSite?.(req)) ||
        req.app.locals.site ||
        req.website.label,
    }),
  );
  router.post('/admin/password', json({ limit: '4kb' }), async (req, res) => {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    if (newPassword.length < 6 || newPassword.length > 128)
      throw new HttpError(422, 'Use a password between 6 and 128 characters.');
    const sessFilter = current(req);
    if (req.staff?.site) {
      const staff = await Staff.findOne({
        _id: req.staff._id,
        site: req.website._id,
        version: req.staff.version,
      }).select('+passwordHash');
      if (!staff || !(await matchesPassword(currentPassword, staff.passwordHash)))
        throw new HttpError(401, 'Current password is incorrect.');
      staff.passwordHash = await hashPassword(newPassword);
      staff.version++;
      await staff.save();
      await AdminSession.updateOne(sessFilter, { $set: { version: staff.version } });
    } else if (req.user.isClient) {
      const client = await StoreClient.findOne({ _id: req.user.clientId, website: req.website._id }).select(
        '+passwordHash',
      );
      if (!client || !(await matchesPassword(currentPassword, client.passwordHash)))
        throw new HttpError(401, 'Current password is incorrect.');
      client.passwordHash = await hashPassword(newPassword);
      client.credentialVersion = (client.credentialVersion || 0) + 1;
      await client.save();
      if (sessFilter)
        await AdminSession.updateOne(sessFilter, { $set: { version: client.credentialVersion } });
    } else {
      const user = await User.findById(req.user._id).select('+passwordHash');
      if (!user || !(await matchesPassword(currentPassword, user.passwordHash)))
        throw new HttpError(401, 'Current password is incorrect.');
      user.passwordHash = await hashPassword(newPassword);
      user.credentialVersion = (user.credentialVersion || 0) + 1;
      await user.save();
      if (sessFilter) await AdminSession.updateOne(sessFilter, { $set: { version: user.credentialVersion } });
    }
    res.sendStatus(204);
  });
  router.post('/admin/logout', async (req, res) => {
    await AdminSession.deleteOne(current(req));
    res.clearCookie(cookie(req), cookieOpts(req)).sendStatus(204);
  });
  router.use('/admin/company', companyRoutes());
  ownerStore(router);
  router.use('/admin/products', productsRouter());
  router.get('/admin/media', async (req, res) => {
    res.json({
      items: await Media.find({ owner: req.user._id, ...(await staffMedia(req)) })
        .select('name folder mime')
        .sort({ createdAt: -1 })
        .lean(),
    });
  });
  router.post(
    '/admin/media',
    limitRequests(30, 60000),
    media.receive,
    validate(mediaFields),
    media.createMedia,
  );
  router.get(
    '/admin/media/:id/content',
    (req, res, next) => validateId(req, res, next, req.params.id),
    async (req, res) => {
      const asset = await Media.findOne({
        _id: req.params.id,
        owner: req.user._id,
        ...(await staffMedia(req)),
      })
        .select('+storageKey')
        .lean();
      if (!asset) throw new HttpError(404, 'Image unavailable.');
      return media.sendImage(req, res, asset);
    },
  );
}
