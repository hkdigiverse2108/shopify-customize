import { useEffect, useState, useRef } from 'react';
import { Sparkles, Plus, Replace } from 'lucide-react';
import { Modal } from '../../../components/common/Modal/Modal';
import { Button } from '../../../components/common/Button/Button';
import { useEditor } from '../../../context/EditorContext';
import { aiStatus, askAI, applyCode } from '../../../services/tools';
import styles from './Assistant.module.css';

export default function Assistant({close}) {
  const {canvas,documents:{api},notify}=useEditor();
  const [base]=useState(()=>canvas.dispatch('source'));
  const [enabled,setEnabled]=useState(null);
  const [prompt,setPrompt]=useState('');
  const [history,setHistory]=useState([]);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState('');
  const pending=useRef(null);
  const check=()=>aiStatus(api).then(data=>{setEnabled(data.enabled);setError('');}).catch(e=>setError(e.message));
  useEffect(()=>{check();return ()=>pending.current?.abort();},[]);
  function include(){
    const value=(prompt+'\n'+base.element).trim();
    if(value.length>12000)return setError('Choose a smaller selection or copy just the part you need.');
    setPrompt(value);setError('');
  }
  async function generate(e) {
    e.preventDefault();
    if(!enabled||busy||prompt.trim().length<2||prompt.length>12000)return;
    setBusy('Generating…');setError('');
    const controller=new AbortController();pending.current=controller;
    try{
      const result=await askAI(api,prompt.trim(),AbortSignal.any([controller.signal,AbortSignal.timeout(51000)]));
      setHistory(previous=>[{prompt,html:result.html},...previous].slice(0,10));
    }catch(err){if(!controller.signal.aborted)setError(err.message);}
    finally{pending.current=null;setBusy('');}
  }
  async function insert(mode,source){
    setBusy('Checking…');setError('');
    try {
      await applyCode(canvas,api,base,mode,source);
      close();notify('AI content applied. Undo to revert.');
    }catch(err){setError(err.message);}
    finally{setBusy('');}
  }
  return <Modal title="AI assistant" wide close={()=>{if(!busy||pending.current)close();}}>
    <div className={styles.panel}>
      <p>Describe a Bootstrap element. Only the prompt below is sent to OpenAI. Remove any private information before sending.</p>
      {enabled===null && !error && <p role="status">Checking availability…</p>}
      {enabled===false && <p className={styles.off}>AI is off. Set OPENAI_API_KEY in the backend environment and restart the API.</p>}
      {enabled!==true && <button onClick={check}>Check again</button>}
      <form onSubmit={generate}>
        <textarea aria-label="AI prompt" placeholder="Create a compact pricing card with a monthly price and a signup button."
          value={prompt} onChange={e=>setPrompt(e.target.value)} maxLength={12000} disabled={!!busy} rows={5}/>
        <div className={styles.bar}>
          <button type="button" onClick={include} disabled={!!busy}>Insert element content</button>
          <small>{prompt.length} / 12000</small>
          <Button type="submit" disabled={!enabled||!!busy||prompt.trim().length<2}><Sparkles size={16}/>Generate</Button>
        </div>
      </form>
      {busy && <p role="status">{busy}</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {!!history.length && <div className={styles.bar}>
        <strong>Responses ({history.length})</strong>
        <button disabled={!!busy} onClick={()=>{setHistory([]);setError('');setPrompt('');}}>Clear history</button>
      </div>}
      {history.map((item,i)=><article key={i}>
        <p title={item.prompt}>{item.prompt.slice(0,140)}</p>
        <pre>{item.html}</pre>
        <div className={styles.bar}>
          <Button variant="secondary" disabled={!!busy} onClick={()=>insert('append',item.html)}><Plus size={16}/>Append inside</Button>
          <Button disabled={!!busy} onClick={()=>insert('replace',item.html)}><Replace size={16}/>Replace selection</Button>
        </div>
      </article>)}
    </div>
  </Modal>;
}
