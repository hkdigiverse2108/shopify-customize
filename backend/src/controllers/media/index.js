// Modified for BlockNest Local Studio on 29 December 2026.
// Modified for BlockNest Store Stage 2 — product catalog.
import multer from 'multer';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { writeFile, unlink, readFile, constants } from 'node:fs/promises';
import { Media, Product } from '../../database/index.js';
import { HttpError } from '../../common/index.js';
import { decodeImage, edit, conflict, findOwned, owned, pathKey } from '../../helper/index.js';

const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024,files:1,fields:1,parts:3,fieldSize:800}}).single('file');
export function receive(req,res,next) {
  upload(req,res,error=>{
    if (error) return next(new HttpError(error.code==='LIMIT_FILE_SIZE'?413:422,'Choose one image up to 5 MiB.'));
    next();
  });
}
function path(req,key) {
  if (!/^[a-f0-9]{32}$/.test(key)) throw new HttpError(404,'Unknown asset.');
  return join(req.app.locals.config.uploadDir,key);
}
export async function createMedia(req,res) {
  const {data,info}=await decodeImage(req.file);
  const folder=req.body.folder;
  const stem=req.file.originalname.replace(/\.[^.]*$/,'').replace(/[^\w -]/g,'').trim().slice(0,85) || 'image';
  const name=stem+'.webp';
  const storageKey=randomBytes(16).toString('hex');
  const dest=path(req,storageKey);
  await writeFile(dest,data,{flag:'wx',mode:0o600});
  try {
    const record=await Media.create({store:req.website?._id,owner:req.user._id,name,folder,pathKey:pathKey(folder,name),storageKey,
      bytes:data.length,mime:'image/webp',width:info.width,height:info.pageHeight || info.height});
    res.status(201).json({_id:record._id,name,folder,revision:record.revision,bytes:record.bytes,mime:record.mime,width:record.width,height:record.height});
  } catch(error) {
    await unlink(dest).catch(()=>{});
    throw error;
  }
}
export async function serveMedia(req,res) {
  const record=await findOwned(req,Media,'+storageKey');
  return sendImage(req,res,record);
}
export async function sendImage(req,res,record) {
  const data=await readFile(path(req,record.storageKey),{flag:constants.O_RDONLY|constants.O_NOFOLLOW}).catch(()=>null);
  if (!data) throw new HttpError(404,'Image unavailable.');
  res.type('image/webp').set('Content-Disposition','inline; filename="image.webp"').send(data);
}
export function renameMedia(req,res) {
  const {name,folder}=req.body;
  if (!/^[\p{L}\p{N}_ -]{1,95}\.webp$/u.test(name)) throw new HttpError(422,'Use a simple name ending in .webp.');
  return edit(req,res,Media,{name,folder,pathKey:pathKey(folder,name)});
}
export async function removeMedia(req,res) {
  if(await Product.exists({owner:req.user._id,archived:false,$or:[{images:req.params.id},{'display.proof.before':req.params.id},{'display.proof.after':req.params.id}]}))throw new HttpError(409,'Remove this image from its product first.');
  const record=await Media.findOneAndDelete({...owned(req),revision:req.body.revision}).select('+storageKey');
  if (!record) return conflict(req,Media);
  await unlink(path(req,record.storageKey)).catch(error=>{if(error.code!=='ENOENT') throw error;});
  res.sendStatus(204);
}
