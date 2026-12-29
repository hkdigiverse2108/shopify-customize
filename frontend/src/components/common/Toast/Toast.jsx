import { useEffect } from 'react';
import { Info, X } from 'lucide-react';
import { IconButton } from '../IconButton/IconButton';
import styles from './Toast.module.css';

export function Toast({ toast, onChange }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => onChange(null), toast.error ? 10000 : 3000);
    return () => clearTimeout(timer);
  }, [toast, onChange]);
  if (!toast) return null;
  return <div className={styles.toast} role={toast.error ? 'alert' : 'status'}>
    <Info size={17} />{toast.message}
    <IconButton icon={X} compact label="Dismiss" onClick={() => onChange(null)} />
  </div>;
}
