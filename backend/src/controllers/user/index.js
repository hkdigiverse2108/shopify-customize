// Modified for BlockNest Store — Stage 1, owner and customer access.
import { currentUser, profile } from '../../helper/index.js';

export async function session(req, res) {
  const user = await currentUser(req.cookies.bn_site_access);
  res.json({ user: user ? profile(user) : null, canRefresh: Boolean(req.cookies.bn_refresh) });
}

export function me(req, res) {
  res.json({ user: profile(req.user) });
}
