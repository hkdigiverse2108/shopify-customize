import { useState } from 'react';
import { useEditor } from '../../../context/EditorContext';
import { Modal } from '../../../components/common/Modal/Modal';
import { Button } from '../../../components/common/Button/Button';
import { applyCode } from '../../../services/tools';
import CodeEditor from '../CodeEditor/CodeEditor';
import styles from './ElementCode.module.css';

export default function ElementCode({close}){
  const {canvas,documents,notify}=useEditor();
  const [base]=useState(()=>canvas.dispatch('source'));
  const [text,setText]=useState(base.element);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  async function apply(){
    if(busy)return;
    setBusy(true);setError('');
    try{
      await applyCode(canvas,documents.api,base,'replace',text);
      notify('Element updated.');close();
    }catch(err){setError(err.message);}
    finally{setBusy(false);}
  }
  function cancel(){
    if(!busy && (text===base.element || confirm('Discard your element code edits?')))close();
  }
  return <Modal title="Edit element code" wide close={cancel}>
    <p>Use a single root element. The change can be undone on the canvas.</p>
    <div className={styles.frame}>
      <CodeEditor language="HTML" initial={base.element} onChange={setText} apply={apply} busy={busy}/>
    </div>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    <div className={styles.actions}>
      <Button variant="secondary" onClick={cancel} disabled={busy}>Cancel</Button>
      <Button onClick={apply} disabled={busy}>{busy?'Checking…':'Apply element'}</Button>
    </div>
  </Modal>;
}
