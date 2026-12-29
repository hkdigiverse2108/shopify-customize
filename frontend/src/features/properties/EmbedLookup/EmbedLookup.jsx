import { useState } from 'react';
import { lookupEmbed } from '../../../services/tools';
import { useEditor } from '../../../context/EditorContext';
import { Button } from '../../../components/common/Button/Button';
import styles from './EmbedLookup.module.css';

export function EmbedLookup({provider,url}){
  const {documents:{api}}=useEditor();
  const [info,setInfo]=useState(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  async function load(){
    setBusy(true);setError('');
    try{setInfo(await lookupEmbed(api,provider,url));}
    catch(err){setError(err.message);}
    finally{setBusy(false);}
  }
  return <div className={styles.box}>
    <Button variant="secondary" onClick={load} disabled={busy}>{busy?'Loading…':'Check embed details'}</Button>
    {error && <span role="alert">{error}</span>}
    {info && <div><b>{info.title}</b><p>{[info.provider,info.author].filter(Boolean).join(' · ')}</p></div>}
  </div>;
}
