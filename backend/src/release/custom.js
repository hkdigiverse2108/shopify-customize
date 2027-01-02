// Modified for GitHub Studio. Only the isolated browser frame executes client uploads.
import {Schema,model} from 'mongoose';
import {Router,json} from 'express';
import {z} from 'zod';
import {validate} from '../validation/index.js';
import {bundle,checkSecrets} from './compile.js';
import {limitRequests} from '../helper/security.js';
import {HttpError} from '../common/index.js';
const Custom=model('Custom',new Schema({
 owner:Schema.Types.ObjectId,name:String,code:String,props:Schema.Types.Mixed,entry:String,
 files:[{_id:false,path:String,source:String}],sourceOnly:Boolean
},{timestamps:true,minimize:false}));
const file=z.string().max(190).regex(/^(?:[\w-]+\/)*[\w-][\w.-]*\.(?:jsx?|tsx?|mjs|cjs|json|css|html?)$/i)
 .refine(p=>!p.includes('..')&&!/(^|\/)(?:node_modules|dist|build|secrets?|credentials|\.env|\.git)(?:\/|\.|$)/i.test(p));
const fields=z.strictObject({entry:z.union([file,z.literal('')]),files:z.array(z.strictObject({path:file,source:z.string().max(524288)})).min(1).max(180),
 props:z.record(z.string().regex(/^[A-Za-z][\w]{0,40}$/).refine(k=>!/^on|^(?:constructor|prototype|dangerouslySetInnerHTML|ref|key)$/i.test(k)),z.union([z.string().max(500),z.boolean(),z.number().finite()]))});
const backend=path=>/(?:^|\/)(?:backend|server|api|models|controllers|routes|middleware)(?:\/|\.)/i.test(path);
async function compileClient(files,entry){
 const clientFiles=new Map(files.filter(f=>!backend(f.path)).map(f=>[f.path,f.source]));
 if(!clientFiles.has(entry)||!/\.(jsx?|mjs|tsx?)$/i.test(entry))throw new HttpError(422,'Select a client entry file.');
 const react=/\.[jt]sx$/i.test(entry)||/\bexport\s+default\b/.test(clientFiles.get(entry));
 const source=react?"import {createRoot} from 'react-dom/client';import Block from './"+entry+"';createRoot(document.getElementById('root')).render(<Block {...window.blockProps}/>);":"import './"+entry+"';";
 let result;
 try{result=await bundle(clientFiles,source);}
 catch(e){throw new HttpError(422,'Cannot preview this entry. '+(e.errors?.[0]?.text||'Check imports.')+' Choose another entry or keep it as source only.');}
 const js=result.find(f=>f.path.endsWith('.js')),css=result.find(f=>f.path.endsWith('.css'));
 if(!js||js.contents.byteLength+(css?.contents.byteLength||0)>2000000)throw new HttpError(413,'Custom block is too large.');
 return (css?'const blockStyle=document.createElement("style");blockStyle.textContent='+JSON.stringify(css.text)+';document.head.append(blockStyle);\n':'')+js.text;
}
export function customRouter(){
 const r=Router();
 r.use(limitRequests(120,60000),json({limit:'6mb',inflate:false}));
 r.get('/',async(req,res)=>res.json({items:await Custom.find({owner:req.user._id,sourceOnly:{$ne:true}}).select('name props').sort({createdAt:-1}).lean()}));
 r.get('/:id',async(req,res)=>{
  const row=/^[a-f0-9]{24}$/.test(req.params.id)&&await Custom.findOne({owner:req.user._id,_id:req.params.id}).lean();
  if(!row)throw new HttpError(404,'Unknown custom component.');
  res.json({code:row.code,props:row.props,files:row.files||[],entry:row.entry||''});
 });
 r.post('/',limitRequests(60,60000),validate(fields),async(req,res)=>{
  const {entry,files,props}=req.body;
  const names=new Set(files.map(f=>f.path.toLowerCase()));
  if(Object.keys(props).length>150||names.size!==files.length)throw new HttpError(422,'Remove duplicate files or extra props.');
  let size=0;
  for(const f of files){
   const bytes=Buffer.from(f.source);
   size+=bytes.length;
   if(bytes.includes(0)||bytes.length>524288||size>4194304)throw new HttpError(422,'Use text files of at most 512 KiB and 4 MiB in total.');
   checkSecrets(f.path,bytes);
  }
  const code=entry?await compileClient(files,entry):'';
  const row=await Custom.create({owner:req.user._id,name:entry||files[0].path,props,files,entry,code,sourceOnly:!entry});
  res.status(201).json({_id:row.id,name:row.name,props});
 });
 return r;
}
