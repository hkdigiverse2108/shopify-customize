import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { IconButton } from '../IconButton/IconButton';
import styles from './ThemeToggle.module.css';

export function ThemeToggle() {
  const root = document.documentElement;
  const [dark, setDark] = useState(root.dataset.theme === 'dark');

  function toggle() {
    window.applyBlockNestTheme(dark ? 'light' : 'dark');
    setDark(!dark);
    try {
      localStorage.setItem('blocknest.theme', root.dataset.theme);
    } catch { /* Private browsing can disable storage. */ }
  }
  return <span className={styles.toggle}>
    <IconButton icon={dark ? Sun : Moon} onClick={toggle}
      label={dark ? 'Switch to light mode' : 'Switch to dark mode'} />
  </span>;
}
