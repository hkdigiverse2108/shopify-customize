// BlockNest generated storefront. Bind each host to its server-side website record.
import express,{Router} from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import {requestPolicy} from '../helper/security.js';
import {errorHandler} from '../common/index.js';
import {commerce,hooks} from './routes.js';
import {storefrontRouter} from '../Routes/products.js';
import {authRouter} from '../Routes/auth.js';
import {mountAdmin} from './adminPortal.js';
import {Website,lookup,localId,liveAddress,draftAddress} from './sites.js';

export function site(config,origin,fixedId){
 const app=express(),router=Router();
 app.locals.storefrontOnly=true;
 app.locals.config=config;app.locals.origin=origin;
 app.use(helmet({contentSecurityPolicy:false,strictTransportSecurity:false,crossOriginOpenerPolicy:false}));
 app.get('/isolate.js',(req,res,next)=>{res.set('Cross-Origin-Resource-Policy','cross-origin');next();});
 app.use(cookieParser());
 app.use(async(req,res,next)=>{
   const host=(req.get('host')||'').toLowerCase();
   const fixedHost=fixedId&&host===new URL(origin).host;
   const native=fixedId?(fixedHost?fixedId:null):localId(req);
   // A TLS reverse proxy must preserve Host. Never trust a forwarded tenant ID.
   const mapped=!native&&config.secure&&host?await Website.findOne({domain:host}).lean():null;
   const id=native||mapped?._id;
   if(!id||(fixedId&&fixedId!==id))return res.status(421).send('Open the site from BlockNest.');
   res.set('Cache-Control','no-store');
   req.website=mapped||await lookup(id);
   if(!req.website)return res.status(404).send('Website unavailable. Check your shared BlockNest database and website ID.');
   req.storeOrigin=mapped?'https://'+host:fixedId?origin:req.isDraft?draftAddress(id):liveAddress(id);
   next();
 });
 hooks(router);
 router.use(requestPolicy);
 mountAdmin(app,router);
 router.use('/auth',(req,res,next)=>{
   if(!['/login','/register','/logout','/refresh'].includes(req.path))return res.sendStatus(404);
   next();
 },authRouter());
 commerce(router);
 router.use('/store',storefrontRouter());
 router.use((req,res)=>res.sendStatus(404));
 app.use('/api',router);
 app.use(errorHandler);
 app.get('/health',(_,res)=>res.json({ok:true}));
 return app;
}
