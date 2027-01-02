import { folder } from '../validation/library.js';
import { rateLimit } from 'express-rate-limit';
import { HttpError } from '../common/httpStatus.js';

export function limitRequests(limit, windowMs) {
  return rateLimit({
    limit, windowMs, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { message: 'Too many requests. Please wait and try again.' }
  });
}

export function requestPolicy(req, res, next) {
  const keys=Object.keys(req.query);
  const filter=req.method==='GET' && keys.length===1 && (
    (req.path==='/media' && folder.safeParse(req.query.folder).success) ||
    (req.path==='/blocks' && ['section','block'].includes(req.query.kind)));
  if (keys.length && !filter) throw new HttpError(400, 'Unexpected query parameters.');
  if (['GET', 'HEAD'].includes(req.method)) return next();

  // Only same-origin scripts can send this custom header. No CORS preflight is granted.
  const origin = req.get('origin');
  const site = req.get('sec-fetch-site');
  const host = req.get('host');
  const forwardedHttps = req.get('x-forwarded-proto') === 'https';
  const tunnelOrigin = forwardedHttps && site === 'same-origin' && /^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/i.test(origin || '');
  const scheme = (req.app.locals.config.secure || forwardedHttps) ? 'https' : 'http';
  if (req.get('x-blocknest') !== '1' || (site && site !== 'same-origin') ||
      (origin && !tunnelOrigin && origin !== scheme + '://' + host)) {
    throw new HttpError(403, 'Open BlockNest directly and try again.');
  }
  if (req.method==='POST' && ['/media','/admin/media','/admin/commerce/video'].includes(req.path) && req.is('multipart/form-data')) return next();
  if (!req.is('application/json')) throw new HttpError(415, 'Send an application/json request.');
  next();
}
