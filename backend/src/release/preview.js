// Per-site local previews. Never modify Live, Release or Git history.
import {model,Schema,Types} from 'mongoose';
import {join} from 'node:path';
import {rm} from 'node:fs/promises';
import {HttpError} from '../common/httpStatus.js';
import {draftAddress} from '../store/sites.js';
import {compile,unpack} from './compile.js';

export const Preview=model('DraftPreview',new Schema({_id:String,build:String,previous:String},{timestamps:true}));
const building=new Set();
export async function browserPreview(req,res){
 const id=req.siteKey;
 if(building.has(id))throw new HttpError(409,'A preview is already building for this website.');
 const files=unpack(req.body.files);
 if(files.get('backend/website.json')?.toString()!==JSON.stringify({websiteId:id},null,2))throw new HttpError(409,'This website changed. Open preview again.');
 const file=req.body.file||'index.html';
 if(!/^[a-z0-9_-]+\.html$/i.test(file)||!files.has('frontend/'+file))throw new HttpError(422,'Choose a page in this website.');
 const build=new Types.ObjectId().toString();
 const dir=value=>join(req.app.locals.config.uploadDir,'previews',value);
 building.add(id);
 try{
   await compile(files,dir(build));
   const old=await Preview.findById(id).lean();
   await Preview.updateOne({_id:id},{$set:{build,previous:old?.build||''}},{upsert:true});
   if(old?.previous)await rm(dir(old.previous),{recursive:true,force:true}).catch(()=>{});
   res.json({url:draftAddress(id)+'/'+(file==='index.html'?'':file),build});
 }catch(e){
   await rm(dir(build),{recursive:true,force:true}).catch(()=>{});
   throw new HttpError(422,'Could not build the browser preview. '+(e.errors?.[0]?.text||e.message||'Check the generated files.').slice(0,180));
 }finally{building.delete(id);}
}
