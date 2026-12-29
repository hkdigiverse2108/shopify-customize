import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const options = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const dummySalt = randomBytes(16);

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await derive(password, salt, 64, options);
  return ['scrypt-v1', salt.toString('hex'), hash.toString('hex')].join('$');
}

export async function matchesPassword(password, saved) {
  // Also derive a key for unknown addresses to avoid a fast login failure path.
  const [version, salt, key] = saved?.split('$') ?? [];
  const actual = await derive(password, salt ? Buffer.from(salt, 'hex') : dummySalt, 64, options);
  const expected = key ? Buffer.from(key, 'hex') : Buffer.alloc(64);
  return expected.length === actual.length && timingSafeEqual(expected, actual) && version === 'scrypt-v1';
}
