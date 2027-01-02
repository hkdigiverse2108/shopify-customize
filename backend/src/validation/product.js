import { z } from 'zod';
const id = z.string().regex(/^[a-f0-9]{24}$/);
const text = (max) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .regex(/^[^<>\p{Cc}]+$/u);
const variant = z.strictObject({
  _id: id.optional(),
  units: z.number().int().min(1).max(100000).optional(),
  mrp: z.number().min(0).max(10000000).optional(),
  best: z.boolean().optional(),
  label: text(50),
  pricePaise: z.number().int().min(1).max(100000000),
  stock: z.number().int().min(0).max(1000000),
});
const unique = (values) => new Set(values).size === values.length;
const plain = (n) => z.string().trim().max(n);
const icon = z.enum([
  'Truck',
  'Rotate',
  'Shield',
  'Card',
  'Droplet',
  'Sparkles',
  'Leaf',
  'Star',
  'Check',
  'Clock',
]);
const pair = z.strictObject({ title: text(120), detail: plain(800) });
const display = z.strictObject({
  viewers: z.boolean(),
  sold: z.boolean(),
  trust: z.array(z.strictObject({ icon, title: text(120) })).max(4),
  features: z.array(pair.extend({ icon })).max(3),
  proof: z.strictObject({ title: text(120), detail: plain(650), before: id, after: id }).nullable(),
  heading: plain(150),
  steps: z.array(pair).max(16),
  tip: plain(500),
  surfaces: z.array(pair).max(16),
  cautions: z.array(text(300)).max(16),
  specs: z.array(pair).max(24),
  eco: plain(600),
  together: z.array(id).max(10).refine(unique),
  related: z.array(id).max(10).refine(unique),
});
const fields = {
  stockMode: z.enum(['variant', 'shared', 'untracked']).optional(),
  pieces: z.number().int().min(0).max(1000000).optional(),
  display: display.optional(),
  name: text(120),
  ...Object.fromEntries(
    ['category', 'badge', 'tagline', 'quality', 'hsn'].map((k) => [k, z.string().trim().max(150).optional()]),
  ),
  video: z
    .union([
      z.string().regex(/^video:[a-f0-9]{24}$/),
      z.literal(''),
      z
        .url()
        .regex(/^https:\/\//)
        .max(500),
    ])
    .optional(),
  mrp: z.number().min(0).max(10000000).optional(),
  gst: z.number().min(0).max(100).optional(),
  slug: z
    .string()
    .max(90)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens.'),
  description: z
    .string()
    .trim()
    .max(5000)
    .regex(/^[^<>\x00-\x08\x0b-\x1f]*$/, 'Enter plain text.'),
  published: z.boolean(),
  images: z.array(id).max(8).refine(unique, 'Use each image once.'),
  variants: z
    .array(variant)
    .min(1)
    .max(40)
    .refine(
      (list) => unique(list.map((v) => v.label.toLowerCase())),
      'Choose a distinct label for each size.',
    )
    .refine((list) => unique(list.map((v) => v._id).filter(Boolean)), 'A variant may only appear once.'),
};
export const productCreate = z.strictObject(fields);
export const productUpdate = z.strictObject({ ...fields, revision: z.number().int().positive() });
