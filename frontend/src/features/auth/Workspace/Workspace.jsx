// Modified for BlockNest Store — Stage 1, owner and customer access.
import { useState, useEffect } from 'react';
import { Blocks, FileText, Images, ArrowUpRight, LogOut, CircleCheck } from 'lucide-react';
import { Brand } from '../../../components/common/Brand/Brand';
import { Button } from '../../../components/common/Button/Button';
import { ThemeToggle } from '../../../components/common/ThemeToggle/ThemeToggle';
import { Loader } from '../../../components/common/Loader/Loader';
import { loadCounts } from '../../../services/library';
import styles from './Workspace.module.css';

const collections = [
  { label: 'Pages', icon: FileText },
  { label: 'Reusable blocks', icon: Blocks },
  { label: 'Media files', icon: Images }
];

export function Workspace({ user, onLogout, onExpire }) {
  const [counts, setCounts] = useState(null);
  const [failure, setFailure] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  useEffect(() => {
    document.title = 'Store administration · BlockNest';
    let active = true;
    loadCounts(user.id).then(result => {
      if (active) setCounts(result);
    }).catch(error => {
      if (!active) return;
      if (error.status === 401) onExpire();
      else setFailure(error.message);
    });
    return () => { active = false; };
  }, [user.id, onExpire, attempt]);

  async function logout() {
    setBusy(true);
    setLogoutError('');
    try {
      await onLogout();
    } catch (error) {
      setBusy(false);
      setLogoutError('Could not sign out. ' + error.message);
    }
  }

  return <div className={styles.workspace}>
    <header>
      <Brand />
      <div className={styles.actions}>
        <ThemeToggle />
        <Button variant="secondary" onClick={logout} disabled={busy}>
          <LogOut size={16} />{busy ? 'Signing out…' : 'Sign out'}
        </Button>
      </div>
    </header>
    <main>
      {logoutError && <p className={styles.error} role="alert">{logoutError}</p>}
      <div className={styles.account}>
        <span className={styles.avatar}>{Array.from(user.name)[0].toUpperCase()}</span>
        <div><strong>{user.name}</strong><p>{user.email}</p></div>
      </div>
      <div className={styles.title}>
        <h1>Store administration</h1>
        <div><Button onClick={() => { location.hash = 'editor/index'; }}>Open editor <ArrowUpRight size={17} /></Button></div>
      </div>
      <p className={styles.success}><CircleCheck size={17} /> Store owner · Private editor access</p>
      {failure ? <div role="alert" className={styles.error}>
        <p>{failure}</p>
        <Button variant="secondary" onClick={() => { setFailure(''); setAttempt(attempt + 1); }}>Try again</Button>
      </div> : !counts ? <Loader label="Loading your library…" /> : <>
        <div className={styles.collections}>
          {collections.map(({ label, icon: Icon }, index) =>
            <section key={label}><Icon size={23} /><h2>{label}</h2><b>{counts[index]}</b></section>)}
        </div>
        {counts.every(count => !count) &&
          <p className={styles.empty}>Your library is empty. Saved pages, reusable blocks and media will appear here.</p>}
      </>}
    </main>
  </div>;
}
