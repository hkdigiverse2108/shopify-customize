import { z } from 'zod';

export const name = z.string().trim().min(2, 'Enter at least 2 characters.').max(60, 'Use up to 60 characters.')
  .regex(/^[^<>\p{Cc}\p{Cf}]+$/u, 'Enter a valid name.');
export const email = z.string().trim().max(254, 'Use up to 254 characters.')
  .email('Enter a valid email address.').toLowerCase();
export const password = z.string().min(1, 'Enter your password.').max(128, 'Use up to 128 characters.');
