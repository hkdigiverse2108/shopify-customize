import styles from './Input.module.css';

export function Input({ label, icon: Icon, error, hint, name, children, ...props }) {
  const helpId = name + '-help';
  return (
    <div className={styles.field}>
      {label && <label htmlFor={name}>{label}</label>}
      <div className={styles.box} data-invalid={!!error}>
        {Icon && <Icon size={18} strokeWidth={1.8} aria-hidden="true" />}
        <input name={name} id={name} aria-invalid={!!error}
          aria-describedby={error || hint ? helpId : undefined} {...props} />
        {children}
      </div>
      {(error || hint) && <p id={helpId} className={error ? styles.error : styles.hint}>{error || hint}</p>}
    </div>
  );
}
