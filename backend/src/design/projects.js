import {importSchema,provision,undoWebsite} from './siteImport.js';
import {Router,json} from 'express';
import mongoose,{Schema,model} from 'mongoose';
import {z} from 'zod';
import {generate,promptInput} from './assistant.js';
import {Page,Folder} from '../database/index.js';
import {HttpError} from '../common/index.js';
import {pageFields} from './pages.js';
import {limitRequests,pathKey} from '../helper/index.js';
import {createPage,validate} from '../validation/index.js';
const Group=model('PageGroup',new Schema({owner:Schema.Types.ObjectId,site:String,ids:[Schema.Types.ObjectId],expires:{type:Date,expires:0}}));
async function atomicPages(work){
 const hello=await mongoose.connection.db.command({hello:1});
 if(!hello.setName&&hello.msg!=='isdbgrid')throw new HttpError(409,'Creating and undoing a site requires a MongoDB replica set. Use a replica set for your existing database or the managed local database.');
 return mongoose.connection.transaction(work);
}
export function projectRoutes(){
 const r=Router();
 r.get('/',(req,res)=>res.json({enabled:process.env.AI_PROVIDER==='ollama'||!!req.app.locals.config.aiKey,provider:process.env.AI_PROVIDER==='ollama'?'Ollama':'OpenAI'}));
 r.post('/generate',limitRequests(5,60000),json({limit:'96kb'}),validate(promptInput),async(req,res)=>{
  res.json(await generate(req.app.locals.config,req.body));
 });
 r.post('/validate',limitRequests(12,60000),json({limit:'4mb'}),validate(z.strictObject({pages:z.array(createPage).min(1).max(30)})),async(req,res)=>{
   const {materialize}=await import('./pages.js');
   res.json(req.body.pages.map(p=>{
     const data=materialize(pageFields(p));
     return {name:p.name,filename:p.filename,html:data.html,css:data.css,preset:data.preset,rules:data.rules};
   }));
 });
 r.post('/create',limitRequests(10,60000),json({limit:'4mb'}),validate(importSchema),async(req,res)=>{
  const owner=req.user._id;
  const docs=req.body.pages.map(p=>({owner,name:p.name,folder:p.folder,filename:p.filename,template:p.template,
    pathKey:pathKey(p.folder,p.filename),...pageFields(p)}));
  let response;
  await atomicPages(async session=>{
    const site=req.body.brand||req.body.catalog?await provision(owner,req.body,session):undefined;
    const saved=await Page.insertMany(docs,{session,ordered:true});
    const group=await new Group({owner,site,ids:saved.map(p=>p._id),expires:new Date(Date.now()+86400000)}).save({session});
    response={id:group.id,first:saved[0].id};
  });
  res.status(201).json(response);
 });
 r.post('/undo',json({limit:'1kb'}),validate(z.strictObject({id:z.string().regex(/^[0-9a-f]{24}$/)})),async(req,res)=>{
   const owner=req.user._id;
   await atomicPages(async session=>{
     const group=await Group.findOneAndDelete({_id:req.body.id,owner},{session});
     if(!group)throw new HttpError(409,'Undo is no longer available.');
     await undoWebsite(owner,group,session);
     const result=await Page.deleteMany({owner,_id:{$in:group.ids},revision:1},{session});
     if(result.deletedCount!==group.ids.length)throw new HttpError(409,'A page changed. Undo was cancelled to protect your edits.');
   });
   res.sendStatus(204);
 });
 r.delete('/folder',json({limit:'2kb'}),async(req,res)=>{
   const folder=String(req.body?.folder||'').trim();
   if(!folder||folder.length>120)throw new HttpError(422,'Invalid folder name.');
   const esc=folder.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
   const rx=new RegExp('^'+esc+'(?:/|$)','i');
   const owner=req.user._id;
   await Promise.all([
     Page.deleteMany({owner,folder:rx}),
     Folder.deleteMany({owner,area:'pages',folder:rx})
   ]);
   res.sendStatus(204);
 });
 return r;
}
