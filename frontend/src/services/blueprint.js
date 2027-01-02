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
  'Build this website with the BlockNest visual component library: '+(brief.trim()||'[Describe any website: business, portfolio, SaaS, agency, restaurant, landing page, or e-commerce store — include audience, colors and pages here]'),
  'Return one valid JSON object only. No Markdown or code fences. Use exactly this example structure:',
  '{"format":"blocknest/v1","pages":[{"title":"Home","filename":"index.html","blocks":[{"id":"Sections/hero/hero-1","heading":"Welcome to our studio","text":"Crafted experiences for modern teams.","button":"Get Started","href":"about.html","background":"#EEF4FE","color":"#16233D"}]},{"title":"About","filename":"about.html","blocks":[{"id":"Sections/features/features-1","heading":"Why choose us","text":"Fast, reliable and tailored to your goals.","accent":"#3254CC"}]}]}',
  'Use only the exact case-sensitive IDs listed below. Choose the relevant components for any industry or website type described in the brief. Keep pages coordinated, responsive and easy to scan. Use the exact colors, theme, and style requested in the brief (never copy the example hex colors above unless requested).',
  'Start with index.html. Use 3 to 10 pages, unique lowercase filenames with hyphens, short titles without slashes, and 1 to 36 blocks per page in display order. BlockNest links pages in a shared navigation bar.',
  'Each block needs id. Optional string fields are heading, text, button, href, image, alt, background, color and accent. Omit unused fields, never use null. Use #RRGGBB colors matching the user brief, existing local .html page names or #anchors for href, and only supplied https image URLs. Do not output raw code, CSS, scripts, tracking IDs, prices or credentials.',
  'If (and only if) the brief asks for an e-commerce store, include Components/store/product-list, Components/store/product-detail, Components/store/cart and Components/store/checkout on their own pages. Otherwise, build the requested pages (e.g. Home, Services, Portfolio, Pricing, FAQ, About, Contact) using the matching Sections/* and Components/* IDs. Omit login and admin pages. Use accent for action buttons. Text, heading and button target matching elements in a template. Use separate components if the template lacks those fields.',
  'Library IDs ('+catalogSize+')',...library.keys()
 ].join('\n');
}

export function codeUploadPrompt(brief=''){
 return [
  'You are building or adapting a website codebase to be uploaded as a ZIP into BlockNest (Upload Code -> React / MERN).',
  brief.trim()?'Project brief / changes requested: '+brief.trim():'Goal: Build any requested website (or adapt existing AI-generated code with minimal changes) so it imports 100% cleanly into BlockNest with full editability, exact colors, and zero broken features.',
  '',
  'STRICT BLOCKNEST COMPATIBILITY RULES (follow every rule):',
  '1. Multi-Page Company Structure & Editability (CRITICAL):',
  '   - OPTION A — Full Visual Drag & Drop + Multi-Page Links (RECOMMENDED for marketing/business/landing/multi-page sites):',
  '     Output clean semantic HTML + CSS files (e.g., index.html, about.html, shop.html, contact.html, styles.css) with distinct <nav>, <header>, <section>, and <footer> blocks, standard <a href="about.html"> links between pages, and NO <script> tags. BlockNest automatically creates a new company folder with all pages.',
  '   - OPTION B — Multi-Page Interactive React App (when live state/filters/search/tabs/calculators are needed):',
  '     ALWAYS create separate page components under frontend/src/pages/ (e.g., Home.jsx, Shop.jsx, Details.jsx, About.jsx, Contact.jsx — 4 to 8 pages) AND import them into frontend/src/App.jsx. Each page in frontend/src/pages/ MUST work standalone with default state/props (do NOT crash if a parent prop is omitted, and use <a href="shop.html"> / <a href="index.html"> for page links) so BlockNest automatically creates a separate editable page for each file inside a new company folder!',
  '     CRITICAL FOR REACT EDITABILITY: At the top of App.jsx and each page in frontend/src/pages/, declare rich // @blocknest-props {...} JSON with all editable brand/hero/CTA/color/price/contact fields and render those values from props!',
  '2. Folder, File & Size Limits:',
  '   - Allowed extensions ONLY: .html, .htm, .css, .js, .jsx, .ts, .tsx, .mjs, .cjs, .json.',
  '   - Use simple filenames (letters, digits, hyphens, underscores only; no spaces or "..").',
  '   - EXCLUDE node_modules/, dist/, build/, .git/, .env, package-lock.json, and binary image files (use https:// image URLs or inline <svg>).',
  '   - Keep total source under 4 MiB, max 180 files, max 512 KiB per file, ZIP under 32 MiB.',
  '3. Supported Packages & Imports:',
  '   - Supported npm packages in React components: "react", "react-dom", "lucide-react", "framer-motion", "clsx", relative local modules (./ or ../), and local .css files.',
  '   - DO NOT import other external npm libraries (e.g. gsap, aos, lottie-react, react-router-dom, axios, lenis, three, or tailwindcss).',
  '   - Replace react-router-dom with simple React state navigation (useState) or standard .html anchor links.',
  '   - Network requests (fetch/axios) are disabled in the sandbox, so use props or local JS data.',
  '4. Animations (Framer Motion + CSS @keyframes supported!):',
  '   - You may use framer-motion OR pure CSS animations (@keyframes, transition, transform, opacity, :hover, and html { scroll-behavior: smooth; }).',
  '   - Note: for Direct Drag & Drop editing mode, CSS @keyframes and CSS transitions are preserved 100%, so always include CSS @keyframes / transitions for smooth hover & entrance effects and never leave elements stuck at opacity: 0.',
  '5. Colors, Theme & Adapting Existing AI Code (CRITICAL):',
  '   - Preserve 100% of the user/client\'s exact colors, theme (red, dark, light, custom), typography, spacing, and layout. Never replace their colors with default/generic palette colors.',
  '   - Define all colors, backgrounds, text colors, and button colors explicitly in your own CSS classes / CSS variables so default framework styles never override them on import.',
  '   - When adapting existing AI code, only swap unsupported npm imports (icons -> inline SVG, framer-motion/GSAP -> pure CSS, router -> state/links) and move <style> tags into .css files.',
  '6. Output:',
  '   - Provide the complete, ready-to-zip project files cleanly with exact file paths so the user can zip and upload directly into BlockNest -> Upload Code -> React / MERN.'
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
