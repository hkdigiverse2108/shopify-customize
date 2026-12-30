import JSZip from 'jszip';
const verify=(ok,message)=>{if(!ok)throw Error(message);};
const max=4*1024*1024;
const ext=/\.(?:html?|css|[jt]sx?|cjs|mjs|json)$/i;
const skip=/(?:^|\/)(?:__MACOSX|node_modules|build|dist|coverage|\.git|\.env[^/]*|\.next|vendor|secrets?|credentials|package-lock.json|npm-shrinkwrap.json|\.github)(?:\/|\.|$)/i;
const valid=path=>path.length<=190&&/^(?:[\w-]+\/)*[\w-][\w.-]*$/.test(path)&&ext.test(path)&&!path.includes('..');
export const serverFile=path=>/(?:^|\/)(?:backend|server|api|models|controllers|routes|middleware)(?:\/|\.)/i.test(path);
export const clientModule=path=>!serverFile(path)&&/\.(?:[jt]sx?|mjs)$/i.test(path);
export function defaultEntry(files){
 const choices=files.filter(f=>clientModule(f.path));
 return choices.find(f=>/(^|\/)App\.[jt]sx?$/i.test(f.path))||choices.find(f=>/\.[jt]sx$/i.test(f.path))||choices[0];
}
function extract(file,limit){
 return new Promise((resolve,reject)=>{
  const stream=file.internalStream('uint8array'),chunks=[];
  let length=0;
  stream.on('data',chunk=>{
    length+=chunk.length;
    if(length>limit){stream.pause();reject(Error('This file exceeds the import limit.'));return;}
    chunks.push(chunk);
  }).on('end',()=>resolve(new Blob(chunks))).on('error',reject).resume();
 });
}
export async function readUpload(files){
 const result=[],skipped=[],images=[];
 let imageBudget=20*1024*1024;
 let budget=max;
 async function add(path,file){
  if(path==='blocknest-studio.json'&&files.length===1&&file.size<=3600000){result.push({path,source:await file.text()});return;}
  if(skip.test(path)||!ext.test(path)){skipped.push(path);return;}
  verify(valid(path),'Rename this file with simple letters, digits or hyphens: '+path);
  verify(file.size<=524288&&result.length<180,'Use up to 180 source files of 512 KiB each.');
  verify(!result.some(f=>f.path.toLowerCase()===path.toLowerCase()),'Remove duplicate files.');
  budget-=file.size;verify(budget>=0,'Source exceeds 4 MiB.');
  const source=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
  verify(!source.includes('\0'),'Only text files are supported.');
  result.push({path,source});
 }
 verify(files.length<=180&&files.reduce((sum,f)=>sum+f.size,0)<=32*1024*1024,'Use a ZIP under 32 MiB or at most 180 files.');
 for(const f of files){
  if(!/\.zip$/i.test(f.name)){await add(f.name,f);continue;}
  const bytes=new Uint8Array(await f.arrayBuffer());
  verify(bytes[0]===80&&bytes[1]===75,'Invalid ZIP.');
  const zip=await JSZip.loadAsync(bytes,{createFolders:false});
  const entries=Object.values(zip.files);
  verify(entries.length<=3000,'Too many ZIP entries. Exclude node_modules and build folders.');
  for(const e of entries){
   const path=e.unsafeOriginalName||e.name;
   verify(path===e.name&&!path.startsWith('/')&&!/[\\:]|\.\./.test(path)&&((e.unixPermissions||0)&0xf000)!==0xa000,'Unsafe archive path or link.');
  }
  const studio=entries.find(e=>/(^|\/)blocknest-studio\.json$/i.test(e.name));
  if(studio){
    verify(!studio.name.includes('..')&&studio.unsafeOriginalName===studio.name&&!studio.name.startsWith('/')&&!/[\\:]/.test(studio.name),'Unsafe project path.');
    const data=await extract(studio,3600000);
    return {files:[{path:'blocknest-studio.json',source:await data.text()}],skipped:[]};
  }
  const sourceEntries=entries.filter(e=>!e.dir&&!skip.test(e.name));
  const base=sourceEntries[0]?.name.split('/')[0]+'/';
  const prefix=sourceEntries.every(e=>e.name.startsWith(base))&&!/^(?:backend|frontend|src|server|admin|pages|app|views|api)\/$/i.test(base)?base:'';
  for(const entry of entries){
   if(entry.dir)continue;
   const path=prefix&&entry.name.startsWith(prefix)?entry.name.slice(prefix.length):entry.name;

   if(!skip.test(path)&&/\.(png|jpe?g|webp|gif)$/i.test(path)){
    verify(images.length<24&&path.length<=220,'Select up to 24 images in a site archive.');
    const limit=Math.min(imageBudget,5*1024*1024);
    verify(entry._data.uncompressedSize<=limit,'Images must be under 5 MiB each and 20 MiB combined.');
    const data=await extract(entry,limit);imageBudget-=data.size;
    const mime='image/'+path.split('.').pop().toLowerCase().replace(/^jpg$/,'jpeg');
    images.push({path,file:new File([data],path.split('/').pop(),{type:mime})});
    continue;
   }
   if(skip.test(path)||!ext.test(path)){skipped.push(path);continue;}
   const size=Math.min(budget,524288);
   verify(entry._data.uncompressedSize<=size,'Import limit exceeded by '+path);
   await add(path,await extract(entry,size));
  }
 }
 verify(result.length,'No importable source files. Use a ZIP with client or server source, HTML or a BlockNest JSON design.');
 return {files:result,skipped,images};
}
