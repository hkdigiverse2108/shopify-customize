// Modified for BlockNest Store — Stage 1, owner and customer access.
import { request } from './api.js';

let restoring;
const exclusive = task => globalThis.navigator?.locks
  ? navigator.locks.request('blocknest.session', task) : task();

export function restoreSession() {
  if (!restoring) {
    restoring = exclusive(async () => {
      const session = await request('auth/session');
      if (session.user || !session.canRefresh) return session;
      return request('auth/refresh', {});
    }).finally(() => { restoring = undefined; });
  }
  return restoring;
}

export const authenticate = (values, registering) =>
  exclusive(() => request(registering ? 'auth/create-account' : 'auth/login', values));
export const signOut = () => exclusive(() => request('auth/logout', {}));

export async function protectedGet(path) {
  try {
    return await request(path);
  } catch (error) {
    if (error.status !== 401) throw error;
    await restoreSession();
    return request(path);
  }
}

export const requestReset=email=>request('auth/forgot',{email});
export const setPassword=(token,password,setup)=>request('auth/reset',{token,password,setup});
