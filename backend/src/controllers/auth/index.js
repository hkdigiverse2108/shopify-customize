// Modified for BlockNest Local Studio on 29 December 2026.
// Modified for BlockNest Store — Stage 1, owner and customer access.
import { consumeTicket, mailRecovery } from '../../helper/recovery.js';
import { User } from '../../database/index.js';
import { hashPassword, matchesPassword, HttpError } from '../../common/index.js';
import { openSession, revokeSession, rotateSession, setCookies, clearCookies, profile } from '../../helper/index.js';

const accountScope=req=>req.app.locals.storefrontOnly&&req.website?._id!=='store'?req.website?._id||null:null;
async function signIn(req, res, user, status) {
  await revokeSession(req.cookies);
  const session = await openSession(user._id, req.app.locals.config, user.credentialVersion);
  setCookies(res, session);
  res.status(status).json({ user: profile(user) });
}

export async function register(req, res) {
  const { name, email, password } = req.body;
  let user;
  try {
    user = await User.create({ name, email, scope:accountScope(req), role:req.createBuilder?'creator':'customer', passwordHash: await hashPassword(password) });
  } catch (error) {
    if (error.code === 11000) {
      throw new HttpError(409, 'An account already uses this email. Sign in instead.');
    }
    throw error;
  }
  await signIn(req, res, user, 201);
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email,scope:accountScope(req) }).select('+passwordHash').lean();
  if (!await matchesPassword(password, user?.passwordHash) || (req.app.locals.storefrontOnly && user?.role !== 'customer')) {
    throw new HttpError(401, 'Incorrect email or password.');
  }
  await signIn(req, res, user, 200);
}

export async function refresh(req, res) {
  const session = await rotateSession(req.cookies.bn_refresh, req.app.locals.config);
  if(req.app.locals.storefrontOnly&&(session.user.role!=='customer'||(session.user.scope||null)!==accountScope(req)))throw new HttpError(401,'Sign in on this website.');
  setCookies(res, session);
  res.json({ user: profile(session.user) });
}

export async function logout(req, res) {
  await revokeSession(req.cookies);
  clearCookies(res);
  res.status(204).end();
}

export function forgot(req,res){
  const config=req.app.locals.config;
  if(!config.mailKey||!config.mailFrom)throw new HttpError(503,'Email recovery is not configured. Contact your store operator for a reset link.');
  res.status(202).json({message:'If an account exists, a reset link will be sent.'});
  mailRecovery(config,req.body.email).catch(()=>console.error('Password reset email could not be sent.'));
}

export async function reset(req,res){
  await consumeTicket(req.body);
  await revokeSession(req.cookies);
  clearCookies(res);
  res.sendStatus(204);
}
