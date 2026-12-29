import { useRef } from 'react';
import { ChevronDown, FileText, Save, X } from 'lucide-react';
import { IconButton } from '../../common/IconButton/IconButton';
import { Button } from '../../common/Button/Button';
import { useEditor } from '../../../context/EditorContext';
import styles from './SaveOptions.module.css';

export function SaveOptions() {
  const ref=useRef(null);
  const {page,canvas,dirty,draft,documents:docs}=useEditor();
  const saved=!!canvas.record;
  const close=()=>ref.current.close();
  return <>
    <button className={styles.trigger} onClick={()=>ref.current.showModal()} aria-label="Save options"
      title="Save options (Ctrl+S)" disabled={draft || !page || canvas.phase!=='ready'||docs.saving}>
      <Save size={15}/><span>{docs.saving?'Saving…':'Save'}</span><ChevronDown size={13}/>
    </button>
    <dialog ref={ref} className={styles.drawer} aria-labelledby="save-title" onClick={e=>{if(e.target===ref.current) close();}}>
      <div>
        <div className={styles.title}>
          <h2 id="save-title">Save options</h2>
          <IconButton icon={X} compact label="Close save options" onClick={close}/>
        </div>
        <p className={styles.file}><FileText size={15}/>{saved?[page?.folder,page?.filename].filter(Boolean).join('/'):page?.id+'.html'}</p>
        <p>{saved?(dirty?'Save edits to this page.':'All changes are saved.'):'This is a default template. Save your own copy to keep editing it later.'}</p>
        <Button disabled={!dirty} onClick={()=>{close();docs.save();}}>Save changes</Button>
        <Button variant="secondary" onClick={()=>{close();docs.manage('saveAs');}}>Save as new page</Button>
        <Button variant="secondary" disabled={!canvas.inspection?.movable} onClick={()=>{close();docs.manage('reuse');}}>Save as reusable</Button>
      </div>
    </dialog>
  </>;
}
