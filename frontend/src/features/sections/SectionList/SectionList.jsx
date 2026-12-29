import { useState } from 'react';
import { GripVertical, Trash2, ChevronRight } from 'lucide-react';
import { useEditor } from '../../../context/EditorContext';
import styles from './SectionList.module.css';

export function SectionList({items}) {
  const {canvas,inspect,setDialog}=useEditor();
  const [drop,setDrop]=useState('');
  return items.map(item=><div key={item.id} className={styles.part} data-drop={drop===item.id}
    onDragOver={e=>{e.preventDefault();setDrop(item.id);}}
    onDrop={e=>{
      e.preventDefault();setDrop('');
      const rect=e.currentTarget.getBoundingClientRect();
      canvas.dispatch('reorder',{source:e.dataTransfer.getData('text/blocknest'),target:item.id,after:e.clientY>rect.top+rect.height/2});
    }}>
    <div className={styles.row}>
      <span draggable title="Drag to reorder" onDragStart={e=>{e.dataTransfer.setData('text/blocknest',item.id);e.dataTransfer.effectAllowed='move';}}
        onDragEnd={()=>setDrop('')}><GripVertical size={15}/></span>
      <button data-active={canvas.inspection?.path.some(n=>n.id===item.id)}
        onMouseEnter={()=>canvas.dispatch('hover',item.id)} onMouseLeave={()=>canvas.dispatch('hover',null)}
        onClick={()=>inspect(item.id)}>{item.name}</button>
      <button aria-label={'Remove section '+item.name} title="Remove section" onClick={()=>{inspect(item.id);setDialog('delete');}}><Trash2 size={13}/></button>
    </div>
    {item.children.length>0 && <details><summary><ChevronRight size={12}/> {item.children.length} {item.children.length===1?'child':'children'}</summary>
      {item.children.map(child=><button key={child.id} onClick={()=>inspect(child.id)}>{child.name}</button>)}</details>}
  </div>);
}
