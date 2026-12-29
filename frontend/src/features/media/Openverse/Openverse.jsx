import { useState } from 'react';
import { Search } from 'lucide-react';
import { Input } from '../../../components/common/Input/Input';
import { Button } from '../../../components/common/Button/Button';
import { Select } from '../../../components/common/Select/Select';
import { useEditor } from '../../../context/EditorContext';
import styles from './Openverse.module.css';

export function Openverse({choose}) {
  const {documents:{api}}=useEditor();
  const [missing,setMissing]=useState(new Set());
  const [q,setQuery]=useState('');
  const [license,setLicense]=useState('cc0');
  const [aspect,setAspect]=useState('');
  const [result,setResult]=useState(null);
  const [working,setWorking]=useState(false);
  const [error,setError]=useState('');
  async function search(page) {
    setWorking(true);
    setError('');
    try {
      const data=await api('openverse','POST',{q:q.trim(),page,license,aspect});
      setMissing(new Set());
      setResult({...data,page});
    } catch(err) {setError(err.message);}
    finally {setWorking(false);}
  }
  return <section className={styles.panel}>
    <form onSubmit={e=>{e.preventDefault();search(1);}}>
      <Input icon={Search} name="openverse" aria-label="Search Openverse" value={q} minLength={2} maxLength={80}
        placeholder="Find openly licensed images" required disabled={working} onChange={e=>{setQuery(e.target.value);setResult(null);}}/>
      <Select label="License" value={license} disabled={working} onChange={v=>{setResult(null);setLicense(v);}}
        options={[['cc0','CC0'],['pdm','Public domain'],['by','CC BY'],['by-sa','CC BY-SA']]}/>
      <Select label="Shape" value={aspect} disabled={working} onChange={v=>{setResult(null);setAspect(v);}}
        options={[['','Any shape'],['wide','Landscape'],['tall','Portrait'],['square','Square']]}/>
      <Button type="submit" disabled={working||q.trim().length<2}>{working?'Searching…':'Search'}</Button>
    </form>
    <p>External images stay on their original host. Check the source and license, then keep the credit with your published page.</p>
    {error && <p role="alert">{error}</p>}
    {result && !result.items.length && <p>No matching images. Try another search.</p>}
    {result && <div className={styles.results}>
      {result.items.map((row,i)=>{
        const credit=row.name+' — '+row.creator+' · '+row.source+' · '+row.license+' · '+row.terms;
        return <article key={row.url+i}>
          {missing.has(row.url) ? <div className={styles.unavailable}>Preview unavailable</div> :
            <img src={row.preview||row.url} referrerPolicy="no-referrer" loading="lazy" alt={row.name}
              onError={()=>setMissing(prev=>new Set(prev).add(row.url))}/>}
          <a target="_blank" rel="noreferrer" href={row.source}>{row.name} · {row.creator}</a>
          <a target="_blank" rel="noreferrer" href={row.terms}>{row.license}</a>
          <button onClick={async()=>{try{await navigator.clipboard.writeText(credit);setError('Credit copied.');}catch{setError(credit);}}}>Copy credit</button>
          {choose && <Button variant="secondary" onClick={()=>choose(row.url,credit)}>Use image</Button>}
        </article>;
      })}
    </div>}
    {result && <footer>
      <Button variant="secondary" onClick={()=>search(result.page-1)} disabled={working||result.page===1}>Previous</Button>
      <span>Page {result.page}</span>
      <Button variant="secondary" onClick={()=>search(result.page+1)} disabled={working||!result.next}>Next</Button>
    </footer>}
  </section>;
}
