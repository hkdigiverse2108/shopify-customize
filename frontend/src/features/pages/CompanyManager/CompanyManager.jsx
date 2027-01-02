import {useState,useEffect} from 'react';
import {Building2,ArrowUpRight} from 'lucide-react';
import {useEditor} from '../../../context/EditorContext';
import {Modal} from '../../../components/common/Modal/Modal';
import {CompanyAccess} from '../CompanyAccess/CompanyAccess';
import styles from './CompanyManager.module.css';

export function CompanyManager({close}){
 const {documents,openPage}=useEditor();
 const [rows,set]=useState([]),[current,pick]=useState(''),[error,fail]=useState(''),[query,search]=useState('');
 useEffect(()=>{
  const ctrl=new AbortController();
  documents.api('admin/companies','GET',undefined,ctrl.signal).then(list=>{
   set(list);
   const active=list.find(row=>row.folder.toLowerCase()===(documents.page?.folder||'').toLowerCase());
   pick((active||list[0])?.id||'');
  }).catch(e=>{if(!ctrl.signal.aborted)fail(e.message);});
  return ()=>ctrl.abort();
 },[]);
 const selected=rows.find(s=>s.id===current);
 const matches=rows.filter(s=>[s.name,s.folder,s.domain].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 return <Modal title="Super admin" wide close={close}>
  {error?<p role="alert">{error}</p>:!selected?<p>Loading your websites…</p>:
   <div className={styles.grid}>
    <aside>
     <strong>Websites · {rows.length}</strong>
     <input type="search" aria-label="Find company" placeholder="Find company" value={query} onChange={e=>search(e.target.value)}/>
     {!matches.length&&<small>No matching website</small>}
     {matches.map(s=><button key={s.id} aria-pressed={s.id===current} onClick={()=>pick(s.id)}>
      <Building2 size={16}/><span>{s.folder||'Default store'}<small>{s.domain||s.name}</small></span>
     </button>)}
    </aside>
    <div className={styles.panel} key={selected.id}>
      <div className={styles.top}>
       <div><b>{selected.folder||'Default store'}</b><small>{selected.name}</small></div>
       {selected.home&&<button onClick={()=>{close();openPage(selected.home,false);}}>Edit site</button>}
       <a href={selected.admin} target="_blank" rel="noopener noreferrer">Store admin <ArrowUpRight size={13}/></a>
      </div>
      <CompanyAccess call={data=>documents.api('admin/companies/'+selected.id,data?'POST':'GET',data)}
        onChange={data=>set(all=>all.map(s=>s.id===data.id?{...s,domain:data.domain,admin:data.admin}:s))}/>
    </div>
   </div>}
 </Modal>;
}
