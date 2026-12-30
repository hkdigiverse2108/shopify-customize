// Modified for BlockNest GitHub Studio on 30 December 2026.
import {useEffect,useState} from 'react';
import {GitBranch,Monitor,ExternalLink,History,FileCode2} from 'lucide-react';
import {Modal} from '../../../components/common/Modal/Modal';
import {Button} from '../../../components/common/Button/Button';
import {Input} from '../../../components/common/Input/Input';
import {useEditor} from '../../../context/EditorContext';
import {project,releaseFiles,releases} from '../../../services/project';
import {RepositoryPicker} from './RepositoryPicker';
import styles from './Publish.module.css';

export default function Publish({close,initialGitHub}){
 const ctx=useEditor();
 const call=(path,body)=>releases(ctx.documents,path,body);
 const [remote,destination]=useState(initialGitHub),[status,set]=useState(),[repos,list]=useState([]);
 const [error,fail]=useState(''),[busy,wait]=useState(''),[message,edit]=useState('Update storefront');
 const [info,pick]=useState(null),[branch,select]=useState(''),[review,stage]=useState();
 const [all,include]=useState(Boolean(ctx.page?.folder)),[done,show]=useState();
 const repo=remote?info?.repo||'':'';
 function reset(){stage(null);show(null);fail('');}
 function choose(data){pick(data);select(data?.branch||'');reset();}
 async function run(fn,label='Connecting…'){
   fail('');wait(label);show(null);
   try{await fn();}catch(e){fail(e.message);if(e.status===409)stage(null);}finally{wait('');}
 }
 async function refresh(){
   const r=await call();set(r);
   if(r.github.login!==status?.github.login)choose(null);
   if(r.github.login){
    try{list((await call('/repos',{})).repos);}catch(e){list([]);if(remote)fail(e.message);}
   }else list([]);
 }
 useEffect(()=>{ctx.canvas.dispatch('finish');run(refresh);},[]);
 async function preview(){
   const files=await releaseFiles(await project(ctx,new AbortController().signal,all));
   const data=await call('/build',{files,message,repo,branch});
   stage({...data,files});
 }
 async function push(){
   const r=await call('/build',{files:review.files,message,repo,branch,push:true,baseSha:review.baseSha,reviewId:review.reviewId});
   stage(null);
   show({sha:r.sha,url:r.sha?'https://github.com/'+repo+'/commit/'+r.sha:'',text:r.localError||
    (remote?'Pushed to '+repo+' · '+branch:'Your local site is live.')});
   if(r.rows)set({...r,github:status.github});
   else if(r.localError)set(await call());
 }
 return <Modal wide title={remote?'Push to GitHub':'Push website'} close={()=>!busy&&close()}>
  <section className={styles.panel}>
    <fieldset disabled={!!busy}>
     <div className={styles.tabs}>
       <button aria-pressed={remote} onClick={()=>{destination(true);reset();}}><GitBranch size={17}/> GitHub</button>
       <button aria-pressed={!remote} onClick={()=>{destination(false);reset();}}><Monitor size={17}/> Local server</button>
     </div>
     {status&&!review&&<>
      {remote?<RepositoryPicker {...{github:status.github,call,run,refresh,repos,repo,choose,branch,select,info,reset}}/>:
       <div className={styles.row}><a href={status.adminUrl} target="_blank" rel="noopener noreferrer">Store admin ↗</a><b>{status.active?'Published locally':'No published release'}</b>
        {status.active&&<a href={status.url} target="_blank" rel="noopener noreferrer">{status.url} ↗</a>}
        {status.previous&&<Button variant="secondary" onClick={()=>run(async()=>{await call('/rollback',{});await refresh();},'Restoring…')}>Roll back</Button>}
       </div>}
      {(!remote||repo)&&<>
       <Input name="message" label={remote?'Commit message':'Release message'} maxLength={160} value={message} onChange={e=>edit(e.target.value)}/>
       <label className={styles.check}><input type="checkbox" checked={all} onChange={e=>include(e.target.checked)}/> Include other saved pages in {ctx.page?.folder||'the root folder'}</label>
       <p>{remote?'Only the generated blocknest/ folder will change. Keep your own files outside it.':'Publishing replaces the entire local site after a successful build.'} Save your draft separately. Each page folder has its own store and admin login.</p>
       <Button disabled={!message.trim()||remote&&!branch||!!ctx.draft||ctx.canvas.phase!=='ready'} onClick={()=>run(preview,'Preparing React and Express files…')}>Review changes</Button>
      </>}
     </>}
     {!status&&!busy&&<Button onClick={()=>run(refresh)}>Retry connection</Button>}
     {review&&<>
      <strong className={styles.title}><FileCode2 size={18}/>{remote?repo+' / '+branch:'Local server'} · {message}</strong>
      {remote&&<p>Destination is blocknest/ in a {info.private?'private':'public'} repository. {info.empty?'GitHub will receive a README commit before the website commit.':''}</p>}
      <details open className={styles.files}><summary>{review.changed.length} changed · {review.deleted.length} removed</summary>
       {review.changed.map(f=><div key={f}>+ {f}</div>)}{review.deleted.map(f=><div className={styles.remove} key={f}>− {f}</div>)}</details>
      {remote&&!review.changed.length&&!review.deleted.length?<p>This branch already has the generated files.</p>:
       <Button onClick={()=>run(push,remote?'Sending the reviewed files to GitHub…':'Building…')}>Push {remote?'to GitHub':'locally'}</Button>}
      <Button variant="secondary" onClick={reset}>Cancel review</Button>
     </>}
    </fieldset>
    {busy&&<span role="status">{busy}</span>}
    {done&&<div className={styles.result} role="status"><b>{done.text}</b>{done.url&&<a target="_blank" rel="noopener noreferrer" href={done.url}>View commit {done.sha.slice(0,7)} <ExternalLink size={14}/></a>}</div>}
    {error&&<p role="alert">{error}</p>}
    {!remote&&status?.rows?.length>0&&<details className={styles.logs}><summary><History size={15}/> Local builds</summary>{status.rows.map(r=><details key={r._id}><summary>{r.state} · {r.message} · {new Date(r.createdAt).toLocaleString()}</summary>{r.log} {r.sha}</details>)}</details>}
  </section>
 </Modal>;
}
