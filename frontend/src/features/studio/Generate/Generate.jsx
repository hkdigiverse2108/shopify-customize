import {useState,useEffect} from 'react';
import {useEditor} from '../../../context/EditorContext';
import {Modal} from '../../../components/common/Modal/Modal';
import {Button} from '../../../components/common/Button/Button';
import {Input} from '../../../components/common/Input/Input';
import {accept,propose} from '../../../services/generate';
import styles from './Generate.module.css';

export default function Generate({close}){
 const ctx=useEditor(),{documents,canvas}=ctx;
 const [brand,theme]=useState(null);
 const [base]=useState(()=>canvas.dispatch('source'));
 const [mode,set]=useState('edit'),[prompt,edit]=useState(''),[folder,name]=useState('Store');
 const [status,report]=useState(null),[error,fail]=useState(''),[busy,wait]=useState(false);
 const [pages,save]=useState([]),[selected,view]=useState(0),[created,done]=useState(null);
 useEffect(()=>{documents.api('admin/projects').then(report).catch(e=>fail(e.message));},[documents.api]);
 async function run(fn){wait(true);fail('');try{await fn();}catch(e){fail(e.message);}finally{wait(false);}}
 return <Modal title="AI Generate" wide close={()=>!busy&&close()}>
  <div className={styles.generate}>
   {!created?<><div className={styles.tabs}>
    {['edit','site'].map(key=><button key={key} disabled={busy} aria-pressed={key===mode} onClick={()=>{set(key);save([]);view(0);}}>
      {key==='site'?'New website':'Edit current page'}</button>)}
   </div>
   {mode==='site'?<Input name="sitefolder" label="New website folder" value={folder} maxLength={48} onChange={e=>name(e.target.value)}/>:
   <p>Shares a short outline of this page and your prompt with the configured provider. Your catalog and settings stay separate.</p>}
   <textarea rows={4} aria-label="Design brief" maxLength={4000} disabled={busy} value={prompt} onChange={e=>{edit(e.target.value);save([]);view(0);}}
    placeholder={mode==='site'?'A shampoo store with a homepage, products, cart and checkout':'Make the header blue and add a reviews section'}/>
   {status&&!status.enabled&&<p>AI is off. Set a server-side OpenAI key or configure local Ollama, then restart the backend.</p>}
   <Button disabled={busy||!status?.enabled||prompt.trim().length<3} onClick={()=>run(async()=>{
     view(0);save(await propose(ctx,base,mode,prompt,theme));
   })}>{busy?'Working…':'Generate preview'}</Button>
   {!!pages.length&&<>
     <div className={styles.tabs}>{pages.map((p,i)=><button key={p.filename} aria-pressed={i===selected} onClick={()=>view(i)}>{p.filename}</button>)}</div>
     <iframe sandbox="" title="AI design preview" srcDoc={pages[selected].html}/>
     {mode==='site'&&brand&&<p style={{padding:12,color:brand.ink,background:brand.surface}}><strong>{brand.name}</strong> · Protected /admin · {brand.type} <span style={{color:brand.accent}}>Orders and inventory</span></p>}
     <p>Static preview · Product widgets connect to your published catalog in the editor. Nothing is live until Push.</p>
     <Button disabled={busy||(mode==='site'&&!folder.trim())} onClick={()=>run(async()=>{
       const row=await accept(ctx,base,mode,pages,folder.trim(),brand);
       if(mode==='site')done(row);else{ctx.notify('Applied. Undo to restore the previous design.');close();}
     })}>{mode==='site'?'Accept and create pages':'Accept changes'}</Button>
   </>}</>:<>
    <strong>Added {pages.length} private pages to {folder}.</strong>
    <Button onClick={()=>{close();ctx.openPage(created.first,false);}}>Open homepage</Button>
    <Button variant="secondary" disabled={busy} onClick={()=>run(async()=>{
       await documents.api('admin/projects/undo','POST',{id:created.id});await documents.refresh();done(null);
    })}>Undo site creation</Button>
   </>}
   {error&&<span role="alert">{error}</span>}
  </div>
 </Modal>;
}
