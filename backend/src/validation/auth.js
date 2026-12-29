// Modified for BlockNest Store — Stage 1, owner and customer access.
import { z } from 'zod';
import { HttpError } from '../common/httpStatus.js';
import { name, email, password } from './user.js';

export const login = z.strictObject({ email, password });
export const register = z.strictObject({
  name, email, password: password.min(12, 'Use at least 12 characters.')
    .refine(value => value.trim().length > 0, 'Choose a password with more than spaces.')
});
export const empty = z.strictObject({});

export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const fields = {};
      for (const issue of result.error.issues) {
        if (issue.path.length) fields[issue.path[0]] ??= issue.message;
      }
      throw new HttpError(422, 'Check the submitted fields.', fields);
    }
    req.body = result.data;
    next();
  };
}

export const recoveryRequest=z.strictObject({email});
export const recoverySubmit=z.strictObject({
  token:z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  password:register.shape.password,
  setup:z.boolean().default(false)
});
