import catalog from '../features/components/catalog/shop.json';
import {applyCode} from './tools';

const parse=html=>new DOMParser().parseFromString(html,'text/html');
const output=doc=>'<!DOCTYPE html>\n'+doc.documentElement.outerHTML;
const nodes=doc=>[doc.body,...doc.body.querySelectorAll('*')];
function style(node,data){
 if(data.background)node.style.setProperty('background-color',data.background,'important');
 if(data.color)node.style.setProperty('color',data.color,'important');
}
function block(doc,b){
 const create=(tag,cls,value='')=>{
   const el=doc.createElement(tag);el.className=cls;el.textContent=value;return el;
 };
 let root=create('section','py-5');
 const content=create('div','container');
 root.append(content);
 const entry=catalog.items.find(i=>i.html.includes('data-store="'+b.type+'"'));
 if(entry)root=parse(entry.html).body.firstElementChild;
 else if(b.type==='navigation'||b.type==='footer'){
   root=create(b.type==='footer'?'footer':'nav','border-bottom py-4');
   root.append(content);content.append(create('strong','fs-4',b.heading),create('span','ms-3',b.text));
 }else{
   if(b.type==='hero'){
    root=create('header','py-5 text-center');content.className+=' py-5';root.append(content);
   }
   if(b.type==='review')content.className+=' border rounded-4 p-5';
   if(b.heading)content.append(create(b.type==='hero'?'h1':'h2',b.type==='hero'?'display-3 fw-bold':'fw-bold',b.heading));
   if(b.text)content.append(create(b.type==='review'?'blockquote':'p','lead',b.text));
 }
 if(!entry&&(b.href||b.type==='button')){
   const a=create('a','btn btn-primary px-4 py-2',b.type==='button'?(b.heading||b.text||'Explore'):'Explore');
   if(b.type==='button')content.replaceChildren();
   a.setAttribute('href',b.href||'#');content.append(a);
 }
 style(root,b);
 return root;
}
export async function propose(ctx,base,mode,prompt,theme=()=>{}){
 const doc=parse(base.html);
 const elements=nodes(doc);
 const outline=mode==='site'?[]:elements.map((el,target)=>({target,label:[el.localName,el.id,
   el.getAttribute('aria-label'),el.className?.baseVal||el.getAttribute('class'),
   el.childElementCount?'':el.textContent].filter(Boolean).join(' ').trim().slice(0,120)}))
   .filter(e=>!e.label.startsWith('path ')).slice(0,180);
 const api=ctx.documents.api;
 const plan=await api('admin/projects/generate','POST',{mode,prompt,outline});
 async function validate(document){
   return (await api('validate','POST',{kind:'page',source:output(document)})).source;
 }
 if(mode==='edit'){
  for(const patch of plan.edits){
   const el=elements[patch.target];
   if(!el)throw Error('Invalid target. Please regenerate.');
   if(patch.text){
     if(el.childElementCount||el.dataset.store)throw Error('Target contains child components. Ask to edit a specific text element.');
     el.textContent=patch.text;
   }
   style(el,patch);
  }
  for(const b of plan.append)doc.body.append(block(doc,b));
  return [{name:'Current page',html:await validate(doc),filename:'index.html'}];
 }
 theme(plan.brand);
 const result=[];
 for(const page of plan.pages){
   const site=parse('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link id="landing-css" href="/landing/css/style.bundle.css" rel="stylesheet"></head><body></body></html>');
   site.title=page.title;
   const menu=site.createElement('nav');menu.className='container d-flex gap-4 py-3 flex-wrap';
   for(const item of plan.pages){
     const link=site.createElement('a');link.textContent=item.title;link.setAttribute('href',item.filename);menu.append(link);
   }
   if(plan.brand){
     menu.style.backgroundColor=plan.brand.surface;
     const label=site.createElement('strong');label.textContent=plan.brand.name;label.className='me-auto';label.style.color=plan.brand.ink;
     for(const link of menu.children)link.style.color=plan.brand.accent;
     menu.prepend(label);
   }
   site.body.append(menu);
   for(const b of page.blocks){
     const node=block(site,b);
     if(plan.brand&&node.dataset.store)node.dataset.accent=plan.brand.accent;
     site.body.append(node);
   }
   result.push({name:page.title,html:await validate(site),filename:page.filename});
 }
 return result;
}
export async function accept(ctx,base,mode,pages,folder,brand){
 if(mode==='edit')return applyCode(ctx.canvas,ctx.documents.api,base,'page',pages[0].html);
 const result=await ctx.documents.api('admin/projects/create','POST',{...(brand?{brand}:{}),pages:pages.map(p=>({...p,folder,template:'custom'}))});
 await ctx.documents.refresh();
 return result;
}
