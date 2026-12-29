import { useState } from 'react';
import { KeyRound, Mail } from 'lucide-react';
import { Brand } from '../../../components/common/Brand/Brand';
import { Input } from '../../../components/common/Input/Input';
import { Button } from '../../../components/common/Button/Button';
import { requestReset,setPassword } from '../../../services/auth';
import styles from './Recovery.module.css';

export function Recovery({mode,token}){
  const request=mode==='forgot',setup=mode==='setup';
  const [done,finish]=useState(false);
  const [error,report]=useState('');
  const [busy,setBusy]=useState(false);
  const invalid=!request&&!/^[\w-]{43}$/.test(token||'');
  const title=request?'Forgot password?':setup?'Set up store owner':'Reset password';
  async function submit(event){
    event.preventDefault();
    if(busy||invalid)return;
    const data=new FormData(event.currentTarget);
    report('');
    setBusy(true);
    try{
      if(request)await requestReset(data.get('email').trim());
      else{
        const password=data.get('password');
        if(!password.trim()||password.length<12)throw Error('Use at least 12 characters, including a non-space character.');
        if(password!==data.get('confirm'))throw Error('Passwords do not match.');
        await setPassword(token,password,setup);
        history.replaceState({},'','/');
        try{localStorage.setItem('blocknest.change',String(Date.now()));}catch{}
      }
      finish(true);
    }catch(err){report(err.message);}
    finally{setBusy(false);}
  }
  return <main className={styles.screen}>
    <section className={styles.card}>
      <Brand />
      <h1>{done?(request?'Check your inbox':'Password saved'):title}</h1>
      {done?<p role="status">{request?'If the address is registered, a private link will be sent. It expires in 15 minutes.':'Sign in with your new password to continue.'}</p>:
        invalid?<p role="alert">Invalid link. Request another one.</p>:
        <form onSubmit={submit}>
          {request?<Input name="email" label="Account email" icon={Mail} type="email" maxLength={254} autoComplete="email" required/>:<>
            <p>{setup?'This account controls the store and page editor. ':''}Choose a unique password with at least 12 characters.</p>
            <Input name="password" label="New password" icon={KeyRound} type="password" autoComplete="new-password" minLength={12} maxLength={128} required/>
            <Input name="confirm" label="Confirm password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required/>
          </>}
          {error&&<p role="alert">{error}</p>}
          <Button type="submit" disabled={busy}>{busy?'Please wait…':request?'Send reset link':'Save password'}</Button>
        </form>}
      <a href="/">Return to sign in</a>
    </section>
  </main>;
}
