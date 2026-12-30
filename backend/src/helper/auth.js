// Modified for BlockNest Store — Stage 1, owner and customer access.
import { currentUser } from './sessions.js';
import { HttpError } from '../common/httpStatus.js';

export async function requireUser(req, res, next) {
  const user = await currentUser(req.cookies.bn_site_access);
  if (!user) throw new HttpError(401, 'Please sign in to continue.');
  req.user = user;
  next();
}

export function requireOwner(req, res, next) {
  if (!['owner','creator'].includes(req.user?.role)) throw new HttpError(403, 'Only the store owner can open this area.');
  next();
}

function cookieOptions(config, path) {
  return { httpOnly: true, sameSite: 'strict', secure: config.secure, path };
}

export function setCookies(res, tokens) {
  const config = res.app.locals.config;
  const remaining = Math.max(0, tokens.expiresAt.getTime() - Date.now());
  res.cookie('bn_site_access', tokens.access, {
    ...cookieOptions(config, '/'), maxAge: Math.min(config.accessMs, remaining)
  });
  res.cookie('bn_refresh', tokens.refresh, {
    ...cookieOptions(config, '/api/auth'), maxAge: remaining
  });
}

export function clearCookies(res) {
  const config = res.app.locals.config;
  res.clearCookie('bn_site_access', cookieOptions(config, '/'));
  res.clearCookie('bn_refresh', cookieOptions(config, '/api/auth'));
}
