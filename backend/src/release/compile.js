// No source from the request is imported by Node. esbuild has a closed virtual FS.
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {posix,join,dirname} from 'node:path';
import {mkdir,writeFile,access} from 'node:fs/promises';
import {HttpError} from '../common/httpStatus.js';
import {createHash} from 'node:crypto';
const require=createRequire(import.meta.url);
const allowed=new Set(['react','react-dom/client','react/jsx-runtime','react-dom','lucide-react','framer-motion','clsx']);
export const digest=buffer=>createHash('sha256').update(buffer).digest('hex');
export function checkSecrets(path,bytes){
   if(Object.entries(process.env).some(([k,v])=>/(?:CLIENT_SECRET|TOKEN_KEY|WEBHOOK_SECRET|KEY_SECRET|API_KEY)$/.test(k)&&v.length>15&&bytes.includes(v))) throw new HttpError(422,'Server secret detected. Remove it before publishing.');
   if(/(-----BEGIN [\w ]*PRIVATE KEY|github_pat_[a-zA-Z0-9_]{30,}|gh[pousr]_[\w]{24,}|sk-(?:proj-)?[a-zA-Z0-9_-]{28,}|mongodb(?:\+srv)?:\/\/[^/\s]+:[^/\s]+@|AKIA[A-Z0-9]{16})/.test(bytes.toString('utf8')))
     throw new HttpError(422,'Possible secret detected in '+path+'. Remove it before publishing.');
}
export function unpack(data){
 const files=new Map();
 if(!Array.isArray(data)||!data.length||data.length>1800)throw new HttpError(422,'Invalid release file count.');
 let total=0;
 for(const {path,content} of data){
   if(typeof path!=='string'||path.length>400||!/^([\w-]+\/)*[\w.-]+$/.test(path)||path.includes('..')||
    /(^|\/)\.(?!gitignore$|env\.example$)|(^|\/)(node_modules|custom|secrets?)(\/|$)|\.(env|key|pem|p12|pfx|kdbx)$/i.test(path)||
    typeof content!=='string'||!/^[\w+/=]*$/.test(content)||files.has(path))throw new HttpError(422,'Unexpected release path or data.');
   const bytes=Buffer.from(content,'base64');
   total+=bytes.length;
   if(total>60000000||bytes.length>13000000)throw new HttpError(413,'Release too large.');
   checkSecrets(path,bytes);
   files.set(path,bytes);
 }
 if(!files.has('frontend/index.html')||!files.has('frontend/src/pages.json'))throw new HttpError(422,'Generate a React project first.');
 return files;
}
export function virtual(files){
 return {name:'project-only',setup(b){
  b.onResolve({filter:/.*/},a=>{
   if(a.namespace==='file')return;
   if(allowed.has(a.path))return {path:require.resolve(a.path)};
   if(!a.path.startsWith('./')&&!a.path.startsWith('../'))throw Error('Unavailable dependency '+a.path.slice(0,90));
   let path=posix.normalize(posix.join(posix.dirname(a.importer),a.path));
   if(!files.has(path.split('?')[0]))path=['.jsx','.js','.tsx','.ts','.json','/index.jsx','/index.js','/index.tsx','/index.ts'].map(ext=>path+ext).find(candidate=>files.has(candidate))||path;
   if(path.startsWith('../')||!files.has(path.split('?')[0]))throw Error('Unsupported import '+a.path.slice(0,90));
   return {path,namespace:'project'};
  });
  b.onLoad({filter:/.*/,namespace:'project'},({path})=>{
    const source=files.get(path.split('?')[0]);
    const loader=path.endsWith('?raw')?'text':path.endsWith('.module.css')?'local-css':
      path.endsWith('.css')?'css':path.endsWith('.ts')?'ts':path.endsWith('.json')?'json':path.endsWith('.tsx')?'tsx':'jsx';
    return {contents:source,loader};
  });
 }};
}
export async function bundle(files,contents){
 const result=await build({stdin:{contents,loader:'jsx',sourcefile:'entry.jsx'},write:false,logLevel:'silent',
  platform:'browser',bundle:true,jsx:'automatic',format:'iife',outdir:'out',minify:true,legalComments:'inline',
  define:{'process.env.NODE_ENV':'"production"'},plugins:[virtual(files)]});
 return result.outputFiles;
}
export async function compile(input,dir){
 const files=new Map([...input].filter(([k])=>k.startsWith('frontend/')).map(([k,v])=>[k.slice(9),v]));
 const output=await bundle(files,[
 "import {components} from './src/render.jsx';import pages from './src/pages.json';",
 "import App from './src/App/App.jsx';import {createRoot} from 'react-dom/client';",
 "const page=pages.find(p=>p.name===document.body.dataset.reactPage);",
 "createRoot(document.body).render(<App Page={components[page.name]} scripts={page.scripts}/>);"
 ].join('\n'));
 const put=async(path,bytes)=>{
   const dest=join(dir,path);await mkdir(dirname(dest),{recursive:true});
   await writeFile(dest,bytes,{flag:'wx'});
 };
 const css=output.find(o=>o.path.endsWith('.css'));
 await put('site.js',output.find(o=>o.path.endsWith('.js')).contents);
 if(css)await put('site.css',css.contents);
 for(const [name,data] of files){
  if(name.startsWith('public/'))await put(name.slice(7),data);
  if(/^[\w-]+\.html$/.test(name)){
    const body=data.toString().replace('<script type="module" src="/src/main.jsx"></script>',
      '<script defer src="/site.js"></script>'+(css?'<link rel="stylesheet" href="/site.css">':''));
    if(!body.includes('src="/site.js"')||!body.includes('data-react-page='))throw Error('Missing React entry');
    await put(name,body);
  }
 }
 await access(join(dir,'index.html'));
}
