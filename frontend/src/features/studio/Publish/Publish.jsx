// Modified for BlockNest GitHub Studio on 30 December 2026.
import {useEffect,useState} from 'react';
import {GitBranch,Monitor,Globe,ExternalLink,History,FileCode2,Copy,Check} from 'lucide-react';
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
 const [dest,setDest]=useState(initialGitHub?'github':'local'),[status,set]=useState(),[repos,list]=useState([]);
 const remote=dest==='github',isPublic=dest==='public';
 const [copiedUrl,setCopiedUrl]=useState(false);
 const [error,fail]=useState(''),[busy,wait]=useState(''),[message,edit]=useState('Update storefront');
 const [info,pick]=useState(null),[branch,select]=useState(''),[review,stage]=useState();
 const [all,include]=useState(Boolean(ctx.page?.folder)),[done,show]=useState();
 const repo=remote?info?.repo||'':'';
 const repoKey='bn_repo_'+(ctx.page?.folder||'root');
 const branchKey='bn_branch_'+(ctx.page?.folder||'root');
 function reset(){stage(null);show(null);fail('');}
 function choose(data){
   let savedBranch='';
   try{savedBranch=localStorage.getItem(branchKey)||'';}catch{}
   const nextBranch=savedBranch&&data?.branches?.includes(savedBranch)?savedBranch:(data?.branch||'');
   pick(data);select(nextBranch);reset();
   if(data?.repo)try{localStorage.setItem(repoKey,data.repo);}catch{}
   if(nextBranch)try{localStorage.setItem(branchKey,nextBranch);}catch{}
 }
 function chooseBranch(next){
   select(next);
   if(next)try{localStorage.setItem(branchKey,next);}catch{}
 }
 async function run(fn,label='Connecting…'){
   fail('');wait(label);show(null);
   try{await fn();}catch(e){fail(e.message);if(e.status===409)stage(null);}finally{wait('');}
 }
 async function refresh(){
   const r=await call();set(r);
   if(r.github.login!==status?.github.login)choose(null);
   if(r.github.login){
    try{
      const listed=(await call('/repos',{})).repos;
      list(listed);
      let savedRepo='';
      try{savedRepo=localStorage.getItem(repoKey)||'';}catch{}
      const allRepos=[...new Set([...listed,...(r.github.repos||[])])];
      if(!info&&savedRepo&&allRepos.includes(savedRepo)){
        const loaded=await call('/repos',{repo:savedRepo});
        choose(loaded);
      }
    }catch(e){list([]);if(remote)fail(e.message);}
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
   if(r.rows)set({...r,github:status.github,tunnel:status.tunnel});
   else if(r.localError)set(await call());
 }
 async function quickPush(){
   const files=await releaseFiles(await project(ctx,new AbortController().signal,all));
   const data=await call('/build',{files,message,repo,branch});
   if(remote&&!data.changed.length&&!data.deleted.length){
     show({sha:'',url:'',text:'Already up to date on '+repo+' · '+branch+'.'});
     return;
   }
   const r=await call('/build',{files,message,repo,branch,push:true,baseSha:data.baseSha,reviewId:data.reviewId});
   stage(null);
   show({sha:r.sha,url:r.sha?'https://github.com/'+repo+'/commit/'+r.sha:'',text:r.localError||
    (remote?'Pushed to '+repo+' · '+branch:'Your local site is live.')});
   if(r.rows)set({...r,github:status.github,tunnel:status.tunnel});
   else if(r.localError)set(await call());
 }
 async function buildAndShare(rebuild=false){
   if(rebuild||!status?.active){
     const files=await releaseFiles(await project(ctx,new AbortController().signal,all));
     const prep=await call('/build',{files,message:message||'Update storefront',repo:'',branch:''});
     await call('/build',{files,message:message||'Update storefront',repo:'',branch:'',push:true,baseSha:prep.baseSha,reviewId:prep.reviewId});
   }
   await call('/tunnel',{});
   await refresh();
 }
 async function stopPublic(){
   await ctx.documents.api('admin/releases/tunnel','DELETE');
   await refresh();
 }
 return <Modal wide title={remote?'Push to GitHub':isPublic?'Public link':'Push website'} close={()=>!busy&&close()}>
  <section className={styles.panel}>
    <fieldset disabled={!!busy}>
     <div className={styles.tabs}>
       <button aria-pressed={dest==='github'} onClick={()=>{setDest('github');reset();}}><GitBranch size={17}/> GitHub</button>
       <button aria-pressed={dest==='local'} onClick={()=>{setDest('local');reset();}}><Monitor size={17}/> Local server</button>
       <button aria-pressed={dest==='public'} onClick={()=>{setDest('public');reset();}}><Globe size={17}/> Public link</button>
     </div>
     {status&&!review&&<>
      {remote?<RepositoryPicker {...{github:status.github,call,run,refresh,repos,repo,choose,branch,select:chooseBranch,info,reset}}/>:
       isPublic?<>
        <label className={styles.check}><input type="checkbox" checked={all} onChange={e=>include(e.target.checked)}/> Include other saved pages in {ctx.page?.folder||'the root folder'}</label>
        {status.tunnel?.url?<>
          <div className={styles.result} role="status">
            <b>Live Public URL ({ctx.page?.folder||'Root site'})</b>
            <a href={status.tunnel.url} target="_blank" rel="noopener noreferrer">{status.tunnel.url} <ExternalLink size={14}/></a>
            <a href={status.tunnel.adminUrl} target="_blank" rel="noopener noreferrer">Public Store admin <ExternalLink size={14}/></a>
          </div>
          <div className={styles.row}>
            <Button variant="secondary" onClick={async()=>{await navigator.clipboard.writeText(status.tunnel.url);setCopiedUrl(true);setTimeout(()=>setCopiedUrl(false),2000);}}>
              {copiedUrl?<Check size={14}/>:<Copy size={14}/>}{copiedUrl?'Copied':'Copy public link'}
            </Button>
            <Button onClick={()=>run(()=>buildAndShare(true),'Rebuilding site…')}>Rebuild &amp; Update</Button>
            <Button variant="secondary" onClick={()=>run(stopPublic,'Stopping public link…')}>Stop link</Button>
          </div>
        </>:<>
          <p>Build this company’s website and generate an instant public HTTPS link (accessible outside localhost).</p>
          <Button disabled={!!ctx.draft||ctx.canvas.phase!=='ready'} onClick={()=>run(()=>buildAndShare(!status.active),'Building & creating public link…')}>
            {status.active?'Generate Public Link':'Build & Generate Public Link'}
          </Button>
        </>}
       </>:
       <div className={styles.row}><a href={status.adminUrl} target="_blank" rel="noopener noreferrer">Store admin ↗</a><b>{status.active?'Published locally':'No published release'}</b>
        {status.active&&<a href={status.url} target="_blank" rel="noopener noreferrer">{status.url} ↗</a>}
        {status.previous&&<Button variant="secondary" onClick={()=>run(async()=>{await call('/rollback',{});await refresh();},'Restoring…')}>Roll back</Button>}
       </div>}
      {!isPublic&&(!remote||repo)&&<>
       <Input name="message" label={remote?'Commit message':'Release message'} maxLength={160} value={message} onChange={e=>edit(e.target.value)}/>
       <label className={styles.check}><input type="checkbox" checked={all} onChange={e=>include(e.target.checked)}/> Include other saved pages in {ctx.page?.folder||'the root folder'}</label>
       <p>{remote?'Only the generated blocknest/ folder will change. Keep your own files outside it.':'Publishing replaces the entire local site after a successful build.'} Save your draft separately. Each page folder has its own store and admin login.</p>
       <div className={styles.row}>
         <Button disabled={!message.trim()||remote&&!branch||!!ctx.draft||ctx.canvas.phase!=='ready'} onClick={()=>run(quickPush,remote?'Pushing to GitHub…':'Publishing locally…')}>Push {remote?'to GitHub':'locally'}</Button>
         <Button variant="secondary" disabled={!message.trim()||remote&&!branch||!!ctx.draft||ctx.canvas.phase!=='ready'} onClick={()=>run(preview,'Preparing React and Express files…')}>Review changes</Button>
       </div>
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
