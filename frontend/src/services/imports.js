// Modified for GitHub Studio on 30 December 2026.
import DOMPurify from 'dompurify';
import {serverFile} from './sourceArchive';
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
export function customItem(row){
 const el=document.createElement('section');
 el.dataset.custom=row._id;el.dataset.props=JSON.stringify(row.props);
 el.className='container py-4';el.setAttribute('aria-label',row.name);
 el.textContent='Custom block · '+row.name+' · edit props in the Inspector';
 return {html:el.outerHTML,rules:[]};
}
export async function importFiles(ctx,files,entry,props,mode='auto',staticHtml=''){
 const {canvas,documents:{api}}=ctx;
 const base=canvas.dispatch('source');
 const doc=new DOMParser().parseFromString(base.html,'text/html');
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
 const style=css.length?await api('validate','POST',{kind:'css',source:[base.css,...css].join('\n')}):null;
 if(sources){
   const row=await api('admin/custom','POST',{entry:sandbox||'',files,props:sandbox?JSON.parse(props):{}});
   if(sandbox){
     const item=customItem(row);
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
