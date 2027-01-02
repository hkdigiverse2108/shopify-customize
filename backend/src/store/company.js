// BlockNest company administration. An assignment is local to a single website.
import {Schema,model} from 'mongoose';
import {randomBytes} from 'node:crypto';
import {resolveTxt} from 'node:dns/promises';
import {Router,json} from 'express';
import {z} from 'zod';
import {User,Product,Page} from '../database/index.js';
import {HttpError,hashPassword} from '../common/index.js';
import {limitRequests} from '../helper/security.js';
import {validate,register} from '../validation/auth.js';
import {Website,liveAddress,scope,resolveProject} from './sites.js';

const staff=new Schema({
 site:{type:String,required:true},owner:{type:Schema.Types.ObjectId,required:true},
 email:String,name:String,passwordHash:{type:String,select:false},version:{type:Number,default:1}
},{timestamps:true});
staff.index({site:1,email:1},{unique:true});
export const Staff=model('StoreStaff',staff);
const domain=z.string().trim().toLowerCase().transform(s=>s.replace(/^https:\/\//,'').replace(/\/$/,''))
 .pipe(z.string().max(253).regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/)
 .refine(s=>!/(^|\.)(localhost|internal|local|invalid|example|test)$/.test(s),'Use a public hostname.'));
const id=z.string().regex(/^[a-f0-9]{24}$/);
const operation=z.discriminatedUnion('action',[
 register.extend({action:z.literal('add')}),
 z.strictObject({action:z.literal('reset'),id,password:register.shape.password}),
 z.strictObject({action:z.literal('remove'),id}),
 z.strictObject({action:z.literal('domain'),domain}),
 z.strictObject({action:z.literal('verify')}),
 z.strictObject({action:z.literal('disconnect')})
]);
export const adminAddress=site=>site.domain?'https://'+site.domain+'/admin':liveAddress(site._id)+'/admin';
const key=website=>({site:website._id,owner:website.owner});
export async function companyInfo(site){
 const members=await Staff.find(key(site)).select('name email').sort({name:1}).lean();
 return {id:site._id,folder:site.folder,name:site.label,domain:site.domain||'',pending:site.pending||'',
   token:site.challenge||'',members,admin:adminAddress(site),local:liveAddress(site._id)+'/admin?local=1'};
}
export async function updateCompany(site,data,resolver=resolveTxt){
 const filter={_id:site._id,owner:site.owner};
 const identity=key(site);
 if(data.action==='add'){
   if(await User.exists({_id:site.owner,email:data.email}))throw new HttpError(409,'Use an email different from the super admin.');
   try{
    await Staff.create({...identity,name:data.name,email:data.email,passwordHash:await hashPassword(data.password)});
   }catch(e){if(e.code===11000)throw new HttpError(409,'This email already has access here.');throw e;}
 }else if(data.action==='remove'||data.action==='reset'){
   const item={...identity,_id:data.id};
   const result=data.action==='remove'?await Staff.deleteOne(item):await Staff.updateOne(item,{$set:{passwordHash:await hashPassword(data.password)},$inc:{version:1}});
   if(!(result.deletedCount||result.matchedCount))throw new HttpError(404,'This assignment is no longer available.');
 }else if(data.action==='domain'){
   if(await Website.exists({domain:data.domain}))throw new HttpError(409,'This domain is already connected.');
   await Website.updateOne(filter,{$set:{pending:data.domain,challenge:'blocknest='+randomBytes(24).toString('hex')}});
 }else if(data.action==='disconnect'){
   await Website.updateOne(filter,{$unset:{pending:1,challenge:1,domain:1}});
 }else if(data.action==='verify'){
   if(!site.pending||!site.challenge)throw new HttpError(409,'Save a domain first.');
   const records=await resolver('_blocknest.'+site.pending).catch(()=>[]);
   if(!records.some(parts=>parts.join('')===site.challenge))throw new HttpError(422,'TXT record not found. Check the name and value, then retry after DNS updates.');
   try{
    const result=await Website.updateOne({...filter,pending:site.pending,challenge:site.challenge},
     {$set:{domain:site.pending},$unset:{pending:1,challenge:1}});
    if(!result.matchedCount)throw new HttpError(409,'Domain changed. Reload settings.');
   }catch(e){if(e.code===11000)throw new HttpError(409,'Another store has already connected this domain.');throw e;}
 }
 return companyInfo(await Website.findOne(filter).lean());
}
export function companyRoutes(builder=false){
 const r=Router();
 r.use((req,res,next)=>{
  if(req.staff)throw new HttpError(403,'Only the super admin can manage team access and domains.');
  next();
 });
 const path=builder?'/:site':'/';
 async function selected(req){
  if(!builder)return req.website;
  const site=await Website.findOne({_id:req.params.site,owner:req.user._id}).lean();
  if(!site)throw new HttpError(404,'Website unavailable.');
  return site;
 }
 if(builder)r.get('/',async(req,res)=>{
  const pages=await Page.find({owner:req.user._id}).select('folder filename').lean();
  const folders=new Map();
  for(const p of pages){
    const key=(p.folder||'').toLowerCase();
    if(!folders.has(key)||p.filename==='index.html')folders.set(key,p);
  }
  const existing=new Set(await Website.distinct('folder',{owner:req.user._id}));
  for(const [key,p] of folders)if(!existing.has(key))await resolveProject(req.user,String(p._id));
  const sites=await Website.find({owner:req.user._id}).select('folder label domain').sort({folder:1}).lean();
  res.json(sites.map(s=>({id:s._id,folder:folders.get(s.folder)?.folder||s.folder,home:folders.get(s.folder)?._id,name:s.label,admin:adminAddress(s),domain:s.domain})));
 });
 r.get(path,async(req,res)=>res.json(await companyInfo(await selected(req))));
 r.post(path,limitRequests(30,60000),json({limit:'4kb'}),validate(operation),async(req,res)=>
   res.json(await updateCompany(await selected(req),req.body)));
 return r;
}
// Staff can reuse product photos and files uploaded specifically in this store.
export async function staffMedia(req){
 if(!req.staff)return {};
 const products=await Product.find({...scope(req),owner:req.website.owner,archived:false}).select('images display.proof').lean();
 const ids=products.flatMap(p=>[...p.images,p.display?.proof?.before,p.display?.proof?.after]).filter(Boolean);
 return {$or:[{store:req.website._id},{_id:{$in:ids}}]};
}
