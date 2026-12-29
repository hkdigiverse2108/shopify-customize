import { useEffect, useState } from 'react';
import styles from './ValueInput.module.css';

export function ValueInput({label, value, onChange, multiline = false, ...rest}) {
  const [draft,setDraft] = useState(String(value ?? ''));
  useEffect(() => setDraft(String(value ?? '')), [value]);
  const Tag = multiline ? 'textarea' : 'input';
  return <Tag aria-label={label} className={styles.input} value={draft} spellCheck={false}
    onChange={e => setDraft(e.target.value)} onBlur={e => {
      if (e.target.value !== String(value ?? '')) onChange(e.target.value);
    }} onKeyDown={e => {
      if (e.key === 'Enter' && (!multiline || e.ctrlKey || e.metaKey) && !e.nativeEvent.isComposing) {
        e.preventDefault();
        e.currentTarget.blur();
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setDraft(String(value ?? ''));
      }
    }} {...rest} />;
}
