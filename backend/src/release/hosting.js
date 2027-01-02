import {serveSEO} from '../store/seo.js';
import {Website} from '../store/sites.js';
import {adminAddress} from '../store/company.js';
import {Preview} from './preview.js';
import {model,Schema} from 'mongoose';
import {join} from 'node:path';
import express from 'express';
import {access,readFile,readdir} from 'node:fs/promises';
import {site} from '../store/site.js';
import {HttpError} from '../common/index.js';
import {origin,liveAddress,draftAddress} from '../store/sites.js';
import {compile,digest} from './compile.js';
const Release=model('Release',new Schema({site:String,message:String,log:String,state:String,sha:String,website:String,
  branch:String,hashes:{type:Schema.Types.Mixed,select:false}},{timestamps:true}));
const Live=model('Live',new Schema({_id:String,release:String,previous:String,website:String}));
const liveKey=id=>id==='store'?'current':id;
const filter=id=>({site:id==='store'?null:id});
const path=(config,id)=>join(config.uploadDir,'releases',String(id));
export function startLive(config){
 if(origin()===config.publicUrl)throw Error('Use an isolated storefront origin');
 const app=site(config,origin());
 app.locals.storeLink=async req=>{
   const id=req.website._id;
   if(req.isDraft||await Live.exists({_id:liveKey(id)}))return '/';
   return await Preview.exists({_id:id})?draftAddress(id)+'/':'';
 };
 app.locals.resolveSite=async req=> req.isDraft?req.website.label:(await Live.findById(liveKey(req.website._id)).select('website').lean())?.website;
 app.use(async(req,res,next)=>{
  if(req.isDraft){
    const draft=await Preview.findById(req.website._id).lean();
    if(!draft)return res.status(404).send('Open Browser preview in BlockNest to build this site.');
    res.set('X-Robots-Tag','noindex, nofollow').set('X-BlockNest-Preview',draft.build);
    return express.static(join(config.uploadDir,'previews',draft.build),{dotfiles:'deny'})(req,res,next);
  }
  const row=await Live.findById(liveKey(req.website._id)).lean();
  if(!row?.release)return res.status(404).send('No live release yet. Use Push in the BlockNest editor.');
  res.set('X-BlockNest-Release',row.release);
  if(await serveSEO(req,res,path(config,row.release)))return;
  express.static(path(config,row.release),{dotfiles:'deny'})(req,res,next);
 });
 return app.listen(Number(process.env.LIVE_PORT||8081),process.env.BN_LOOPBACK==='1'?'127.0.0.1':'0.0.0.0');
}
export async function status(site='store'){
 const [live,rows]=await Promise.all([Live.findById(liveKey(site)).lean(),Release.find(filter(site)).sort({createdAt:-1}).limit(12).lean()]);
 const website=await Website.findById(site).lean();
 const domain=website?.domain;
 return {url:domain?'https://'+domain:liveAddress(site),adminUrl:domain?adminAddress(website):liveAddress(site)+'/admin',websiteId:site,active:live?.release,previous:live?.previous,rows:rows.map(r=>({...r,state:String(r._id)===live?.release?'Live':r.state}))};
}
export async function lastFiles(site='store'){
 const live=await Live.findById(liveKey(site));
 return (live&&await Release.findById(live.release).select('+hashes').lean())?.hashes||{};
}
let locked=false;
async function promote(config,id,site){
 await access(join(path(config,id),'index.html'));await access(join(path(config,id),'site.js'));
 const current=await Live.findById(liveKey(site));
 const release=await Release.findById(id).select('website').lean();
 await Live.updateOne({_id:liveKey(site)},{$set:{release:id,website:release?.website||'BlockNest Shop',previous:current?.release||''}},{upsert:true});
}
export async function publish(config,files,{message,sha,branch,site='store'}){
 if(locked)throw new HttpError(409,'A build is in progress.');
 locked=true;
 let release;
 try{
  const hashes=Object.fromEntries([...files].map(([k,v])=>[k.replaceAll('.','~'),digest(v)]));
  const website=files.get('frontend/index.html')?.toString('utf8').match(/<title\b[^>]*>([^<]+)<\/title>/i)?.[1]?.trim().slice(0,160);
  release=await Release.create({...filter(site),message,website,branch,sha,hashes,state:'Building',log:'Bundling the browser app.'});
  await compile(files,path(config,release.id));
  release.state='Ready';release.log='Compiled '+files.size+' source files. Checked the entry page and JS bundle.';
  await release.save();
  await promote(config,release.id,site);
 }catch(error){
  if(release){
    release.state='Failed';release.log=(error.errors?.[0]?.text||error.message||'Build error').slice(0,200);
    await release.save();
  }
  throw new HttpError(422,'Build failed. The previous release is unchanged. '+(release?.log||''));
 }finally{locked=false;}
 return status(site);
}
export async function rollback(config,site='store'){
 if(locked)throw new HttpError(409,'A build is in progress.');
 const live=await Live.findById(liveKey(site));
 if(!live?.previous)throw new HttpError(409,'No previous release.');
 await promote(config,live.previous,site);return status(site);
}
export async function sourceFiles(websiteId,brand){
 const base=new URL('../../',import.meta.url),files={};
 async function visit(path){
  for(const entry of await readdir(new URL(path,base),{withFileTypes:true})){
    const key=path+entry.name;
    if(key==='src/release'||key==='src/owner.js'||key==='src/Routes/index.js'||key==='src/Routes/library.js'||key==='src/index.js')continue;
    if(entry.isDirectory())await visit(key+'/');
    else if(entry.isFile()&&/\.(js|json|jsx|css)$/.test(key))files[key]=await readFile(new URL(key,base),'utf8');
  }
 }
 await visit('src/');
 await visit('admin/');
 if(brand)files['brand.json']=JSON.stringify(brand,null,2);
 files['website.json']=JSON.stringify({websiteId},null,2);
 const pkg=JSON.parse(await readFile(new URL('package.json',base)));
 pkg.name='blocknest-storefront';pkg.scripts={start:'node --env-file-if-exists=.env src/store/run.js',migrate:'node --env-file-if-exists=.env src/design/migrate.js check'};
 files['package.json']=JSON.stringify(pkg,null,2);
 files['package-lock.json']=await readFile(new URL('package-lock.json',base),'utf8');
 files['.env.example']='PORT=8090\nPUBLIC_URL=http://127.0.0.1:8090\nMONGODB_URI=mongodb://127.0.0.1:27931/blocknest?replicaSet=bn\nUPLOAD_DIR=./uploads\nSECURE_COOKIES=false\nSTORE_NAME=\nRUN_STORE_JOBS=0\nRESEND_API_KEY=\nMAIL_FROM=\nRAZORPAY_LIVE=0\nRAZORPAY_KEY_ID=\nRAZORPAY_KEY_SECRET=\nRAZORPAY_WEBHOOK_SECRET=\nSHIP_SECRET_KEY=\nSHIP_SANDBOX_BASE=\nSHIP_LIVE_BASE=\nSHIP_CONTRACT_JSON=\n';
 return files;
}
