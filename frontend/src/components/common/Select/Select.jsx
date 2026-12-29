import { ChevronDown } from 'lucide-react';
import styles from './Select.module.css';

export function Select({ label, options, value, onChange, ...props }) {
  const selected = String(value ?? '');
  return <div className={styles.wrap}>
    <select aria-label={label} value={selected} onChange={event => onChange(event.target.value)} {...props}>
      {!options.some(([key]) => String(key) === selected) && <option value={selected} disabled>{selected || 'Choose…'}</option>}
      {options.map(([key, name]) => <option key={key} value={key}>{name || key || 'Default'}</option>)}
    </select>
    <ChevronDown size={13} aria-hidden="true" />
  </div>;
}
