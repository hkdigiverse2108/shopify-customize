import { useEffect, useRef, useState } from 'react';
import styles from './Popover.module.css';

export function Popover({ trigger, children, align = 'right', above = false }) {
  const wrap = useRef(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const outside = event => { if (!wrap.current.contains(event.target)) setOpen(false); };
    const escape = event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setOpen(false);
      wrap.current.querySelector('button')?.focus();
    };
    const blur = () => setOpen(false);
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('focusin', outside, true);
    document.addEventListener('keydown', escape, true);
    window.addEventListener('blur', blur);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('focusin', outside, true);
      document.removeEventListener('keydown', escape, true);
      window.removeEventListener('blur', blur);
    };
  }, [open]);
  return <div ref={wrap} className={styles.popover}>
    {trigger({ 'aria-expanded': open, onClick: () => setOpen(!open) })}
    {open && <div className={styles.menu} data-align={align} data-above={above}
      onClick={event => { if (event.target.closest('button, a')) setOpen(false); }}>{children}</div>}
  </div>;
}
