// BlockNest • website ownership is resolved on the server, never from a submitted owner ID.
import {Schema,model,Types} from 'mongoose';
import {Page,User} from '../database/index.js';
import {HttpError} from '../common/httpStatus.js';

const website=new Schema({
 _id:String,owner:{type:Schema.Types.ObjectId,required:true,ref:'User'},folder:String,label:String,domain:String,pending:String,challenge:String,brand:Schema.Types.Mixed
},{timestamps:true,strict:'throw'});
website.index({owner:1,folder:1},{unique:true});
website.index({domain:1},{unique:true,partialFilterExpression:{domain:{$type:'string'}}});
export const Website=model('Website',website);
export const creator=user=>['creator','owner'].includes(user?.role);
export const legacy='store';
export const siteId=req=>req.website?._id||legacy;
export const scope=req=>({site:siteId(req)===legacy?null:siteId(req)});
export const customerScope=req=>scope(req).site;
export const origin=()=>new URL(process.env.LIVE_URL||'http://localhost:8081').origin;
export function liveAddress(id){
 const url=new URL(origin());
 if(id!==legacy)url.hostname=id+'.localhost';
 return url.origin;
}
export async function resolveProject(user,ref='root'){
 let folder='';
 if(ref!=='root'){
   if(!/^[a-f\d]{24}$/.test(ref))throw new HttpError(400,'Invalid page reference.');
   const page=await Page.findOne({_id:ref,owner:user._id}).select('folder').lean();
   if(!page)throw new HttpError(404,'Page unavailable. Reopen the editor.');
   folder=(page.folder||'').trim();
 }
 const query={owner:user._id,folder:folder.toLowerCase()};
 const id=user.role==='owner'&&!folder?legacy:new Types.ObjectId().toString();
 const label=folder||user.name+'’s website';
 try{
  return await Website.findOneAndUpdate(query,{$setOnInsert:{_id:id,...query,label,createdAt:new Date(),updatedAt:new Date()}},
    {upsert:true,returnDocument:'after',timestamps:false}).lean();
 }catch(e){
   if(e.code!==11000)throw e;
   const existing=await Website.findOne(query).lean();
   if(!existing)throw new HttpError(409,'This store already belongs to another account.');
   return existing;
 }
}
export async function builderSite(req,res,next){
 const account=req.get('x-blocknest-owner');
 if(account&&account!==String(req.user._id))throw new HttpError(403,'Account changed. Reopen the editor.');
 req.website=await resolveProject(req.user,req.params.pageRef||req.get('x-blocknest-page')||'root');
 next();
}
export async function lookup(id){
 if(id!==legacy&&!/^[a-f\d]{24}$/.test(id||''))return null;
 const data=await Website.findById(id).lean();
 if(data||id!==legacy)return data;
 const old=await User.findOne({role:'owner'}).lean();
 return old?resolveProject(old):null;
}
export function draftAddress(id){
 const url=new URL(origin());
 url.hostname='draft-'+id+'.localhost';
 return url.origin;
}
export function localId(req){
 const host=req.get('host')||'';
 const draft=/^draft-(store|[a-f0-9]{24})\.localhost(?::[0-9]+)?$/.exec(host);
 if(draft&&host===new URL(draftAddress(draft[1])).host){req.isDraft=true;return draft[1];}
 if(host===new URL(origin()).host)return legacy;
 const id=host.split('.')[0];
 return /^[a-f\d]{24}$/.test(id)&&host===new URL(liveAddress(id)).host?id:null;
}
