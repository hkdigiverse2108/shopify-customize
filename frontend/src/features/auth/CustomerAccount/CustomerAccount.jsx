import { useState } from 'react';
import { LogOut, UserRound } from 'lucide-react';
import { Brand } from '../../../components/common/Brand/Brand';
import { ThemeToggle } from '../../../components/common/ThemeToggle/ThemeToggle';
import { Button } from '../../../components/common/Button/Button';
import styles from './CustomerAccount.module.css';

export function CustomerAccount({user,onLogout}){
  const [error,report]=useState('');
  const [busy,setBusy]=useState(false);
  async function logout(){
    setBusy(true);
    try{await onLogout();}
    catch(err){report(err.message);setBusy(false);}
  }
  return <div className={styles.page}>
    <header><Brand/><ThemeToggle/></header>
    <main>
      <UserRound size={32}/>
      <p>Customer account</p>
      <h1>{user.name}</h1>
      <p>{user.email}</p>
      {error&&<p role="alert">{error}</p>}
      <div className={styles.actions}>
        <Button disabled={busy} variant="secondary" onClick={logout}><LogOut size={16}/>Sign out</Button>
        <a href="#forgot">Reset password</a>
      </div>
    </main>
  </div>;
}
