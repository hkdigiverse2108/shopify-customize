import {browserPreview} from './preview.js';
import {Router,json} from 'express';
import {HttpError} from '../common/index.js';
import {limitRequests} from '../helper/security.js';
import {unpack} from './compile.js';
import {publish,rollback,status,lastFiles,sourceFiles} from './hosting.js';
import {connection,connect,disconnect} from './gitAccess.js';
import {repos,differences,git} from './github.js';

export function releases(){
 const r=Router();
 r.use((req,res,next)=>{req.siteKey=req.website._id;next();});
 r.use(limitRequests(60,60000));
 r.get('/',async(req,res)=>res.json({...await status(req.siteKey),github:await connection(req.user)}));
 r.get('/sources',async(req,res)=>res.json(await sourceFiles(req.siteKey,req.website.brand)));
 r.post('/preview',limitRequests(18,60000),json({limit:'82mb',inflate:false}),browserPreview);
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
