import { useRef } from 'react';
import styles from './Tabs.module.css';

export function Tabs({ label, items, selected, onChange, stacked = false }) {
  const ref = useRef(null);
  function move(event) {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    const index = items.findIndex(item => item.name === selected);
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
      : (index + items.length + delta) % items.length;
    event.preventDefault();
    ref.current.children[next].focus();
    onChange(items[next].name);
  }
  return <div className={stacked ? styles.stacked : styles.row} role="tablist"
    aria-label={label} ref={ref} onKeyDown={move}>
    {items.map(({ name, icon: Icon }) =>
      <button key={name} role="tab" aria-selected={selected === name}
        tabIndex={selected === name ? 0 : -1} onClick={() => onChange(name)}>
        {Icon && <Icon size={17} aria-hidden="true" />}{name}
      </button>)}
  </div>;
}
