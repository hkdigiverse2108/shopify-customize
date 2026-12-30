// Modified for BlockNest GitHub Studio on 30 December 2026.
import {useState,useEffect,useMemo} from 'react';
import {Folder,FileCode2,Search,Braces} from 'lucide-react';
import {useEditor} from '../../../context/EditorContext';
import {project,downloadFull} from '../../../services/project';
import {jsx} from '../../../engine/export/react/jsx';
import styles from './CodeView.module.css';

function FileTree({names,pick,selected,prefix='',query}){
 const children=new Map();
 for(const path of names){
   const head=path.slice(prefix.length).split('/')[0];
   if(!children.has(head))children.set(head,[]);
   children.get(head).push(path);
 }
 return [...children].sort(([a],[b])=>a.localeCompare(b)).map(([label,paths])=>{
   const key=prefix+label;
   return paths[0]===key?<button key={key} title={key} aria-current={selected===key?'true':undefined} onClick={()=>pick(key)}><FileCode2 size={14}/>{label}</button>:
    <details key={key} open={!!query||['frontend','frontend/src','frontend/src/pages'].includes(key)||selected.startsWith(key+'/')}>
      <summary><Folder size={14}/>{label}</summary><div><FileTree names={paths} prefix={key+'/'} {...{pick,selected,query}}/></div>
    </details>;
 });
}
export default function CodeView(){
 const ctx=useEditor();
 const {canvas}=ctx;
 const [query,search]=useState('');
 const [archive,set]=useState(null),[name,pick]=useState(''),[code,show]=useState(''),[busy,wait]=useState(false),[error,fail]=useState('');
 const rev=canvas.history?.revision;
 const live=useMemo(()=>{
   const html=canvas.inlineSource||canvas.dispatch('source')?.element;
   if(!html)return '';
   const t=document.createElement('template');
   t.innerHTML=html;
   const node=t.content.firstElementChild;
   node?.removeAttribute('contenteditable');
   return node?jsx(node,0):'';
 },[rev,canvas.inlineSource,canvas.editing,canvas.inspection?.id,canvas.phase,canvas.dispatch]);
 useEffect(()=>{
  const c=new AbortController();
  wait(true);fail('');
  const t=setTimeout(async()=>{
   try{
    const zip=await project(ctx,c.signal,true,{},true);
    if(!c.signal.aborted)set(zip);
   }catch(e){if(!c.signal.aborted){set(null);fail(e.message);}}
   finally{if(!c.signal.aborted)wait(false);}
  },350);
  return ()=>{c.abort();clearTimeout(t);};
 },[rev,ctx.pageId,ctx.documents.pages,canvas.phase]);
 const names=Object.keys(archive?.files||{}).filter(n=>/\.(jsx?|tsx?|mjs|cjs|md|css|json|txt|example|html)$/.test(n)&&!n.includes('/assets/'));
 const selected=names.includes(name)?name:'';
 useEffect(()=>{
  let active=true;
  if(selected)archive.file(selected).async('text').then(s=>{if(active)show(s);});
  return ()=>{active=false;};
 },[archive,selected]);
 return <div className={styles.code}>
  <div className={styles.tools}>
   <label><Search size={15}/><input type="search" placeholder="Find files" aria-label="Find files" value={query} onChange={e=>search(e.target.value)}/></label>
   <span title={selected}>{selected||'Live JSX · Selected element'}</span>
   <small role="status">{canvas.editing?'Editing':busy?'Updating…':error?'Export error':'Synced'}</small>
   <button disabled={!archive||busy||canvas.editing} onClick={()=>downloadFull(archive)}>Download full stack</button>
  </div>
  {error&&<p role="alert">{error}</p>}
  <div className={styles.workspace}>
   <nav aria-label="Project files">
    <button aria-current={!selected?'true':undefined} onClick={()=>pick('')}><Braces size={14}/>Live JSX</button>
    <FileTree names={names.filter(n=>n.toLowerCase().includes(query.trim().toLowerCase()))} {...{pick,selected,query}}/>
   </nav>
   <pre>{selected?code:live||'Select an element on the canvas to see its JSX.'}</pre>
  </div>
 </div>;
}
