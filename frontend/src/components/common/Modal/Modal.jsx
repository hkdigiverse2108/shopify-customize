import { useId, useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { IconButton } from '../IconButton/IconButton';
import styles from './Modal.module.css';

export function Modal({ title, close, children, wide=false }) {
  const id=useId();
  const ref = useRef(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} aria-labelledby={id} data-wide={wide} className={styles.modal}
    onCancel={e=>{e.preventDefault();close();}} onClick={e => { if (e.target === ref.current) close(); }}>
    <div className={styles.body}>
      <header><h2 id={id}>{title}</h2><IconButton compact icon={X} label="Close dialog" onClick={close} /></header>
      {children}
    </div>
  </dialog>;
}
