import styles from './IconButton.module.css';

export function IconButton({ label, icon: Icon, plain = false, compact = false, ...props }) {
  return (
    <button type="button" title={label} aria-label={label}
      className={compact ? styles.compact : plain ? styles.plain : styles.outline} {...props}>
      <Icon size={compact ? 17 : 18} strokeWidth={1.85} aria-hidden="true" />
    </button>
  );
}
