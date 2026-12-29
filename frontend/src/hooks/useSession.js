import { useEffect, useState, useCallback } from 'react';
import { restoreSession, signOut } from '../services/auth';

const initial = { pending: true, user: null };

export function useSession() {
  const [state, setState] = useState(initial);
  const [attempt, setAttempt] = useState(0);

  const accept = useCallback(user => {
    if (!user || !/^#(editor|preview)\//.test(location.hash)) window.history.replaceState({}, '', '/');
    setState({ user });
  }, []);

  const expire = useCallback(() => {
    setState({ notice: 'Your session expired. Please sign in again.' });
  }, []);

  const reload = useCallback(() => {
    setState(initial);
    setAttempt(value => value + 1);
  }, []);

  useEffect(() => {
    let active = true;
    restoreSession().then(({ user }) => {
      if (active) {
        if (user) setState({ user });
        else setState({});
      }
    }).catch(error => {
      if (active) setState(error.status === 401 ? {} : { error: error.message });
    });
    return () => { active = false; };
  }, [attempt, accept]);

  useEffect(() => {
    const onRestore = event => { if (event.persisted) reload(); };
    const sync = event => { if (event.key === 'blocknest.change') reload(); };
    window.addEventListener('pageshow', onRestore);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('pageshow', onRestore);
      window.removeEventListener('storage', sync);
    };
  }, [reload]);

  function change(user) {
    accept(user);
    try { localStorage.setItem('blocknest.change', String(Date.now())); } catch {}
  }

  async function logout() {
    await signOut();
    change(null);
  }

  return { ...state, reload, change, logout, expire };
}
