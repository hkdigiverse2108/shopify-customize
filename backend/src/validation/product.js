import {z} from 'zod';
const id=z.string().regex(/^[a-f0-9]{24}$/);
const text=max=>z.string().trim().min(1).max(max).regex(/^[^<>\p{Cc}]+$/u);
const variant=z.strictObject({
  _id:id.optional(),
  label:text(50),
  pricePaise:z.number().int().min(1).max(100000000),
  stock:z.number().int().min(0).max(1000000)
});
const unique=values=>new Set(values).size===values.length;
const fields={
  name:text(120),
  slug:z.string().max(90).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/,'Use lowercase letters, numbers and single hyphens.'),
  description:z.string().trim().max(5000).regex(/^[^<>\x00-\x08\x0b-\x1f]*$/,'Enter plain text.'),
  published:z.boolean(),
  images:z.array(id).max(8).refine(unique,'Use each image once.'),
  variants:z.array(variant).min(1).max(40)
    .refine(list=>unique(list.map(v=>v.label.toLowerCase())),'Choose a distinct label for each size.')
    .refine(list=>unique(list.map(v=>v._id).filter(Boolean)),'A variant may only appear once.')
};
export const productCreate=z.strictObject(fields);
export const productUpdate=z.strictObject({...fields,revision:z.number().int().positive()});
