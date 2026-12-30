import {useState} from 'react';
import {Copy,Check} from 'lucide-react';
import {Button} from '../../../components/common/Button/Button';
import {Input} from '../../../components/common/Input/Input';
import {useEditor} from '../../../context/EditorContext';
import {catalogSize,designPrompt,parseBlueprint} from '../../../services/blueprint';
import {readBrand,cleanFolder} from '../../../services/websiteImport';
import {accept} from '../../../services/generate';
import styles from './Upload.module.css';

export function PromptImport({initial='',close,run,busy}){
 const ctx=useEditor();
 const [brief,describe]=useState('Create a botanical shampoo store called Root & Ritual. Use ivory, forest green and editorial typography. Include Home, Shop, Product, Cart, Checkout, Our ritual and Help. Match the protected admin to this brand.'),[input,change]=useState(initial),[copied,mark]=useState(false);
 const [pages,show]=useState([]),[index,select]=useState(0),[folder,set]=useState('Imported website'),[saved,finish]=useState(null);
 const prompt=designPrompt(brief);
 const [brand,style]=useState(null);
 if(saved)return <>
  <b>{pages.length} {pages.length===1?'page':'pages'} saved in {folder}</b>
  <Button onClick={()=>{close();ctx.layout.chooseTab('Pages');ctx.openPage(saved.first,false);}}>Open homepage</Button>
  <Button variant="secondary" disabled={busy} onClick={()=>run(async()=>{
    await ctx.documents.api('admin/projects/undo','POST',{id:saved.id});await ctx.documents.refresh();finish(null);
  })}>Undo site creation</Button>
 </>;
 return <>
  <Input name="siteBrief" label="1. Describe your website" value={brief} placeholder="A skincare store with a home page, catalog, product details, cart and checkout" onChange={e=>{describe(e.target.value);mark(false);}}/>
  <Button variant="secondary" disabled={busy} onClick={()=>run(async()=>{await navigator.clipboard.writeText(prompt);mark(true);})}>
   {copied?<Check size={16}/>:<Copy size={16}/>}{copied?'Prompt copied':'Copy AI prompt'} · {catalogSize} library items
  </Button>
  <details open><summary>View prompt</summary><textarea aria-label="Library prompt" rows={6} readOnly value={prompt} onFocus={e=>e.target.select()}/></details>
  <p>Give this prompt to your AI and paste the JSON response below. Each website gets its own /admin automatically. You can also upload it as blocknest.json.</p>
  <label>2. Paste AI response<textarea aria-label="AI response" rows={5} value={input} placeholder='{"format":"blocknest/v1","pages":[…]}' onChange={e=>{change(e.target.value);show([]);}}/></label>
  <Button disabled={busy||!input.trim()} onClick={()=>run(async()=>{select(0);const rows=await parseBlueprint(input,ctx.documents.api);const theme=readBrand(input);style(theme);if(theme)set(cleanFolder(theme.name));show(rows);})}>Preview design</Button>
  {pages.length>0&&<>
   <select aria-label="Preview page" value={index} onChange={e=>select(Number(e.target.value))}>{pages.map((p,i)=><option key={p.filename} value={i}>{p.filename}</option>)}</select>
   <iframe title="Design preview" sandbox="allow-same-origin" referrerPolicy="no-referrer" srcDoc={pages[index].html}/>
   <p>{brand?.name||folder} · Protected /admin uses {brand?brand.type+' typography and your brand colors':'your folder name and default store theme'}. Sign in with your creator account.</p>
   <Input name="importFolder"  label="New pages folder" value={folder} onChange={e=>set(e.target.value)}/>
   <Button disabled={busy||!folder.trim()} onClick={()=>run(async()=>finish(await accept(ctx,null,'site',pages,folder.trim(),brand)))}>Create editable pages</Button>
  </>}
 </>;
}
