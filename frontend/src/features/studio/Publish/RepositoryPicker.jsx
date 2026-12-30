import {useState} from 'react';
import {GitBranch,FolderGit2,Plus,Link2} from 'lucide-react';
import {Button} from '../../../components/common/Button/Button';
import {Input} from '../../../components/common/Input/Input';
import styles from './Publish.module.css';

export function RepositoryPicker({github,call,run,refresh,repos,repo,choose,branch,select,info,reset}){
 const [url,setUrl]=useState(''),[mode,change]=useState('add'),[name,write]=useState('');
 function switchMode(value){change(value);write('');}
 async function load(opts){
   const data=await call('/repos',opts);
   choose(data);
   reset();
   switchMode('add');
   setUrl('');
 }
 const existing=<div className={styles.inline}>
     <Input label="GitHub repository URL or owner/repo" name="repoUrl" placeholder="https://github.com/owner/store" value={url} onChange={e=>{setUrl(e.target.value);if(repo)choose(null);}}/>
     <Button variant="secondary" disabled={!github.login||!url.trim()} onClick={()=>run(()=>load({add:url.trim()}),'Checking repository…')}>Add repository</Button>
   </div>;
 if(!github.login)return <>
  <div className={styles.setup}>
   <b>Connect your GitHub account</b>
   {github.configured&&<Button onClick={()=>{
      const popup=window.open('about:blank','_blank');
      run(async()=>{
        if(!popup)throw Error('Allow pop-ups to connect GitHub.');
        try{const data=await call('/connect',{});popup.opener=null;popup.location=data.url;}
        catch(e){popup.close();throw e;}
      });
   }}>Connect GitHub</Button>}
   {github.terminal?<ol className={styles.steps}>
    <li><a href="https://github.com/settings/personal-access-tokens/new" rel="noopener noreferrer" target="_blank">Create a fine-grained token ↗</a> for your repository with <strong>Contents → Read and write</strong>.</li>
    <li>Run <code>connect-github.bat</code> or <code>npm run github</code> in your project folder. Enter your BlockNest email and paste the token only into the terminal.</li>
    <li>Click Refresh to enable Add repository.</li>
   </ol>:
   !github.configured&&<p>Configure the GitHub App in the backend environment or start BlockNest with start.bat for local token setup.</p>}
   {github.configured&&<p>After authorizing, return to this window and click Refresh.</p>}
   <Button variant="secondary" onClick={()=>run(refresh)}>Refresh</Button>
 </div>
  {existing}
 </>;
 return <>
   <div className={styles.row}>
    <strong className={styles.user}><span/> {github.login}</strong>
    <button type="button" onClick={()=>run(refresh)}>Refresh</button>
    <button type="button" onClick={()=>run(async()=>{
     await call('/disconnect',{});choose(null);reset();await refresh();
    })}>Disconnect</button>
   </div>
   <div className={styles.mode}>
    <button aria-pressed={mode==='add'} onClick={()=>switchMode('add')}><Link2 size={15}/> Existing repository</button>
    <button aria-pressed={mode==='create'} onClick={()=>switchMode('create')}><Plus size={15}/> New repository</button>
   </div>
   {mode==='create'?<>
    <div className={styles.inline}><Input label="Private repository name" name="newRepository" value={name} onChange={e=>write(e.target.value)}/>
     <Button variant="secondary" disabled={!name.trim()} onClick={()=>run(async()=>{
      const row=await call('/repos',{name:name.trim()});await load({repo:row.repo});
     },'Creating private repository…')}>Create private repo</Button></div>
    <small>Requires permission to create repositories. You can also connect an existing one.</small>
   </>:existing}
   <div className={styles.pair}>
    <label><span><FolderGit2 size={16}/> Repository</span>
     <select aria-label="Repository" value={repo} onChange={e=>{const id=e.target.value;choose(null);if(id)run(()=>load({repo:id}),'Reading branches…');}}>
       <option value="">Choose a repository</option>
       {[...new Set([repo,...repos,...github.repos])].filter(Boolean).map(r=><option key={r}>{r}</option>)}
     </select></label>
    <label><span><GitBranch size={16}/> Branch</span>
      <select aria-label="Branch" value={branch} disabled={!repo} onChange={e=>select(e.target.value)}>
       {!repo&&<option value="">Choose a branch</option>}
       {[...new Set([branch,...(info?.branches||[])])].filter(Boolean).map(b=><option key={b}>{b}</option>)}
      </select></label>
   </div>
   {repo&&<div className={styles.row}>
    <small>{info.private?'Private':'Public'} · {info.empty?'The first push initializes this empty repository.':branch===github.production?'Also builds your local site.':'Only this branch will change.'}</small>
    {!info.empty&&<button onClick={()=>switchMode('branch')}>+ New branch</button>}
   </div>}
   {mode==='branch'&&repo&&<div className={styles.inline}>
     <Input label={'New branch from '+branch} name="newBranch" value={name} onChange={e=>write(e.target.value)}/>
     <Button variant="secondary" disabled={!name.trim()} onClick={()=>run(()=>load({repo,from:branch,branch:name.trim()}),'Creating branch…')}>Create branch</Button>
   </div>}
 </>;
}
