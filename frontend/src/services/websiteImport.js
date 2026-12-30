// Branded Stores edition. Discover storefront pages without executing an archive.
import DOMPurify from 'dompurify';
import {literalJsx} from './staticJsx';
import {declared,customItem} from './imports';
import {serverFile,clientModule,defaultEntry} from './sourceArchive';
import {parseBlueprint,brandSpec} from './blueprint';
import {validFolder} from '../utils/folders';

export const cleanFolder=value=>value.replace(/\.(zip|html?|json|jsx?|tsx?)$/i,'').replace(/[^\p{L}\p{N}_ -]+/gu,' ').trim().replace(/\s+/g,' ').replace(/^[ -]+/,'').slice(0,48).trim()||'New website';
const slug=x=>x.replace(/([a-z])([A-Z])/g,'$1-$2').toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,64);
const privatePath=/(^|\/)(?:admin|auth|dashboard|owner|login|sign-in|register)(?:[/.]|$)/i;
const leaf=p=>p.split('/').pop();
export function designFile(files){
 for(const file of files.filter(f=>/\.json$/i.test(f.path)&&!serverFile(f.path))){
   try{if(['blocknest/v1','blocknest/studio-1'].includes(JSON.parse(file.source).format))return file;}catch{}
 }
}
export const readBrand=raw=>{
 const value=JSON.parse(raw.trim().replace(/^\x60{3}(?:json)?\s*/i,'').replace(/\s*\x60{3}$/,''));
 return value.brand?brandSpec.parse(value.brand):null;
};
function fileSlug(path){
 const name=leaf(path).replace(/\.[^.]+$/,'');
 const parent=path.split('/').at(-2);
 if(/^(page|index)$/i.test(name)&&parent&&!/^(pages|app|src|public|client|frontend)$/i.test(parent)&&/\/(pages|app)\//i.test('/'+path))return slug(parent);
 return slug(name.replace(/Page$/,'')||name);
}
const bodyOf=raw=>DOMPurify.sanitize(raw,{RETURN_DOM_FRAGMENT:true,FORBID_TAGS:['style','script','link','object','base','iframe','template','embed','meta','title','form'],
 FORBID_ATTR:['data-custom','data-source-id','data-props','srcset','action','formaction','srcdoc']});
function pageDoc(title){
 const doc=document.implementation.createHTMLDocument(title);
 const link=doc.createElement('link');link.rel='stylesheet';link.id='landing-css';link.href='/landing/css/style.bundle.css';
 const meta=doc.createElement('meta');meta.name='viewport';meta.content='width=device-width,initial-scale=1';doc.head.append(meta,link);return doc;
}
function imageOf(images,src,path){
 const relative=new URL(src,'https://zip.invalid/'+path).pathname.slice(1);
 const exact=images.find(i=>i.path===relative);
 if(exact)return exact;
 const matches=images.filter(i=>i.path.endsWith('/'+src.replace(/^\.?\//,''))||leaf(i.path)===leaf(src));
 return matches.length===1?matches[0]:null;
}
function titleCase(label){return label.replace(/-/g,' ').replace(/\b\w/g,c=>c.toUpperCase());}
const roleNames={shop:'list',store:'list',products:'list',catalog:'list','product-list':'list',product:'detail','product-detail':'detail','product-details':'detail',cart:'cart',bag:'cart',checkout:'checkout'};
const routes={list:'shop',detail:'product',cart:'cart',checkout:'checkout'};
const labels={list:'Shop',detail:'Product',cart:'Cart',checkout:'Checkout'};
export async function discoverWebsite(input,filename,api){
 const {files,images=[],skipped=[]}=input;
 const design=designFile(files);
 const brandFile=files.find(f=>leaf(f.path)==='store-brand.json');
 const brand=design?readBrand(design.source):brandFile?brandSpec.parse(JSON.parse(brandFile.source)):null;
 const rawCatalog=files.find(f=>leaf(f.path)==='store-catalog.json');
 const catalog=rawCatalog?JSON.parse(rawCatalog.source):null;
 if(catalog&&(!Array.isArray(catalog.products)||!catalog.products.length||catalog.products.length>24||typeof catalog.cod!=='boolean'||!Number.isInteger(catalog.fee)))throw Error('Check store-catalog.json. Use products, cod and a fee in paise.');
 const name=cleanFolder(filename||brand?.name);
 const out={name,brand,catalog,files:files.filter(f=>f!==rawCatalog),images,skipped,warnings:[],pages:[],design:Boolean(design)};
 if(skipped.length)out.warnings.push('Excluded '+skipped.length+' dependencies or unsupported files.');
 if(files.some(f=>privatePath.test(f.path)))out.warnings.push('Private screens are excluded from the storefront. Use Store admin for the secure dashboard.');
 if(design){
   out.pages=await parseBlueprint(design.source,api);
   if(out.pages.some(p=>privatePath.test(p.filename)))throw Error('Leave admin and login pages out of the storefront. The server supplies /admin.');
   return out;
 }
 const publicFiles=files.filter(f=>!serverFile(f.path)&&!privatePath.test(f.path));
 const react=publicFiles.filter(f=>clientModule(f.path)&&/export\s+default/.test(f.source)&&!/(^|\/)(components|layouts?|utils|hooks|services|assets|__tests__|tests)(\/|$)/i.test(f.path));
 const pages=react.filter(f=>/(^|\/)(pages|views|screens)\//i.test(f.path)||/\/app\/(?:.*\/)?page\.[jt]sx?$/.test('/'+f.path)||/^(home|shop|products?|about|contact|help|cart|checkout|catalog|index|product-details?)$/i.test(fileSlug(f.path)));
 const html=publicFiles.filter(f=>/\.html?$/i.test(f.path)&&!(/<div[^>]+id=["'](?:app|root)["'][^>]*>\s*<\/div>/i.test(f.source)&&react.length));
 const candidates=[...html,...pages];
 if(!candidates.length&&react.length)candidates.push(defaultEntry(react));
 if(!candidates.length)return null;
 if(candidates.length>30)throw Error('Select a project with up to 30 customer pages.');
 const css=publicFiles.filter(f=>/\.css$/i.test(f.path)).map(f=>f.source).join('\n');
 const used=new Set(),names=new Map();
 for(const f of candidates){
   let id=fileSlug(f.path)||'page';
   if(['home','app','page','index'].includes(id))id='index';
   const base=id;
   for(let i=2;used.has(id);i++)id=base+'-'+i;
   used.add(id);
   names.set(f.path,id);
 }
 if(!used.has('index'))names.set(candidates[0].path,'index');
 for(const f of candidates){
   const id=names.get(f.path),isHtml=/\.html?$/i.test(f.path);
   const title=id==='index'?'Home':titleCase(id);
   const doc=pageDoc(title);
   const row={name:title,filename:id+'.html',sourcePath:f.path,role:roleNames[fileSlug(f.path)],css};
   let markup=f.source;
   if(isHtml){
     const styles=[...markup.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)].map(m=>m[1]);
     row.css=[css,...styles].join('\n');
     if(/<script\b/i.test(markup))out.warnings.push(title+' · scripts excluded. Only trusted store actions run.');
   }else{
     try{markup=literalJsx(f.source);}
     catch{
       row.dynamic=f.path;markup='';
       const placeholder=doc.createElement('section');placeholder.className='container py-5';
       placeholder.textContent='Interactive React component · '+leaf(f.path)+' · props editable in the Inspector';
       doc.body.append(placeholder);
     }
   }
   doc.body.append(bodyOf(markup));
   if(!doc.body.children.length)throw Error(title+' has no usable elements. Choose a different entry file.');
   for(const el of doc.querySelectorAll('a[href]')){
    const target=el.getAttribute('href');
    if(/^(?:https?:|mailto:|tel:|#)/i.test(target))continue;
    const path=target.split(/[?#]/)[0];
    const to=path==='/'?'index':fileSlug(path);
    const match=[...names].find(([name,id])=>id===to||fileSlug(name)===to);
    if(match)el.setAttribute('href',match[1]+'.html'+target.slice(path.length));
    else if(privatePath.test(path))el.removeAttribute('href');
   }
   for(const el of doc.querySelectorAll('img[src]')){
     const src=el.getAttribute('src');
     if(/^https:\/\//i.test(src))continue;
     const asset=imageOf(images,src,f.path);
     el.removeAttribute('src');
     if(asset)el.dataset.importImage=String(images.indexOf(asset));
     else out.warnings.push('Image missing or ambiguous · '+src);
   }
   row.html='<!doctype html>'+doc.documentElement.outerHTML;
   out.pages.push(row);
 }
 out.pages.sort((a,b)=>a.filename==='index.html'?-1:b.filename==='index.html'?1:0);
 return out;
}

export function completePages(data,store,brand){
 const pages=data.pages.map(p=>({...p}));
 if(!store)return pages;
 const present=new Set();
 for(const page of pages){
  const doc=new DOMParser().parseFromString(page.html,'text/html');
  for(const section of doc.querySelectorAll('section[data-store]'))present.add(section.dataset.store);
  if(page.role&&!doc.querySelector('section[data-store="'+page.role+'"]')){
    const slot=doc.createElement('section');slot.className='container py-5';slot.dataset.store=page.role;
    slot.dataset.accent=brand.accent;slot.textContent=labels[page.role];
    if(page.dynamic){doc.body.replaceChildren();delete page.dynamic;}
    doc.body.append(slot);page.html='<!DOCTYPE html>'+doc.documentElement.outerHTML;present.add(page.role);
  }
 }
 for(const [kind,file] of Object.entries(routes)){
  if(present.has(kind))continue;
  const doc=pageDoc(labels[kind]+' · '+brand.name);
  const section=doc.createElement('section');section.className='container py-5';section.dataset.store=kind;section.dataset.accent=brand.accent;
  section.textContent=labels[kind];doc.body.append(section);
  let filename=file+'.html';
  if(pages.some(p=>p.filename===filename))filename='store-'+file+'.html';
  pages.push({filename,name:labels[kind],html:'<!DOCTYPE html>'+doc.documentElement.outerHTML,generated:true});
 }

 const links=pages.filter(p=>!p.html.includes('data-store="detail"')&&(!p.html.includes('data-store="checkout"')));
 for(const page of pages){
   const doc=new DOMParser().parseFromString(page.html,'text/html');
   if(!doc.body.querySelector('nav')){
     const nav=doc.createElement('nav');nav.className='container py-3 d-flex align-items-center gap-4 flex-wrap';
     for(const [i,p] of links.entries()){
       const a=doc.createElement('a');a.href=p.filename;a.textContent=i?p.name:brand.name;a.style.color=brand.ink;
       if(!i)a.className='me-auto fs-4 fw-semibold';
       nav.append(a);
     }
     doc.body.prepend(nav);
   }else if(pages.some(p=>p.generated)){
     const nav=doc.body.querySelector('nav');
     for(const p of links.filter(p=>p.generated)){
      if(!Array.from(nav.querySelectorAll('a')).some(a=>a.getAttribute('href')===p.filename)){
        const a=doc.createElement('a');a.href=p.filename;a.textContent=p.name;a.className='ms-3';nav.append(a);
      }
     }
   }
   page.html='<!DOCTYPE html>'+doc.documentElement.outerHTML;
 }
 return pages;
}

export function previewDoc(page,urls=[]){
 const doc=new DOMParser().parseFromString(page.html,'text/html');
 const policy=doc.createElement('meta');policy.httpEquiv='Content-Security-Policy';
 policy.content="default-src 'none'; img-src 'self' blob: data: https:; style-src 'self' 'unsafe-inline'; font-src 'self'; base-uri 'none'; form-action 'none'";
 doc.head.prepend(policy);
 for(const el of doc.querySelectorAll('a'))el.removeAttribute('href');
 for(const el of doc.querySelectorAll('[data-import-image]'))el.src=urls[Number(el.dataset.importImage)]||'';
 const style=doc.createElement('style');style.textContent=(page.css||'').replaceAll('<','');doc.head.append(style);
 return '<!doctype html>'+doc.documentElement.outerHTML;
}

export async function saveWebsite(ctx,data,pages,folder,brand,includeCatalog){
 const api=ctx.documents.api;
 if(pages.length>30)throw Error('Import up to 30 pages per website.');
 if(!validFolder(folder)||!folder)throw Error('Choose a new folder using letters, spaces or hyphens.');
 if(ctx.documents.pages.some(p=>p._id&&p.folder?.toLowerCase()===folder.toLowerCase()))throw Error('Choose a new folder so your existing pages stay separate.');
 const uploaded=new Map();
 const upload=async index=>{
   if(uploaded.has(index))return uploaded.get(index)._id;
   const image=data.images[index];if(!image)throw Error('Missing image in the archive.');
   const body=new FormData();body.append('folder',folder);body.append('file',image.file,crypto.randomUUID().slice(0,8)+'-'+leaf(image.path));
   const row=await api('media','POST',body);uploaded.set(index,row);return row._id;
 };
 const output=[];
 let reference='';
 try{
  if(!data.design&&data.files.some(f=>clientModule(f.path)||serverFile(f.path))){
   const row=await api('admin/custom','POST',{entry:'',files:data.files,props:{}});reference=row._id;
  }
  for(const p of pages){
   const doc=new DOMParser().parseFromString(p.html,'text/html');
   for(const el of doc.querySelectorAll('[data-import-image]')){
    el.setAttribute('src','/api/media/'+await upload(Number(el.dataset.importImage))+'/content');delete el.dataset.importImage;
   }
   if(p.dynamic){
    const entry=p.dynamic,props=declared(data.files.find(f=>f.path===entry).source);
    const custom=await api('admin/custom','POST',{entry,props,files:data.files});
    doc.body.querySelector('section').outerHTML=customItem(custom).html;
   }
   if(reference&&!output.length)doc.body.dataset.sourceId=reference;
   output.push({name:p.name,filename:p.filename,folder,template:'custom',html:'<!DOCTYPE html>'+doc.documentElement.outerHTML,css:p.css||'',rules:p.rules||[],preset:p.preset||''});
  }
  let catalog;
  if(includeCatalog&&data.catalog){
    catalog=structuredClone(data.catalog);
    for(const product of catalog.products){
      if(!Array.isArray(product.images))throw Error('Each catalog product needs an images list.');
      product.images=await Promise.all(product.images.map(async src=>{
        const item=imageOf(data.images,src,'store-catalog.json');
        if(!item)throw Error('Missing catalog image '+src);
        return upload(data.images.indexOf(item));
      }));
    }
  }
  const result=await api('admin/projects/create','POST',{pages:output,brand,catalog});
  await ctx.documents.refresh();
  return result;
 }catch(err){
   if(err.status&&err.status<500)for(const row of uploaded.values())await api('media/'+row._id,'DELETE',{revision:row.revision}).catch(()=>{});
   throw Error(Object.values(err.fields||{})[0]||err.message);
 }
}
