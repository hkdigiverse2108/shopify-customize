// Shared by BlockNest local releases and the generated Express website.
import {Staff,companyRoutes,staffMedia} from './company.js';
import {brandCss} from './brand.js';
import {Router,json} from 'express';
import {Schema,model} from 'mongoose';
import {createHash,randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {User,Media} from '../database/index.js';
import {HttpError,matchesPassword} from '../common/index.js';
import {limitRequests} from '../helper/security.js';
import {validate,login,mediaFields,validateId} from '../validation/index.js';
import * as media from '../controllers/media/index.js';
import {productsRouter} from '../Routes/products.js';
import {creator} from './sites.js';
import {ownerStore} from './routes.js';

const AdminSession=model('WebsiteAdminSession',new Schema({
 _id:String,owner:Schema.Types.ObjectId,website:String,staff:Schema.Types.ObjectId,staffVersion:Number,version:Number,expires:{type:Date,expires:0}
}));
const hash=value=>createHash('sha256').update(value).digest('hex');
const cookie=req=>'bn_admin_'+req.website._id;
const cookieOpts=req=>({httpOnly:true,secure:req.app.locals.config.secure,sameSite:'strict',path:'/'});
function current(req){
 const token=req.cookies[cookie(req)];
 if(!/^[a-f0-9]{64}$/.test(token||''))return;
 return {_id:hash(token),website:req.website._id,owner:req.website.owner};
}
async function authenticate(req,res){
 const user=await User.findOne({_id:req.website.owner,scope:null}).select('+passwordHash');
 const member=user?.email===req.body.email?null:await Staff.findOne({site:req.website._id,owner:req.website.owner,email:req.body.email}).select('+passwordHash');
 const secret=user?.email===req.body.email?user.passwordHash:member?.passwordHash;
 if(!await matchesPassword(req.body.password,secret)||!creator(user))
   throw new HttpError(401,'Check your email, password and assigned website.');
 const existing=current(req);
 if(existing)await AdminSession.deleteOne(existing);
 const token=randomBytes(32).toString('hex');
 const maxAge=Math.min(8*3600000,req.app.locals.config.sessionMs);
 await AdminSession.create({staff:member?._id,staffVersion:member?.version,_id:hash(token),website:req.website._id,owner:user._id,expires:new Date(Date.now()+maxAge),version:user.credentialVersion||0});
 res.cookie(cookie(req),token,{...cookieOpts(req),maxAge}).sendStatus(204);
}
async function protect(req,res,next){
 const filter=current(req);
 const session=filter&&await AdminSession.findOne({...filter,expires:{$gt:new Date()}}).lean();
 const user=session&&await User.findById(session.owner).select('email role name credentialVersion').lean();
 if(session?.staff)req.staff=await Staff.findOne({_id:session.staff,owner:session.owner,site:req.website._id,version:session.staffVersion}).lean();
 if((session?.staff&&!req.staff)||!creator(user)||(user.credentialVersion||0)!==session.version){
   if(req.baseUrl==='/admin'&&req.path==='/')return res.redirect(302,req.query.local==='1'?'/admin/login?local=1':'/admin/login');
   throw new HttpError(401,'Sign in to this website to continue.');
 }
 req.user=user;next();
}
// Only the packaged, trusted admin entry points are built here. No uploaded code.
const assets=new Map();
async function script(name){
 if(!assets.has(name)){
   const task=build({entryPoints:[fileURLToPath(new URL('../../admin/'+name+'.jsx',import.meta.url))],
     write:false,bundle:true,jsx:'automatic',platform:'browser',format:'iife',outdir:'admin',
     minify:true,legalComments:'inline',define:{'process.env.NODE_ENV':'"production"'}})
     .then(result=>Object.fromEntries(result.outputFiles.map(f=>[f.path.split('.').pop(),f.contents])))
     .catch(e=>{assets.delete(name);throw e;});
   assets.set(name,task);
 }
 return assets.get(name);
}
const html=name=>(req,res)=>res.type('html').send('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Store administration</title><link rel="stylesheet" href="/admin/'+name+'.css"><link rel="stylesheet" href="/admin/brand.css"></head><body><div id="root"></div><script defer src="/admin/'+name+'.js"></script></body></html>');
export function mountAdmin(app,router){
 const panel=Router();
 panel.use((req,res,next)=>{
   res.set('Content-Security-Policy',"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'self'; img-src 'self' data:; script-src 'self'; style-src 'self'");
   next();
 });
 function mount(name){
  for(const ext of ['css','js'])panel.get('/'+name+'.'+ext,async(req,res)=>{
   res.type(ext).send(Buffer.from((await script(name))[ext]));
  });
 }
 panel.get('/',(req,res,next)=>{
   const host=req.website.domain;
   if(host&&req.query.local!=='1'&&req.get('host')?.toLowerCase()!==host)
     return res.redirect(302,'https://'+host+'/admin');
   next();
 });
 panel.get('/brand.css',(req,res)=>res.type('css').send(brandCss(req.website.brand)));
 panel.get('/brand.json',(req,res)=>res.json({name:req.website.label}));
 panel.get('/login',html('login'));
 mount('login');
 panel.use(protect);
 panel.get('/',html('dashboard'));
 mount('dashboard');
 panel.use((req,res)=>res.sendStatus(404));
 app.use('/admin',panel);
 router.post('/owner-login',limitRequests(15,900000),json({limit:'4kb'}),validate(login),authenticate);
 router.use('/admin',protect);
 router.use('/admin/company',companyRoutes());
 router.get('/admin/me',async(req,res)=>res.json({id:String(req.staff?._id||req.user._id),name:req.staff?.name||req.user.name,email:req.staff?.email||req.user.email,
   role:req.staff?'subadmin':'superadmin',
   storeLink:req.app.locals.storeLink?await req.app.locals.storeLink(req):'/',
   website:req.website.brand?.name||(await req.app.locals.resolveSite?.(req))||req.app.locals.site||req.website.label}));
 router.post('/admin/logout',async(req,res)=>{
   await AdminSession.deleteOne(current(req));
   res.clearCookie(cookie(req),cookieOpts(req)).sendStatus(204);
 });
 ownerStore(router);
 router.use('/admin/products',productsRouter());
 router.get('/admin/media',async(req,res)=>{
   res.json({items:await Media.find({owner:req.user._id,...await staffMedia(req)}).select('name folder mime').sort({createdAt:-1}).lean()});
 });
 router.post('/admin/media',limitRequests(30,60000),media.receive,validate(mediaFields),media.createMedia);
 router.get('/admin/media/:id/content',(req,res,next)=>validateId(req,res,next,req.params.id),async(req,res)=>{
   const asset=await Media.findOne({_id:req.params.id,owner:req.user._id,...await staffMedia(req)}).select('+storageKey').lean();
   if(!asset)throw new HttpError(404,'Image unavailable.');
   return media.sendImage(req,res,asset);
 });
}
