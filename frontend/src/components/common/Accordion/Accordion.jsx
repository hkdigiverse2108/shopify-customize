import { ChevronDown } from 'lucide-react';
import styles from './Accordion.module.css';

export function Accordion({ label, count, children, initial = true }) {
  return <details className={styles.group} open={initial}>
    <summary><ChevronDown size={14} />{label}{count != null && <small>{count}</small>}</summary>
    {children}
  </details>;
}
