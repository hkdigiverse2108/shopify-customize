// Modified for BlockNest Local Studio on 29 December 2026.
// Modified for BlockNest Store — Stage 1, owner and customer access.
import { z } from 'zod';
import { resolve } from 'node:path';

const environment = z.object({
  PUBLIC_URL: z.string().url().refine(value => {
    const u = new URL(value);
    return !u.username && !u.password && u.pathname === '/' && !u.search && !u.hash &&
      (u.protocol === 'https:' || (u.protocol === 'http:' && ['localhost','127.0.0.1'].includes(u.hostname)));
  }).default('http://127.0.0.1:8080'),
  RESEND_API_KEY: z.string().trim().max(512).default(''),
  MAIL_FROM: z.union([z.literal(''), z.string().email()]).default(''),
  OPENAI_API_KEY: z.string().trim().max(1024).default(''),
  OPENAI_MODEL: z.string().regex(/^[a-zA-Z0-9._-]{1,100}$/).default('gpt-5-mini'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  MONGODB_URI: z.string().regex(/^mongodb(?:\+srv)?:\/\/[^\s]+$/).default('mongodb://127.0.0.1:27017/blocknest'),
  UPLOAD_DIR: z.string().trim().min(1).default('./uploads'),
  SECURE_COOKIES: z.enum(['true', 'false']).default('false'),
  TRUST_PROXY: z.enum(['0', '1']).default('0'),
  ACCESS_TTL_SECONDS: z.coerce.number().int().min(30).max(3600).default(900),
  SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(7)
});

export function settings(env = process.env) {
  const result = environment.safeParse(env);
  if (!result.success) {
    throw new Error('Invalid configuration for ' + result.error.issues.map(i => i.path[0]).join(', '));
  }
  const config = result.data;
  return {
    publicUrl:new URL(config.PUBLIC_URL).origin, mailKey:config.RESEND_API_KEY, mailFrom:config.MAIL_FROM,
    aiKey:config.OPENAI_API_KEY, aiModel:config.OPENAI_MODEL,
    port: config.PORT,
    mongoUri: config.MONGODB_URI,
    uploadDir: resolve(config.UPLOAD_DIR),
    secure: config.SECURE_COOKIES === 'true',
    proxyHops: Number(config.TRUST_PROXY),
    accessMs: config.ACCESS_TTL_SECONDS * 1000,
    sessionMs: config.SESSION_TTL_DAYS * 86_400_000
  };
}
