// Modified for BlockNest Local Studio on 29 December 2026.
import { lazy, Suspense, useMemo, useState, useRef, useEffect } from 'react';
import { X, Maximize2, Minimize2 } from 'lucide-react';
import { IconButton } from '../../../components/common/IconButton/IconButton';
import { Tabs } from '../../../components/common/Tabs/Tabs';
import { useEditor } from '../../../context/EditorContext';
import { applyCode } from '../../../services/tools';
import styles from './SourceTray.module.css';

const CodeView=lazy(()=>import('../../studio/CodeView/CodeView'));
const CodeEditor=lazy(()=>import('../CodeEditor/CodeEditor'));
export function SourceTray() {
  const { tray,canvas,setTray,documents,notify,draft,setDraft }=useEditor();
  const [tab,setTab]=useState(tray==='generated'?'React / Node':'HTML');
  const [edit,setEdit]=useState(null);
  useEffect(()=>{if(tray==='generated')setTab('React / Node');},[tray]);
  const [full,setFull]=useState(false);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const marker=useRef(null);
  const source=useMemo(()=>canvas.serialize(),[canvas.tree,canvas.history,canvas.serialize]);
  const element=useMemo(()=>canvas.dispatch('source')?.element,[canvas.inspection?.id,canvas.history,canvas.phase,canvas.dispatch]);
  const css=Object.entries(canvas.inspection?.computed||{}).map(([key,value])=>
    key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())+': '+value+';').join('\n');
  const pos=element?source.indexOf(element):-1;
  useEffect(()=>{
    const mark=marker.current;
    if (mark) mark.parentElement.scrollTop=Math.max(0,mark.offsetTop-40);
  },[pos,edit,tab]);
  useEffect(()=>()=>setDraft(false),[setDraft]);
  function start(){
    const base=canvas.dispatch('source');
    const initial=tab==='HTML'?base.html:base.css;
    setEdit({base,initial,text:initial});setError('');
  }
  function reset(){
    if(busy || (draft && !confirm('Discard unapplied source changes?')))return false;
    setDraft(false);setEdit(null);setError('');return true;
  }
  async function apply(){
    if(busy||!edit)return;
    setBusy(true);setError('');
    try {
      await applyCode(canvas,documents.api,edit.base,tab==='HTML'?'page':'css',edit.text);
      setDraft(false);setEdit(null);notify(tab+' applied. Save the page to keep changes.');
    }catch(err){setError(err.message);}
    finally{setBusy(false);}
  }
  return <section className={styles.tray} data-wide={full} aria-label="Source tray">
    <div className={styles.head}>
      <Tabs label="Source type" items={[{name:'HTML'},{name:'CSS'},{name:'React / Node'}]} selected={tab}
        onChange={t=>{if(t!==tab && reset())setTab(t);}}/>
      <span>{edit?(tab==='HTML'?'Page markup · styles managed separately':'Custom page CSS · styles and @media rules'):
        tab==='React / Node'?'Generated files':tab==='CSS'?'Computed properties':'Page source'}</span>
      {edit && <button className={styles.cancel} onClick={reset}>Cancel</button>}
      <button hidden={tab==='React / Node'} className={styles.apply} disabled={busy||canvas.phase!=='ready'} onClick={edit?apply:start}>
        {busy?'Checking…':(edit?'Apply ':'Edit ')+tab}</button>
      <IconButton compact label={full?'Shrink source':'Expand source'} icon={full?Minimize2:Maximize2} onClick={()=>setFull(!full)}/>
      <IconButton compact label="Close source" icon={X} disabled={busy} onClick={()=>setTray(false)}/>
    </div>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    {tab==="React / Node"?<Suspense fallback="Generating…"><CodeView/></Suspense>:edit?<Suspense fallback={<p>Loading editor…</p>}>
      <CodeEditor language={tab} initial={edit.initial} focusText={tab==='HTML'?element:null}
        onChange={text=>{setEdit({...edit,text});setDraft(text!==edit.initial);}} apply={apply} busy={busy}/>
      </Suspense>:<pre tabIndex={0}>{tab==='CSS'?css:pos<0?source:<>{source.slice(0,pos)}<mark ref={marker}>{element}</mark>{source.slice(pos+element.length)}</>}</pre>}
  </section>;
}
