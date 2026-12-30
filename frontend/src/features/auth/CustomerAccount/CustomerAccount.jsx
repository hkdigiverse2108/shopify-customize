// Modified for BlockNest Local Studio on 29 December 2026.
import {useEffect} from "react";
import {myOrders} from "../../../services/commerce";
// Modified for BlockNest Store Stage 2 — product catalog.
import { useState } from 'react';
import { LogOut, UserRound } from 'lucide-react';
import { Brand } from '../../../components/common/Brand/Brand';
import { ThemeToggle } from '../../../components/common/ThemeToggle/ThemeToggle';
import { Button } from '../../../components/common/Button/Button';
import styles from './CustomerAccount.module.css';

export function CustomerAccount({user,onLogout}){
  const [error,report]=useState('');
  const [busy,setBusy]=useState(false);
  const [history,set]=useState([]);useEffect(()=>{myOrders().then(v=>set(v.orders)).catch(e=>report(e.message));},[]);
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
      {history.map(o=><p key={o.number}>{o.number} · ₹{o.total/100} · {o.status} · {o.payment}</p>)}
      <p>{user.email}</p>
      {error&&<p role="alert">{error}</p>}
      <div className={styles.actions}>
        <a href="/shop">Browse products</a>
        <Button disabled={busy} variant="secondary" onClick={logout}><LogOut size={16}/>Sign out</Button>
        <a href="#forgot">Reset password</a>
      </div>
    </main>
  </div>;
}
