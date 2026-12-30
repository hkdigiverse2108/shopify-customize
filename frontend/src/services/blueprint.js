import {z} from 'zod';
import {catalog} from '../features/components/catalog';
import {makeNode} from '../engine/fragments';

const library=new Map();
for(const type of ['Components','Sections','Blocks']){
 for(const rows of Object.values(catalog[type])){
  for(const [id,label] of rows)library.set(type+'/'+id,{type,id,label});
 }
}
export const catalogSize=library.size;
const color=z.string().regex(/^#[a-fA-F0-9]{6}$/);
const text=z.string().trim().min(1).max(800);
const item=z.strictObject({
 id:z.string().refine(id=>library.has(id),'Choose an exact library ID from the copied prompt.'),
 heading:text.optional(),text:text.optional(),button:text.optional(),
 href:z.string().regex(/^(?:#[\w-]*|[a-z0-9_-]+\.html(?:#[\w-]+)?)$/).optional(),
 background:color.optional(),color:color.optional(),accent:color.optional(),
 image:z.string().url().regex(/^https:\/\//).max(500).optional(),alt:text.optional()
});
const schema=z.strictObject({format:z.literal('blocknest/v1'),pages:z.array(z.strictObject({
 title:text.max(80).regex(/^[^<>/\\]+$/),filename:z.string().regex(/^[a-z0-9][a-z0-9_-]{0,64}\.html$/),
 blocks:z.array(item).min(1).max(36)
})).min(1).max(10)});
export function designPrompt(brief){
 return [
  'Build this website with the BlockNest visual component library: '+(brief.trim()||'[Describe my website, audience, colors and pages here]'),
  'Return one valid JSON object only. No Markdown or code fences. Use exactly this example structure:',
  '{"format":"blocknest/v1","pages":[{"title":"Home","filename":"index.html","blocks":[{"id":"Sections/hero/hero-1","heading":"Meet the collection","text":"Everyday essentials.","button":"Shop","href":"shop.html","background":"#EEF4FE","color":"#16233D"}]},{"title":"Shop","filename":"shop.html","blocks":[{"id":"Components/store/product-list","accent":"#3254CC"}]},{"title":"Product","filename":"product.html","blocks":[{"id":"Components/store/product-detail","accent":"#3254CC"}]},{"title":"Cart","filename":"cart.html","blocks":[{"id":"Components/store/cart","accent":"#3254CC"}]},{"title":"Checkout","filename":"checkout.html","blocks":[{"id":"Components/store/checkout","accent":"#3254CC"}]}]}',
  'Use only the exact case-sensitive IDs listed below. Choose the relevant components for the brief. Keep pages coordinated, responsive and easy to scan. Use a consistent palette, meaningful copy and a clear primary action.',
  'Start with index.html. Use 5 to 10 pages, unique lowercase filenames with hyphens, short titles without slashes, and 1 to 36 blocks per page in display order. BlockNest links pages in a shared navigation bar.',
  'Each block needs id. Optional string fields are heading, text, button, href, image, alt, background, color and accent. Omit unused fields, never use null. Use #RRGGBB colors, existing local .html page names or #anchors for href, and only supplied https image URLs. Do not output raw code, CSS, scripts, tracking IDs, prices or credentials.',
  'This is an e-commerce website. Include Components/store/product-list, Components/store/product-detail, Components/store/cart and Components/store/checkout on their own pages, in addition to a homepage. Add a hero, benefits and footer. Use only authentic reviews provided by me. Build each section using the listed library IDs where appropriate. Omit login and admin pages. The server supplies /admin for the creator automatically. The catalog supplies prices and checkout totals. Use accent for action buttons. Text, heading and button target matching elements in a template. Use separate components if the template lacks those fields.',
  'Library IDs ('+catalogSize+')',...library.keys()
 ].join('\n');
}
function put(node,selector,value){
 const target=node.matches(selector)?node:node.querySelector(selector);
 if(!target||!value)return;
 const walker=target.ownerDocument.createTreeWalker(target,NodeFilter.SHOW_TEXT);
 let first;
 while(walker.nextNode()){
  const text=walker.currentNode;
  if(!text.nodeValue.trim())continue;
  if(!first){first=text;text.nodeValue=value;}
  else text.nodeValue='';
 }
 if(!first)target.append(value);
}
function render(doc,b){
 const node=makeNode(doc,library.get(b.id));
 if(!node)throw Error('Unable to insert '+b.id);
 if(b.background)node.style.setProperty('background-color',b.background,'important');
 if(b.color)node.style.setProperty('color',b.color,'important');
 if(node.dataset.store){if(b.accent)node.dataset.accent=b.accent;return node;}
 const heading='h1,h2,h3,h4,h5,h6';
 put(node,heading,b.heading||(node.matches(heading)?b.text:''));
 put(node,'p,blockquote,figcaption',b.text);
 put(node,'a.btn,button,[role=button]',b.button);
 if(node.matches('a,button'))put(node,'a,button',b.button||b.text);
 const action=node.matches('a,button')?node:node.querySelector('a.btn,button,a');
 if(action&&b.href){
   if(action.localName==='a')action.setAttribute('href',b.href);
   else{
    const link=doc.createElement('a');link.className=action.className;link.textContent=action.textContent;link.href=b.href;
    if(action===node)return link;
    action.replaceWith(link);
   }
 }
 const image=node.matches('img')?node:node.querySelector('img');
 if(image&&b.image){image.src=b.image;image.alt=b.alt||'';}
 return node;
}
export async function parseBlueprint(raw,api){
 if(raw.length>3600000)throw Error('The pasted design is too large.');
 const input=JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));
 if(input?.format==='blocknest/studio-1'){
  if(!Array.isArray(input.pages)||!input.pages.length||input.pages.length>10)throw Error('Restore up to 10 saved pages at once.');
  return api('admin/projects/validate','POST',{pages:input.pages.map(({name,filename,design})=>({name,filename,design,folder:'',template:'custom'}))});
 }
 const parsed=schema.safeParse(input);
 if(!parsed.success){
  const issue=parsed.error.issues[0];
  throw Error(issue.path.join('.')+' — '+issue.message);
 }
 const pages=parsed.data.pages,paths=new Set(pages.map(p=>p.filename));
 if(pages[0].filename!=='index.html'||paths.size!==pages.length)throw Error('Start with index.html and use unique filenames.');
 const result=[];
 for(const p of pages){
  const doc=new DOMParser().parseFromString('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" id="landing-css" href="/landing/css/style.bundle.css"></head><body></body></html>','text/html');
  doc.title=p.title;
  if(pages.length>1){
   const nav=doc.createElement('nav');nav.className='container d-flex gap-4 py-3 flex-wrap';
   for(const page of pages){const a=doc.createElement('a');a.href=page.filename;a.textContent=page.title;nav.append(a);}
   doc.body.append(nav);
  }
  for(const b of p.blocks){
   if(b.href&&!b.href.startsWith('#')&&!paths.has(b.href.split('#')[0]))throw Error('Missing linked page '+b.href);
   doc.body.append(render(doc,b));
  }
  const clean=await api('validate','POST',{kind:'page',source:'<!doctype html>'+doc.documentElement.outerHTML});
  result.push({name:p.title,filename:p.filename,html:clean.source});
 }
 return result;
}
