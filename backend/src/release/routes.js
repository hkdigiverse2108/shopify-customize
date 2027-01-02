import {browserPreview} from './preview.js';
import {Router,json} from 'express';
import {z} from 'zod';
import {HttpError,hashPassword} from '../common/index.js';
import {limitRequests} from '../helper/security.js';
import {unpack} from './compile.js';
import {publish,rollback,status,lastFiles,sourceFiles} from './hosting.js';
import {connection,connect,disconnect} from './gitAccess.js';
import {repos,differences,git} from './github.js';
import {getTunnel,startTunnel,stopTunnel} from './tunnel.js';
import {StoreClient} from '../store/adminPortal.js';

export function releases(){
 const r=Router();
 r.use((req,res,next)=>{req.siteKey=req.website._id;next();});
 r.use(limitRequests(60,60000));
 r.get('/',async(req,res)=>res.json({...await status(req.siteKey),github:await connection(req.user),tunnel:getTunnel(req.siteKey)}));
 r.get('/sources',async(req,res)=>res.json(await sourceFiles(req.siteKey)));
 r.post('/tunnel',async(req,res)=>{
  const current=await status(req.siteKey);
  if(!current.active||!current.url)throw new HttpError(409,'Build the local site first.');
  res.json(await startTunnel(req.siteKey,current.url));
 });
 r.delete('/tunnel',(req,res)=>{stopTunnel(req.siteKey);res.sendStatus(204);});
 r.get('/clients',async(req,res)=>{
  const items=await StoreClient.find({website:req.siteKey,owner:req.user._id}).select('name email createdAt').sort({createdAt:-1}).lean();
  res.json({clients:items});
 });
 r.post('/clients',json({limit:'4kb'}),async(req,res)=>{
  const schema=z.strictObject({name:z.string().trim().min(1).max(80),email:z.string().trim().email().max(254),password:z.string().min(6).max(128)});
  const parsed=schema.safeParse(req.body);
  if(!parsed.success)throw new HttpError(422,'Enter a valid name, email, and password (min 6 characters).');
  const email=parsed.data.email.toLowerCase();
  const passwordHash=await hashPassword(parsed.data.password);
  const client=await StoreClient.findOneAndUpdate(
   {website:req.siteKey,email},
   {$set:{owner:req.user._id,name:parsed.data.name,passwordHash},$inc:{credentialVersion:1}},
   {upsert:true,returnDocument:'after'}
  ).select('name email createdAt').lean();
  res.status(201).json({client});
 });
 r.patch('/clients/:id',json({limit:'4kb'}),async(req,res)=>{
  if(!/^[a-f\d]{24}$/.test(req.params.id))throw new HttpError(400,'Invalid client ID.');
  const parsed=z.strictObject({password:z.string().min(6).max(128)}).safeParse(req.body);
  if(!parsed.success)throw new HttpError(422,'Password must be at least 6 characters.');
  const passwordHash=await hashPassword(parsed.data.password);
  const updated=await StoreClient.findOneAndUpdate(
   {_id:req.params.id,website:req.siteKey,owner:req.user._id},
   {$set:{passwordHash},$inc:{credentialVersion:1}},
   {returnDocument:'after'}
  ).select('name email').lean();
  if(!updated)throw new HttpError(404,'Client not found.');
  res.json({client:updated});
 });
 r.delete('/clients/:id',async(req,res)=>{
  if(!/^[a-f\d]{24}$/.test(req.params.id))throw new HttpError(400,'Invalid client ID.');
  await StoreClient.deleteOne({_id:req.params.id,website:req.siteKey,owner:req.user._id});
  res.sendStatus(204);
 });
 r.post('/connect',connect);
 r.post('/disconnect',disconnect);
 r.post('/repos',json({limit:'4kb'}),repos);
 r.post('/rollback',async(req,res)=>res.json(await rollback(req.app.locals.config,req.siteKey)));
 r.post('/build',limitRequests(20,60000),json({limit:'82mb',inflate:false}),async(req,res)=>{
  const opts=req.body;
  if(!opts||typeof opts.message!=='string'||!/^[^\p{Cc}<>]{1,160}$/u.test(opts.message))throw new HttpError(422,'Add a short release message.');
  const files=unpack(opts.files);
  if(files.get('backend/website.json')?.toString()!==JSON.stringify({websiteId:req.siteKey},null,2))throw new HttpError(409,'Website changed. Review your project again.');
  let sha;
  if(opts.repo){
    if(!files.has('backend/package.json')||!files.has('backend/src/store/run.js'))throw new HttpError(422,'The full-stack project is incomplete.');
    const result=await git(files,opts,opts.push===true,req.user);
    if(!opts.push)return res.json(result);
    sha=result;
    if(opts.branch!==(process.env.PRODUCTION_BRANCH||'main'))return res.json({sha,branchOnly:true});
  }else{
    const current=await status(req.siteKey);
    if(!opts.push){
     const previous=Object.fromEntries(Object.entries(await lastFiles(req.siteKey)).map(([k,v])=>[k.replaceAll('~','.'),v]));
     const {changed,deleted}=differences(files,previous);
     return res.json({baseSha:current.active||'',changed,deleted});
    }
    if((current.active||'')!==opts.baseSha)throw new HttpError(409,'The live release changed. Review the files again.');
  }
  try{
    res.json({...await publish(req.app.locals.config,files,{site:req.siteKey,sha,message:opts.message,branch:opts.repo?opts.branch:'local'}),sha});
  }catch(error){
    if(!sha)throw error;
    res.json({sha,localError:'GitHub push succeeded. Local build failed. The previous local version is still live.'});
  }
 });
 return r;
}
