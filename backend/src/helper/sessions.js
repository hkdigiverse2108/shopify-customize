// Modified for BlockNest Store — Stage 1, owner and customer access.
import { createHash, randomBytes } from 'node:crypto';
import { Session } from '../database/models/user-session.js';
import { HttpError } from '../common/httpStatus.js';

const digest = value => createHash('sha256').update(value).digest('hex');
const validToken = value => typeof value === 'string' && /^[\w-]{43}$/.test(value);
const token = () => randomBytes(32).toString('base64url');

function validVersion(session) {
  return session?.user && (session.user.credentialVersion ?? 0) === (session.credentialVersion ?? 0);
}

function pair() {
  const access = token();
  const refresh = token();
  return { access, refresh, hashes: { accessHash: digest(access), refreshHash: digest(refresh) } };
}

export async function openSession(user, config, credentialVersion = 0) {
  const tokens = pair();
  const now = Date.now();
  const expiresAt = new Date(now + config.sessionMs);
  await Session.create({
    user, credentialVersion, ...tokens.hashes, expiresAt, accessUntil: new Date(now + config.accessMs)
  });
  return { ...tokens, expiresAt };
}

export async function currentUser(access) {
  if (!validToken(access)) return null;
  const now = new Date();
  const session = await Session.findOne({
    accessHash: digest(access), accessUntil: { $gt: now }, expiresAt: { $gt: now }
  }).populate('user', 'name email role scope credentialVersion').lean();
  return validVersion(session) ? session.user : null;
}

export async function rotateSession(refresh, config) {
  const expired = new HttpError(401, 'Your session expired. Sign in again.');
  if (!validToken(refresh)) throw expired;
  const tokens = pair();
  // Only one simultaneous request can consume this refresh token. Keep absolute expiry.
  const session = await Session.findOneAndUpdate({
    refreshHash: digest(refresh), expiresAt: { $gt: new Date() }
  }, { $set: { ...tokens.hashes, accessUntil: new Date(Date.now() + config.accessMs) } },
  { returnDocument: 'after' }).populate('user', 'name email role scope credentialVersion').lean();
  if (!validVersion(session)) throw expired;
  return { ...tokens, user: session.user, expiresAt: session.expiresAt };
}

export async function revokeSession(cookies) {
  const matches = [];
  if (validToken(cookies.bn_site_access)) matches.push({ accessHash: digest(cookies.bn_site_access) });
  if (validToken(cookies.bn_refresh)) matches.push({ refreshHash: digest(cookies.bn_refresh) });
  if (matches.length) await Session.deleteMany({ $or: matches });
}
