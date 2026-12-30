// Modified for BlockNest Local Studio on 29 December 2026.
// Modified for BlockNest React and SEO downloads.
import {project,downloadFull} from '../../../services/project';
import { PublishSettings } from '../PublishSettings/PublishSettings';
import { useState, useRef, useEffect, useMemo } from 'react';
import { Atom, Copy, Download, FileArchive, FileCode, Play } from 'lucide-react';
import { useEditor } from '../../../context/EditorContext';
import { Modal } from '../../../components/common/Modal/Modal';
import { Tabs } from '../../../components/common/Tabs/Tabs';
import { Button } from '../../../components/common/Button/Button';
import { outputDocument,outputHtml,previewPage } from '../../../engine/export/page';
import { download,websiteZip } from '../../../services/export';
import styles from './ExportDialog.module.css';

const formats=[{name:'ZIP',icon:FileArchive},{name:'React',icon:Atom},{name:'HTML',icon:FileCode},{name:'Preview',icon:Play}];
export default function ExportDialog({close}) {
  const ctx=useEditor();
  const {canvas,page,documents}=ctx;
  const [source]=useState(()=>canvas.serialize());
  const [format,setFormat]=useState('ZIP'),[all,setAll]=useState(false),[run,setRun]=useState(false);
  const [status,setStatus]=useState(''),[error,setError]=useState(''),[result,setResult]=useState(null);
  const controller=useRef(null);
  const react=format==='React',bundleMode=react||format==='ZIP';
  const [options,setOptions]=useState({site:'',pixel:'',title:'',description:''});
  const reset=()=>{setResult(null);setStatus('');setError('');};
  const extra=documents.pages.filter(item=>item._id && item.id!==page.id && (!react||(item.folder||'')===(page.folder||''))).length;
  const output=useMemo(()=>{
    try{return {html:outputHtml(outputDocument(source)),frame:run?previewPage(source,true):''};}
    catch(e){return {error:e.message};}
  },[source,run]);
  useEffect(()=>()=>controller.current?.abort(),[]);
  const name=page.filename||page.id+'.html';
  const busy=Boolean(controller.current);
  function change(value){
    if(busy)return;
    setFormat(value);setAll(false);setRun(false);setStatus('');setError('');setResult(null);
  }
  async function copy(){
    try{await navigator.clipboard.writeText(output.html);setError('');setStatus('HTML copied.');}
    catch{setError('Clipboard unavailable. Select and copy the HTML below.');}
  }
  async function full(){
   const job=new AbortController();controller.current=job;setError('');setStatus('Preparing full-stack project…');
   try{await downloadFull(await project(ctx,job.signal,all,options));setStatus('Full-stack project ready.');}
   catch(e){setError(e.message);}finally{controller.current=null;}
  }
  async function bundle(){
    if(controller.current)return;
    const job=new AbortController();
    controller.current=job;
    setError('');setResult(null);setStatus('Preparing export…');
    try{
      const archive=await websiteZip({source,current:page,documents,all,react,options,progress:setStatus,signal:job.signal});
      if(job.signal.aborted)return;
      download(archive.file,name.replace(/\.html?$/i,'')+(react?'-react.zip':'.zip'));
      setResult(archive);
      setStatus((react?'React project ready · ':'ZIP ready · ')+archive.count+(archive.count===1?' page':' pages')+' · Open '+archive.entry);
    }catch(e){if(!job.signal.aborted){setError(e.message);setStatus('');}}
    finally{controller.current=null;}
  }
  return <Modal title="Export website" wide close={close}>
    <Tabs label="Export format" items={formats} selected={format} onChange={change}/>
    {bundleMode && <div className={styles.summary}>
      {react?<Atom size={30}/>:<FileArchive size={30}/>}
      <div><strong>{page.title}</strong>
      <p className={styles.path}>{[page.folder,name].filter(Boolean).join('/')}</p>
      <p> {react?'React + Vite source with editable JSX sections and local assets. Run npm install, then npm run dev. Use npm run build to prerender pages for search.':'Includes current edits, styles, scripts, local media and licenses. External embeds and fonts may need a connection.'}</p>
      {extra>0 && <label><input type="checkbox" checked={all} disabled={busy}
        onChange={e=>{setAll(e.target.checked);setResult(null);setStatus('');}}/> {react?'Include other saved pages in '+(page.folder||'the root folder'):'Include other saved pages'} ({extra})</label>}</div>
    </div>}
    {bundleMode && <PublishSettings busy={busy} value={options} onChange={value=>{setOptions(value);reset();}}/>}
    {format==='HTML' && <>
      <p className={styles.note}>This page uses paths on your BlockNest server. Use ZIP to take the local files with you.</p>
      <pre className={styles.code} tabIndex={0}>{output.html}</pre></>}
    {format==='Preview' && <>
      <label className={styles.check}><input type="checkbox" checked={run} onChange={e=>setRun(e.target.checked)}/>Run JavaScript</label>
      <p className={styles.note}>Runs packaged widgets in an isolated frame. Custom scripts and external players are disabled here.</p>
      {run && <iframe className={styles.preview} sandbox="allow-scripts" title="Interactive export preview" srcDoc={output.frame}/>}
    </>}
    {(output.error||error)&&<p className={styles.error} role="alert">{output.error||error}</p>}
    {status && <p role="status" className={styles.note}>{status}</p>}
    {result?.warnings.length>0 && <details className={styles.report}>
      <summary>Review export notes ({result.warnings.length})</summary>
      {result.warnings.map(note=><p key={note}>{note}</p>)}</details>}
    <footer className={styles.actions}>
      <Button variant="secondary" onClick={close}>{busy?'Cancel':'Close'}</Button>
      {react&&<Button disabled={busy} variant="secondary" onClick={full}>Download full stack</Button>}
      {format==='HTML' && <Button variant="secondary" disabled={!!output.error} onClick={copy}><Copy size={16}/> Copy HTML</Button>}
      {format!=='Preview' && <Button disabled={busy||!!output.error}
        onClick={bundleMode?bundle:()=>download(new Blob([output.html],{type:'text/html'}),name)}>
        <Download size={16}/>{busy?'Building ZIP…':'Download '+format+(react?' ZIP':'')}</Button>}
    </footer>
  </Modal>;
}
