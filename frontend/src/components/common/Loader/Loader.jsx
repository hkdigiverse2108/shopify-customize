import { LoaderCircle } from 'lucide-react';
import styles from './Loader.module.css';

export function Loader({ label = 'Loading' }) {
  return <span className={styles.loader} role="status">
    <LoaderCircle size={18} aria-hidden="true" />{label}
  </span>;
}
