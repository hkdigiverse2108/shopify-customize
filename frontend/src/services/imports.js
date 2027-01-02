// Modified for GitHub Studio on 30 December 2026.
import DOMPurify from 'dompurify';
import {serverFile} from './sourceArchive';
import {accept} from './generate';
export function declared(source){
 const props={};
 const spec=source.match(/@blocknest-props\s+(\{[^\n]*\})/);
 if(spec)return JSON.parse(spec[1]);
 const list=source.match(/(?:function\s*\w*|=|default)\s*\(\s*\{([^{}]*)\}/)?.[1]||'';
 for(const raw of list.split(',')){
   const [name,initial]=raw.trim().split(/\s*=\s*/);
   if(!/^[a-zA-Z]\w*$/.test(name))continue;
   props[name]=initial==null?'':/^(true|false|-?\d+(\.\d+)?)$/.test(initial)?JSON.parse(initial):initial.replace(/^['"]|['"]$/g,'');
 }
 for(const [,name] of source.matchAll(/\bprops\.([a-zA-Z]\w*)/g))props[name]??='';
 for(const [,name,type] of source.matchAll(/\b([a-zA-Z]\w*)\??\s*:\s*(string|number|boolean)\b/g))props[name]??=type==='number'?0:type==='boolean'?false:'';
 return props;
}
export function customItem(row,fullPage=false){
 const el=document.createElement('section');
 el.dataset.custom=row._id;el.dataset.props=JSON.stringify(row.props);
 if(fullPage){el.dataset.height='600';el.style.minHeight='600px';el.style.width='100%';el.style.margin='0';el.style.padding='0';}
 else el.className='container py-4';
 el.setAttribute('aria-label',row.name);
 el.textContent='Custom block · '+row.name+' · edit props in the Inspector';
 return {html:el.outerHTML,rules:[]};
}
export async function importFiles(ctx,files,entry,props,mode='auto',staticHtml='',replace=false,editableDragDrop=false){
 const {canvas,documents:{api}}=ctx;
 const base=canvas.dispatch('source');
 const doc=new DOMParser().parseFromString(base.html,'text/html');
 if(replace)doc.body.replaceChildren();
 const css=[],htmls=[];
 const sandbox=mode==='sandbox'&&entry;
 const sources=mode==='source'||Boolean(staticHtml)||Boolean(sandbox)||files.some(f=>serverFile(f.path));
 if(mode!=='source'){
   if(mode==='static'&&staticHtml)htmls.push(staticHtml);
   for(const f of files){
    if(serverFile(f.path))continue;
    if(/\.css$/i.test(f.path)&&!sandbox)css.push(f.source);
    if(/\.html?$/i.test(f.path)&&(!entry||!/(^|\/)index\.html?$/i.test(f.path)))htmls.push(f.source);
   }
 }
 const old=doc.body.lastElementChild;
 for(const source of htmls){
   for(const m of source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi))css.push(m[1]);
   const fragment=DOMPurify.sanitize(source,{RETURN_DOM_FRAGMENT:true,FORBID_TAGS:['style','script','link','object','base','iframe','template','embed'],
    FORBID_ATTR:['data-custom','data-source-id','data-props']});
   doc.body.append(fragment);
 }
 const clean=await api('validate','POST',{kind:'page',source:'<!DOCTYPE html>\n'+doc.documentElement.outerHTML});
 const safeCss=css.length?sanitizeCssForEditor([replace?'':base.css,...css].filter(Boolean).join('\n')):'';
 const style=safeCss?await api('validate','POST',{kind:'css',source:safeCss}):null;
 if(sources){
   const row=await api('admin/custom','POST',{entry:sandbox||'',files,props:sandbox?JSON.parse(props):{}});
   if(sandbox&&editableDragDrop){
     const data=await api('admin/custom/'+row._id);
     const converted=await customToEditablePage(api,data.code,row.props,base.html);
     const result=canvas.dispatch('applySource',{...base,mode:'page',source:converted.html,css:converted.css});
     if(result!==true)throw Error(result);
     return;
   }
   if(sandbox){
     const item=customItem(row,replace);
     clean.source=clean.source.replace('</body>',()=>item.html+'</body>');
     window.dispatchEvent(new Event('custom-library'));
   }else{
     const target=old?old.nextElementSibling:doc.body.firstElementChild;
     if(target)target.setAttribute('data-source-id',row._id);
     else{
       const marker=doc.createElement('span');
       marker.hidden=true;marker.setAttribute('data-source-id',row._id);doc.body.append(marker);
     }
     clean.source=(await api('validate','POST',{kind:'page',source:'<!DOCTYPE html>\n'+doc.documentElement.outerHTML})).source;
   }
 }
 const result=canvas.dispatch('applySource',{...base,mode:'page',source:clean.source,css:style?.source});
 if(result!==true)throw Error(result);
}

function splitCssBlocks(css){
 const blocks=[];
 let i=0,n=css.length,start=0,depth=0,quote='';
 while(i<n){
  const ch=css[i];
  if(quote){
   if(ch==='\\'&&i+1<n){i+=2;continue;}
   if(ch===quote)quote='';
   i++;continue;
  }
  if(ch==='"'||ch==="'"){quote=ch;i++;continue;}
  if(ch==='/'&&css[i+1]==='*'){
   const end=css.indexOf('*/',i+2);
   i=end===-1?n:end+2;continue;
  }
  if(ch==='{' ){depth++;}
  else if(ch==='}'){
   depth--;
   if(depth===0){blocks.push(css.slice(start,i+1).trim());start=i+1;}
  }else if(ch===';'&&depth===0){
   start=i+1;
  }
  i++;
 }
 return blocks;
}

function cleanDeclBody(body,counter){
 const out=[];
 for(const part of body.split(';')){
  if(counter.count>=1900)break;
  const idx=part.indexOf(':');
  if(idx===-1)continue;
  const prop=part.slice(0,idx).trim();
  const val=part.slice(idx+1).trim();
  if(!prop||!val||val.length>1024||!/^-{0,2}[a-z][a-z0-9-]*$/i.test(prop))continue;
  if(/(?:url|image-set|image|src|expression|element|paint|attr)\s*\(|behavior|binding|[{}@<>\\;]/i.test(prop+':'+val))continue;
  counter.count++;
  out.push(prop+':'+val);
 }
 return out.join(';');
}

function cleanRuleBlock(block,counter){
 const brace=block.indexOf('{');
 if(brace===-1)return '';
 const sel=block.slice(0,brace).trim().replace(/\s+/g,' ');
 const body=block.slice(brace+1,-1);
 if(!sel||sel.length>500||!/^[-\w\s,.#\[\]="'*:()>+~^$|]+$/.test(sel))return '';
 const decls=cleanDeclBody(body,counter);
 return decls?sel+'{'+decls+'}':'';
}

export function sanitizeCssForEditor(raw=''){
 const stripped=String(raw||'').replace(/\/\*[\s\S]*?\*\//g,'').replace(/[<\\\x00-\x08\x0b\x0c\x0e-\x1f]/g,'');
 const counter={count:0};
 const out=[];
 for(const block of splitCssBlocks(stripped)){
  if(counter.count>=1900)break;
  if(block.startsWith('@')){
   const kf=block.match(/^(@(?:-webkit-)?keyframes)\s+([a-zA-Z_-][\w-]{0,79})\s*\{([\s\S]*)\}$/i);
   if(kf){
    const frames=[];
    for(const sub of splitCssBlocks(kf[3])){
     const brace=sub.indexOf('{');
     if(brace===-1)continue;
     const sel=sub.slice(0,brace).trim().replace(/\s+/g,' ');
     if(!/^(?:from|to|\d{1,3}(?:\.\d+)?%)(?:\s*,\s*(?:from|to|\d{1,3}(?:\.\d+)?%))*$/i.test(sel))continue;
     const decls=cleanDeclBody(sub.slice(brace+1,-1),counter);
     if(decls)frames.push(sel+'{'+decls+'}');
    }
    if(frames.length)out.push(kf[1]+' '+kf[2]+'{'+frames.join('\n')+'}');
    continue;
   }
   const m=block.match(/^@media\s+([^{]+)\{([\s\S]*)\}$/i);
   if(!m)continue;
   const params=m[1].trim().replace(/\s+/g,' ');
   if(!/^[\w ():\-.,/]+$/.test(params))continue;
   const inner=[];
   for(const sub of splitCssBlocks(m[2])){
    if(!sub.startsWith('@')){const r=cleanRuleBlock(sub,counter);if(r)inner.push(r);}
   }
   if(inner.length)out.push('@media '+params+'{'+inner.join('\n')+'}');
  }else{
   const r=cleanRuleBlock(block,counter);
   if(r)out.push(r);
  }
 }
 return out.join('\n');
}

export async function extractCustomHtml(code,props={}){
 return new Promise((resolve,reject)=>{
  const frame=document.createElement('iframe');
  frame.sandbox='allow-scripts';frame.src='/isolate.html';frame.referrerPolicy='no-referrer';
  Object.assign(frame.style,{position:'fixed',left:'0',top:'0',width:'1280px',height:'900px',border:0,opacity:'0',pointerEvents:'none',zIndex:'-1'});
  let poller,tries=0;
  const timer=setTimeout(()=>{cleanup();reject(Error('Timed out extracting component HTML.'));},4500);
  function onMsg(e){
   if(e.source===frame.contentWindow&&e.data?.type==='bn-extracted'){
    cleanup();
    if(e.data.error&&!e.data.html)reject(Error(e.data.error));
    else resolve(e.data);
   }
  }
  function cleanup(){clearTimeout(timer);clearInterval(poller);window.removeEventListener('message',onMsg);frame.remove();}
  window.addEventListener('message',onMsg);
  frame.addEventListener('load',()=>{
   frame.contentWindow.postMessage({type:'bn-custom',code,props},'*');
   setTimeout(()=>{
    if(!frame.isConnected)return;
    frame.contentWindow.postMessage({type:'bn-extract'},'*');
    poller=setInterval(()=>{
     if(!frame.isConnected)return;
     tries++;
     frame.contentWindow.postMessage({type:'bn-extract',force:tries>=4},'*');
    },300);
   },350);
  },{once:true});
  document.body.append(frame);
 });
}

export async function customToEditablePage(api,code,props={},baseHtml='<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" id="landing-css" href="/landing/css/style.bundle.css"></head><body></body></html>'){
 const extracted=await extractCustomHtml(code,props);
 if(!extracted.html?.trim())throw Error('Component produced empty HTML.');
 const doc=new DOMParser().parseFromString(baseHtml,'text/html');
 doc.body.replaceChildren();
 const fragment=DOMPurify.sanitize(extracted.html,{RETURN_DOM_FRAGMENT:true,FORBID_TAGS:['style','script','link','object','base','iframe','template','embed'],FORBID_ATTR:['data-custom','data-source-id','data-props']});
 for(const el of fragment.querySelectorAll('[fill],[stroke],[color]')){
  for(const attr of ['fill','stroke','color']){
   const val=el.getAttribute(attr);
   if(val&&/url\s*\(|\\/i.test(val))el.removeAttribute(attr);
  }
 }
 doc.body.append(fragment);
 const clean=await api('validate','POST',{kind:'page',source:'<!DOCTYPE html>\n'+doc.documentElement.outerHTML});
 const safeCss=sanitizeCssForEditor(extracted.css);
 let validatedCss='';
 if(safeCss){
  try{validatedCss=(await api('validate','POST',{kind:'css',source:safeCss})).source;}
  catch{validatedCss='';}
 }
 return {html:clean.source,css:validatedCss};
}

export async function importMultiPage(ctx,files,detected,props,folder,editableDragDrop=false){
 const {documents:{api}}=ctx;
 const {literalJsx}=await import('./staticJsx');
 const sharedCss=files.filter(f=>!serverFile(f.path)&&/\.css$/i.test(f.path)).map(f=>f.source);
 const parsedProps=(()=>{try{return JSON.parse(props||'{}');}catch{return {};}})();
 const built=await Promise.all(detected.pages.slice(0,10).map(async page=>{
   const doc=new DOMParser().parseFromString('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" id="landing-css" href="/landing/css/style.bundle.css"></head><body></body></html>','text/html');
   doc.title=page.name;
   const fileObj=files.find(f=>f.path===page.path);
   if(!fileObj)return null;
   if(detected.kind==='html'){
    const css=[...sharedCss];
    for(const m of fileObj.source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi))css.push(m[1]);
    const cleanCss=css.length?sanitizeCssForEditor(css.join('\n')):'';
    if(cleanCss){
      const styleRes=await api('validate','POST',{kind:'css',source:cleanCss});
      const st=doc.createElement('style');st.textContent=styleRes.source;doc.head.append(st);
    }
    const fragment=DOMPurify.sanitize(fileObj.source,{RETURN_DOM_FRAGMENT:true,FORBID_TAGS:['style','script','link','object','base','iframe','template','embed'],
     FORBID_ATTR:['data-custom','data-source-id','data-props']});
    doc.body.append(fragment);
   }else{
    let staticMarkup='';
    try{staticMarkup=literalJsx(fileObj.source);}catch{}
    if(staticMarkup){
      const cleanCss=sharedCss.length?sanitizeCssForEditor(sharedCss.join('\n')):'';
      if(cleanCss){
       const styleRes=await api('validate','POST',{kind:'css',source:cleanCss});
       const st=doc.createElement('style');st.textContent=styleRes.source;doc.head.append(st);
      }
      const fragment=DOMPurify.sanitize(staticMarkup,{RETURN_DOM_FRAGMENT:true,FORBID_TAGS:['style','script','link','object','base','iframe','template','embed'],
       FORBID_ATTR:['data-custom','data-source-id','data-props']});
      doc.body.append(fragment);
    }else{
      const pageProps=declared(fileObj.source);
      const effectiveProps=Object.keys(pageProps).length?pageProps:parsedProps;
      const row=await api('admin/custom','POST',{entry:page.path,files,props:effectiveProps});
      if(editableDragDrop){
       try{
        const data=await api('admin/custom/'+row._id);
        const converted=await customToEditablePage(api,data.code,effectiveProps);
        return {name:page.name,filename:page.filename,html:converted.html,css:converted.css};
       }catch{}
      }
      const item=customItem(row,true);
      const fragment=new DOMParser().parseFromString(item.html,'text/html').body.firstElementChild;
      if(fragment)doc.body.append(fragment);
    }
   }
   const clean=await api('validate','POST',{kind:'page',source:'<!DOCTYPE html>\n'+doc.documentElement.outerHTML});
   return {name:page.name,filename:page.filename,html:clean.source};
 }));
 const pages=built.filter(Boolean);
 if(!pages.length)throw Error('No pages could be imported from this project.');
 window.dispatchEvent(new Event('custom-library'));
 return accept(ctx,null,'site',pages,folder.trim()||'Imported website');
}
