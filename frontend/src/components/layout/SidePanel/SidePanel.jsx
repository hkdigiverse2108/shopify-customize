import { useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { IconButton } from '../../common/IconButton/IconButton';
import { ResizeHandle } from '../../common/ResizeHandle/ResizeHandle';
import { useEditor } from '../../../context/EditorContext';
import styles from './SidePanel.module.css';

export function SidePanel({ side, children }) {
  const { layout } = useEditor();
  const ref = useRef(null);
  const { drawer, small, setDrawer } = layout;
  const width = layout[side + 'Width'];
  const title = side === 'left' ? 'Browser' : 'Properties';
  useLayoutEffect(() => {
    if (!small || drawer !== side || !ref.current) return;
    const dialog = ref.current;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [drawer, side, small]);
  if (small) {
    if (drawer !== side) return null;
    return <dialog ref={ref} data-side={side} aria-label={title} className={styles.drawer}
      onCancel={() => setDrawer('')} onClick={e => { if (e.target === e.currentTarget) setDrawer(''); }}>
      <div className={styles.inner}>
        <div className={styles.heading}>{title}
          <IconButton compact icon={X} label="Close panel" onClick={() => setDrawer('')} /></div>
        {children}
      </div>
    </dialog>;
  }
  if (!layout[side]) return null;
  return <aside className={styles.panel} aria-label={title} style={{ width }} data-side={side}>
    {children}
    <ResizeHandle side={side} width={width} onResize={side === 'left' ? layout.setLeftWidth : layout.setRightWidth} />
  </aside>;
}
