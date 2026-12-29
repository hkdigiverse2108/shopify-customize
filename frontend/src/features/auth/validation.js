import { z } from 'zod';

const email = z.string().trim().max(254, 'Use up to 254 characters.')
  .email('Enter a valid email address.').toLowerCase();
const password = z.string().min(1, 'Enter your password.').max(128, 'Use up to 128 characters.');
const signIn = z.strictObject({ email, password });
const signUp = z.strictObject({
  name: z.string().trim().min(2, 'Enter at least 2 characters.').max(60, 'Use up to 60 characters.')
    .regex(/^[^<>\p{Cc}\p{Cf}]+$/u, 'Enter a valid name.'),
  email,
  password: password.min(12, 'Use at least 12 characters.')
    .refine(value => value.trim().length > 0, 'Choose a password with more than spaces.')
});

export function validateCredentials(values, registering) {
  const result = (registering ? signUp : signIn).safeParse(values);
  if (result.success) return { data: result.data };
  const errors = {};
  for (const issue of result.error.issues) errors[issue.path[0]] ??= issue.message;
  return { errors };
}
