import { useState } from 'react';
import { useEditor } from '../../../context/EditorContext';
import { authenticate,restoreSession } from '../../../services/auth';
import { Modal } from '../../../components/common/Modal/Modal';
import { Input } from '../../../components/common/Input/Input';
import { Button } from '../../../components/common/Button/Button';
import styles from './SessionDialog.module.css';

export function SessionDialog({user,close}){
  const {notify,documents}=useEditor();
  const [password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  async function submit(e){
    e.preventDefault();setBusy(true);setError('');
    try {
      let current=(await restoreSession()).user;
      if (!current)current=(await authenticate({email:user.email,password},false)).user;
      if(current?.id!==user.id)throw Error('A different account is signed in. Switch back to continue.');
      await documents.refresh();close();notify('Signed in again. Retry your last action.');
    }catch(err){setError(err.message);}
    finally{setBusy(false);}
  }
  return <Modal title="Session expired" close={()=>{if(!busy)close();}}>
    <form onSubmit={submit} className={styles.form}>
      <p>Sign in as {user.email} to keep editing this page. Your changes are still in this tab.</p>
      <Input name="resume" label="Password" type="password" required maxLength={128} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/>
      {error && <span role="alert">{error}</span>}
      <Button type="submit" disabled={busy}>{busy?'Signing in…':'Resume editing'}</Button>
    </form>
  </Modal>;
}
