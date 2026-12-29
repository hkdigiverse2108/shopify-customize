// Modified for BlockNest Store — Stage 1, owner and customer access.
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useSession } from '../hooks/useSession';
import { AuthScreen } from '../features/auth/AuthScreen/AuthScreen';
import { Recovery } from '../features/auth/Recovery/Recovery';
import { CustomerAccount } from '../features/auth/CustomerAccount/CustomerAccount';
import { Workspace } from '../features/auth/Workspace/Workspace';
import { Loader } from '../components/common/Loader/Loader';
import { Button } from '../components/common/Button/Button';
import styles from './App.module.css';

const Editor = lazy(() => import('../features/canvas/Editor/Editor'));

export function App() {
  const routeGuard = useRef(null);
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const change = event => {
      if (!routeGuard.current?.(event)) setHash(location.hash);
    };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  const route = /^#(editor|preview)\/([a-z0-9-]+)(?:\?media=[^#]*)?$/.exec(hash);
  const session = useSession();
  const admin=location.pathname==='/admin'||location.pathname.startsWith('/admin/');
  const recovery=/^#(forgot|setup|reset)(?:=(.*))?$/.exec(hash);
  const redirect=session.user?.role==='owner' && !admin && !recovery;
  useEffect(()=>{
    if(redirect) location.replace('/admin'+(route?hash:''));
  },[redirect,hash]);
  if(recovery)return <Recovery key={hash} mode={recovery[1]} token={recovery[2]} />;
  if (session.pending || session.error) {
    return <main className={styles.state}>
      {session.pending ? <Loader label="Opening BlockNest…" /> : <>
        <p role="alert">{session.error}</p>
        <Button variant="secondary" onClick={session.reload}>Try again</Button>
      </>}
    </main>;
  }
  if (!session.user) return <AuthScreen onSuccess={session.change} notice={session.notice} />;
  if(session.user.role!=='owner')return <CustomerAccount user={session.user} onLogout={session.logout}/>;
  if(!admin)return <Loader label="Opening owner area…" />;
  if (route) return (
    <Suspense fallback={<main className={styles.state}><Loader label="Opening editor…" /></main>}>
      <Editor key={session.user.id} user={session.user} routeGuard={routeGuard} pageId={route[2]} preview={route[1] === 'preview'} />
    </Suspense>
  );
  return <Workspace user={session.user} onLogout={session.logout} onExpire={session.expire} />;
}
