// Modified for BlockNest Local Studio on 29 December 2026.
import {materialize,pageFields} from '../../design/pages.js';
import { Page, ReusableBlock, Media, Folder } from '../../database/index.js';
import {
  fields, pathKey, owned, findOwned, conflict, edit, insert, cleanStylesheet, cleanContent
} from '../../helper/index.js';

export function remove(model) {
  return async (req,res) => {
    const row=await model.findOneAndDelete({...owned(req),revision:req.body.revision});
    if (!row) return conflict(req,model);
    res.sendStatus(204);
  };
}
export function list(model) {
  return async (req,res) => {
    const filter={owner:req.user._id};
    if (req.query.kind) filter.kind=req.query.kind;
    if (req.query.folder !== undefined) filter.folder=req.query.folder;
    const items=await model.find(filter).select(fields(model)).sort({updatedAt:-1,_id:-1}).lean();
    res.json({items,total:items.length,ownerId:String(req.user._id)});
  };
}
export async function overview(req,res) {
  const owner=req.user._id;
  const [pages,blocks,folders]=await Promise.all([Page,ReusableBlock,Folder].map(model=>
    model.find({owner}).select(fields(model)).sort({updatedAt:-1,_id:-1}).lean()));
  res.json({pages,blocks,folders,ownerId:String(owner)});
}
function pageMeta({name,folder,filename}) {
  return {name,folder,filename,pathKey:pathKey(folder,filename)};
}
export const getContent = model => async (req,res) => {
  const row=await findOwned(req,model,model===Page?'+html +rules +css +design':'+html +rules');
  res.json({...materialize(row),ownerId:String(req.user._id)});
};
export const newPage = (req,res) => insert(req,res,Page,{
  ...pageMeta(req.body),template:req.body.template,...pageFields(req.body)
});
export const updatePage = (req,res) => edit(req,res,Page,{...pageFields(req.body)});
export const renamePage = (req,res) => edit(req,res,Page,pageMeta(req.body));
export async function duplicate(req,res) {
  const row=await findOwned(req,Page,'+html +rules +css +design');
  if (row.revision!==req.body.revision) return conflict(req,Page);
  return insert(req,res,Page,{...pageMeta(req.body),...pageFields(materialize(row)),template:row.template});
}
export const newBlock = (req,res) => insert(req,res,ReusableBlock,{
  name:req.body.name,kind:req.body.kind,pathKey:pathKey(req.body.kind,req.body.name),...cleanContent(req.body,true)
});
export async function renameBlock(req,res) {
  const row=await findOwned(req,ReusableBlock);
  return edit(req,res,ReusableBlock,{name:req.body.name,pathKey:pathKey(row.kind,req.body.name)});
}
export const newFolder = (req,res) => insert(req,res,Folder,{
  ...req.body,name:req.body.folder.split('/').at(-1),pathKey:pathKey(req.body.area,req.body.folder)
});
