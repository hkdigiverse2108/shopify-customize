import { sourceKinds } from '../common/enum.js';
import { z } from 'zod';

export const requestAI=z.strictObject({prompt:z.string().trim().min(2).max(12000)});
export const requestCode=z.strictObject({kind:z.enum(sourceKinds),source:z.string().max(2097152)});
export const requestEmbed=z.strictObject({provider:z.string().regex(/^[a-z]{1,25}$/),url:z.string().trim().min(8).max(2048)});
