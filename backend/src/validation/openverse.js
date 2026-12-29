import { z } from 'zod';

export const searchFields=z.strictObject({q:z.string().trim().min(2).max(80),page:z.number().int().min(1).max(20),
  license:z.enum(['cc0','pdm','by','by-sa']),aspect:z.enum(['','tall','wide','square'])});
