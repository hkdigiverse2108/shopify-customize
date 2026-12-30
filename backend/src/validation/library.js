// Modified for BlockNest Local Studio on 29 December 2026.
import {decodeDesign} from '../design/pages.js';
import { pagePresets, reusableKinds, folderAreas } from '../common/enum.js';
import templates from '../common/templates.json' with {type:'json'};
import { z } from 'zod';
import { HttpError } from '../common/httpStatus.js';

const segment = /^[\p{L}\p{N}_-][\p{L}\p{N} _-]{0,47}$/u;
export const folder = z.string().max(200).refine(v => !v || (v.split('/').length <= 6 &&
  v.split('/').every(s => segment.test(s) && s.trim() === s)), 'Use up to six folder names separated by slashes.');
const name = z.string().trim().min(1).max(100).regex(/^[^<>\\/\x00-\x1f]+$/u,'Choose a name without slashes or angle brackets.');
const filename = z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9_-]{0,79}\.html$/,'Use a filename such as home-page.html.');
const revision = z.number().int().positive().safe();
const pageMeta = {name,filename,folder};
const rule = z.strictObject({
  selector:z.string().max(135).regex(/^(?::root|[.#]-?[a-zA-Z_][\w-]*(?::hover|:active|:nth-of-type\(2n\))?)$/),
  width:z.union([0,575.98,767.98,991.98,1199.98,1399.98].map(n=>z.literal(n))),
  key:z.string().max(90).regex(/^(?:--bs-)?[a-z][a-z0-9-]*$/), value:z.string().min(1).max(250),
  owner:z.string().max(100).regex(/^$|^-?[a-zA-Z_][\w-]*$/)
});
const content = { html:z.string().min(1), rules:z.array(rule).max(4000).default([]) };
const pageBody = {nodeIds:z.array(z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/)).max(45000).optional(),...content,css:z.string().max(131072).default(''),preset:z.enum(pagePresets).default('')};
export const createPage = z.preprocess(decodeDesign,z.strictObject({...pageMeta,...pageBody,template:z.enum([...templates,'custom'])}));
export const savePage = z.preprocess(decodeDesign,z.strictObject({...pageBody,revision}));
export const editPage = z.strictObject({...pageMeta,revision});
export const createBlock = z.strictObject({name,kind:z.enum(reusableKinds),...content});
export const editBlock = z.strictObject({name,revision});
export const remove = z.strictObject({revision});
export const mediaFields = z.strictObject({folder});
export const editMedia = z.strictObject({name,folder,revision});
export const createFolder = z.strictObject({folder:folder.refine(Boolean,'Enter a folder.'),area:z.enum(folderAreas)});
export function validateId(req,res,next,id) {
  if (!/^[a-f\d]{24}$/.test(id)) throw new HttpError(400,'Invalid record ID.');
  next();
}
