// Modified for BlockNest GitHub Studio on 30 December 2026.
import {useState,useEffect,useMemo} from 'react';
import {useEditor} from '../../../context/EditorContext';
import {project,downloadFull} from '../../../services/project';
import {jsx} from '../../../engine/export/react/jsx';
import styles from './CodeView.module.css';

export default function CodeView(){
 const ctx=useEditor();
 const {canvas}=ctx;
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
  <div>
   <select aria-label="Generated file" value={selected} onChange={e=>pick(e.target.value)}>
    <option value="">Live JSX · Selected element</option>
    {['frontend','backend','imports','other'].map(group=><optgroup key={group} label={group==='other'?'Project':group}>
     {names.filter(n=>group==='other'?!/^(frontend|backend|imports)\//.test(n):n.startsWith(group+'/')).map(n=><option key={n}>{n}</option>)}
    </optgroup>)}
   </select>
   <small role="status">{canvas.editing?'Finish editing to update files':busy?'Updating…':error?'Export error':'Synced'}</small>
   <button disabled={!archive||busy||canvas.editing} onClick={()=>downloadFull(archive)}>Download full stack</button>
  </div>
  {error&&<p role="alert">{error}</p>}
  <pre>{selected?code:live}</pre>
 </div>;
}
