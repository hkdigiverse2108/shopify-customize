import { useEffect, useState } from 'react';
import { Brand } from '../../../components/common/Brand/Brand';
import { ThemeToggle } from '../../../components/common/ThemeToggle/ThemeToggle';
import { AuthForm } from '../AuthForm/AuthForm';
import { CanvasArtwork } from '../CanvasArtwork/CanvasArtwork';
import styles from './AuthScreen.module.css';

const isRegister = () => window.location.hash === '#register';

export function AuthScreen({ onSuccess, notice }) {
  const [registering, setRegistering] = useState(isRegister);
  useEffect(() => {
    const change = () => setRegistering(isRegister());
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  useEffect(() => {
    document.title = (registering ? 'Create account' : 'Sign in') + ' · BlockNest';
  }, [registering]);

  return <main className={styles.screen}>
    <div className={styles.left}>
      <header><Brand /><ThemeToggle /></header>
      <div className={styles.form}>
        <AuthForm key={String(registering)} registering={registering} onSuccess={onSuccess}
          notice={registering ? '' : notice} />
      </div>
    </div>
    <CanvasArtwork />
  </main>;
}
