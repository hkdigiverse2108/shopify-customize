// Branded Stores edition. Preview the exact page selection before creation.
import {useState,useEffect,useMemo} from 'react';
import {FolderOpen,LockKeyhole,FileText,Store} from 'lucide-react';
import {Button} from '../../../components/common/Button/Button';
import {Input} from '../../../components/common/Input/Input';
import {useEditor} from '../../../context/EditorContext';
import {completePages,previewDoc,saveWebsite} from '../../../services/websiteImport';
import styles from './WebsiteReview.module.css';

function unused(name,rows){
 let folder=name;
 for(let i=2;rows.some(p=>p.folder?.toLowerCase()===folder.toLowerCase());i++)folder=name.slice(0,42).trim()+' '+i;
 return folder;
}
export function WebsiteReview({data,run,close,busy,back}){
 const ctx=useEditor();
 const [folder,rename]=useState(()=>unused(data.name,ctx.documents.pages));
 const [brand,setBrand]=useState(data.brand||{name:data.name.replace(/[-_]/g,' '),accent:'#245542',ink:'#172F29',surface:'#F8F8F4',type:'modern'});
 const [selected,pick]=useState(0),[images,setImages]=useState([]),[catalog,enable]=useState(false);
 const [store,toggle]=useState(()=>Boolean(data.catalog||data.pages.some(p=>p.role||p.html.includes('data-store='))));
 const pages=useMemo(()=>completePages(data,store,brand),[data,store,brand]);
 const active=pages[selected]||pages[0];
 useEffect(()=>{
  const urls=data.images.map(i=>URL.createObjectURL(i.file));setImages(urls);
  return ()=>urls.forEach(u=>URL.revokeObjectURL(u));
 },[data]);
 const dynamic=pages.filter(p=>p.dynamic).length;
 const src=useMemo(()=>previewDoc(active,images),[active,images]);
 const change=(key,value)=>setBrand(b=>({...b,[key]:value}));
 async function create(){
   const result=await saveWebsite(ctx,data,pages,folder.trim(),brand,store&&catalog);
   close();ctx.layout.chooseTab('Pages');ctx.openPage(result.first,false);
   ctx.notify('Created '+pages.length+' pages in '+folder+'. Open Browser preview to place orders.');
 }
 return <div className={styles.review}>
  <div className={styles.fields}>
   <Input name="importFolder" label="New pages folder" value={folder} maxLength={48} onChange={e=>rename(e.target.value)}/>
   <Input name="brandName" label="Store name" value={brand.name} maxLength={80} onChange={e=>change('name',e.target.value)}/>
  </div>
  <div className={styles.project}>
   <aside><strong><FolderOpen size={16}/>{folder||'Website'}</strong>
    {pages.map((page,i)=><button type="button" key={page.filename} aria-pressed={active===page} onClick={()=>pick(i)}>
     <FileText size={14}/><span>{page.name}<small>{page.generated?'New store page':page.dynamic?'Sandbox · props only':page.filename}</small></span>
    </button>)}
   </aside>
   <div className={styles.view}>
    <iframe key={active.filename} sandbox="allow-same-origin" title="Website import preview" srcDoc={src} referrerPolicy="no-referrer"/>
    <small>{active.sourcePath||active.filename} · {active.dynamic?'Custom Block runs in Preview':'Editable page'}</small>
   </div>
  </div>
  <label className={styles.check}><input type="checkbox" checked={store} onChange={e=>{toggle(e.target.checked);pick(0)}}/>Complete the shopping flow with live store components</label>
  {store&&<small>Missing shop, product, cart and checkout pages are added. Dynamic React pages with those roles use native store controls. Original source is kept in Code.</small>}
  {data.catalog&&store&&<label className={styles.check}><input type="checkbox" checked={catalog} onChange={e=>enable(e.target.checked)}/>Import {data.catalog.products.length} catalog products · {data.catalog.cod?'Enable COD with ₹'+data.catalog.fee/100+' fee':'COD disabled'}</label>}
  <div className={styles.brand}>
   <div><b><LockKeyhole size={15}/> Protected /admin</b><small>Catalog, stock, customers, orders and payments</small></div>
   <div className={styles.palette}>
    {['accent','ink','surface'].map(k=><label key={k}>{k}<input type="color" value={brand[k]} aria-label={'Admin '+k} onChange={e=>change(k,e.target.value)}/></label>)}
    <select aria-label="Admin typography" value={brand.type} onChange={e=>change('type',e.target.value)}><option value="modern">Modern</option><option value="editorial">Editorial</option></select>
   </div>
  </div>
  <div className={styles.swatch} style={{background:brand.surface,color:brand.ink,fontFamily:brand.type==='editorial'?'Georgia, serif':'inherit'}}>
   <b style={{background:brand.ink,color:'white'}}><Store size={17}/>{brand.name}</b><span>Overview</span><strong style={{color:brand.accent}}>Orders</strong><span>Products</span>
  </div>
  {data.warnings.length>0&&<details><summary>Import notes ({data.warnings.length})</summary>{data.warnings.map((v,i)=><p key={i}>{v}</p>)}</details>}
  <div className={styles.actions}><Button variant="secondary" disabled={busy} onClick={back}>Back</Button>
  <Button disabled={busy||!folder.trim()||!brand.name.trim()||pages.length>30} onClick={()=>run(create)}>{busy?'Creating website…':'Create '+pages.length+(dynamic?' pages · '+dynamic+' sandboxed':' editable pages')}</Button></div>
 </div>;
}
