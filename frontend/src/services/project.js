// Modified for BlockNest GitHub Studio on 30 December 2026.
import JSZip from 'jszip';
import {websiteZip,download} from './export';
import {projectRows} from '../engine/export/routes';
import {encodeTree} from '../engine/tree';
const guide=[
 '# Your BlockNest website','',
 'This folder contains the React site and Express storefront API. Use Node 24 and MongoDB with a replica set.',
 'Run npm run setup, then npm run build. Copy backend/.env.example to backend/.env.',
 'In that private file set MONGODB_URI and UPLOAD_DIR to the same database and uploads used by BlockNest.',
 'Run npm start and open http://127.0.0.1:8090. Use the hostname specified by PUBLIC_URL.',
 'Use RUN_STORE_JOBS=1 only when no other worker is running. Open /admin on this website. Sign in with the BlockNest account that created it.',
 'The local default database from start.bat is mongodb://127.0.0.1:27931/blocknest?replicaSet=bn.',
 'While working locally keep the builder running so its database stays available. For deployment use your own reachable database.',
 'The server reads backend/website.json for the website ID. Keep it and use the same MongoDB and uploads as the creator account.',
 'The site-specific React dashboard source lives in backend/admin. It is served after owner sign-in by Express.',
 'The generated frontend includes page components, CSS Modules, media assets, SEO and runtime store bindings.',
 'Catalog and order data are read at runtime. This repository contains no database dump.',
 'Use blocknest-studio.json to reimport editable designs in the original workspace. Uploaded media and custom IDs refer to its library.',
 'Original uploaded source files, when present, are under imports/. These are references only. No uploaded Node source is run.',
 'The browser executes bundled custom UI only inside isolated frames. Only the generated backend is started.',
 'Keep hand-written extensions outside the entire blocknest/ folder. Preserve frontend/public/licenses.'
].join('\n');

function designOf(snapshot){
 if(snapshot.design)return snapshot.design;
 const doc=new DOMParser().parseFromString(snapshot.html,'text/html');
 return {version:1,root:encodeTree(doc.documentElement,(_,i)=>'n'+i),rules:snapshot.rules||[],css:snapshot.css||'',preset:snapshot.preset||''};
}
// Reuse unchanged builder sources only in the live file browser. A push always fetches a fresh copy.
const viewedServers=new WeakMap();
export async function project(ctx,signal,all=true,options={},view=false){
 const {canvas,page,documents}=ctx;
 const source=canvas.serialize(),saved=new Map(),uploads=new Map();
 const snap={design:canvas.dispatch('designSnapshot')};
 const proxy={...documents,api:async(path,...args)=>{
   if(uploads.has(path))return uploads.get(path);
   const value=await documents.api(path,...args);
   if(path.startsWith('pages/'))saved.set(path.slice(6),value);
   if(path.startsWith('admin/custom/'))uploads.set(path,value);
   return value;
 }};
 const archive=await websiteZip({source,current:page,documents:proxy,all,signal,progress:()=>{},react:true,inspect:true,options});
 const zip=new JSZip();
 const pages=projectRows(page,documents.pages,all,true).rows.map(({row,file},i)=>{
   const design=designOf(i?saved.get(String(row._id)):snap);
   return {name:row.title||row.name||file.split('.')[0],filename:file,design};
 });
 const refs=new Set();
 function visit(node){
  if(typeof node==='string')return;
  for(const key of ['data-custom','data-source-id'])if(node.props?.[key])refs.add(node.props[key]);
  node.children.forEach(visit);
 }
 for(const page of pages)visit(page.design.root);
 for(const id of refs){
  if(!/^[a-f0-9]{24}$/.test(id))throw Error('Invalid source reference.');
  const data=await proxy.api('admin/custom/'+id,'GET',undefined,signal);
  for(const file of data.files||[])if(!/(?:^|\/)store-catalog\.json$/i.test(file.path))zip.file('imports/'+id+'/'+file.path,file.source);
 }

 for(const [key,file] of Object.entries(archive.files))if(!file.dir)zip.file('frontend/'+key,await file.async('uint8array'));
 const cache=viewedServers.get(documents.api);
 const backend=(view&&cache?.id===page.id&&cache?.files)||await documents.api('admin/releases/sources','GET',undefined,signal);
 const brand=backend['brand.json']?JSON.parse(backend['brand.json']):undefined;
 pages.sort((a,b)=>a.filename==='index.html'?-1:b.filename==='index.html'?1:a.filename.localeCompare(b.filename));
 zip.file('blocknest-studio.json',JSON.stringify({format:'blocknest/studio-1',brand,pages}));
 if(view)viewedServers.set(documents.api,{id:page.id,files:backend});
 for(const [key,file] of Object.entries(backend))zip.file('backend/'+key,file);
 zip.file('README.md',guide);
 zip.file('package.json',JSON.stringify({name:'blocknest-generated-site',private:true,version:'1.0.0',
   scripts:{setup:'npm --prefix frontend install && npm --prefix backend ci --omit=dev',build:'npm --prefix frontend run build',start:'npm --prefix backend start'}},null,2));
 zip.file('.gitignore','node_modules/\n**/.env\n**/.env.*\n!**/.env.example\n**/uploads/\n**/dist/\n**/.render/\n');
 zip.file('migrations/README.md','Back up your data first. From backend run npm run migrate to check for legacy pages. Use the apply mode only to convert original editor pages. Store collections and indexes initialize through Mongoose.');
 zip.file('.env.example',backend['.env.example']);
 return zip;
}
export async function downloadFull(zip){
 download(await zip.generateAsync({type:'blob',compression:'DEFLATE',platform:'DOS'}),'BlockNest-Full-Stack.zip');
}
export async function releaseFiles(zip){
 const result=[];
 for(const [path,file] of Object.entries(zip.files))if(!file.dir)result.push({path,content:await file.async('base64')});
 return result;
}
export const releases=(documents,path='',body)=>documents.api('admin/releases'+path,body?'POST':'GET',body);
