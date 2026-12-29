import { SlidersHorizontal, FileCog } from 'lucide-react';
import { Inspector } from '../../../features/properties/Inspector/Inspector';
import { useEditor } from '../../../context/EditorContext';
import styles from './RightPanel.module.css';

export function RightPanel() {
  const { canvas, setPropertyTab } = useEditor();
  function pageDetails() {
    canvas.dispatch('inspect',canvas.tree.id);
    setPropertyTab('Content');
  }
  return <>
    <div className={styles.header}><SlidersHorizontal size={16} />Inspector
      <button disabled={!canvas.tree} onClick={pageDetails}><FileCog size={14} />Page settings</button>
    </div>
    <div className={styles.content}><Inspector /></div>
  </>;
}
