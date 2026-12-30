import styles from './Button.module.css';

export function Button({ variant = 'primary', type = 'button', children, ...props }) {
  return <button type={type} className={styles[variant]} {...props}>{children}</button>;
}
