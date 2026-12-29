import { Page, ReusableBlock, Media, Folder } from '../database/index.js';
import { HttpError } from '../common/httpStatus.js';

const paths = new Map([[Page,'filename preset template'],[ReusableBlock,'kind'],[Media,'mime bytes width height'],[Folder,'area']]);
export const fields = model => 'name folder revision updatedAt ' + paths.get(model);
export const pathKey = (folder,name) => (folder + '/' + name).normalize('NFC').toLowerCase();
export const owned = req => ({owner:req.user._id,_id:req.params.id});

export async function findOwned(req,model,extra='') {
  const row = await model.findOne(owned(req)).select(fields(model)+' '+extra).lean();
  if (!row) throw new HttpError(404,'This item could not be found.');
  return row;
}
export async function conflict(req,model) {
  await findOwned(req,model);
  throw new HttpError(409,'This item changed in another tab. Reload before editing or save a separate copy.');
}
export async function edit(req,res,model,patch) {
  const row = await model.findOneAndUpdate({...owned(req),revision:req.body.revision},
    {$set:patch,$inc:{revision:1}},{returnDocument:'after',runValidators:true}).select(fields(model)).lean();
  if (!row) return conflict(req,model);
  res.json(row);
}

export async function insert(req,res,model,data) {
  const record=await model.create({...data,owner:req.user._id});
  res.status(201).json(await model.findById(record._id).select(fields(model)).lean());
}
