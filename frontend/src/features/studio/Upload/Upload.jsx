// Modified for GitHub Studio on 30 December 2026.
import {useState} from 'react';
import {FileUp,ClipboardList} from 'lucide-react';
import {Button} from '../../../components/common/Button/Button';
import {Modal} from '../../../components/common/Modal/Modal';
import {useEditor} from '../../../context/EditorContext';
import {declared,importFiles} from '../../../services/imports';
import {readUpload,defaultEntry,serverFile,clientModule} from '../../../services/sourceArchive';
import {discoverWebsite,designFile} from '../../../services/websiteImport';
import {WebsiteReview} from './WebsiteReview';
import {PromptImport} from './PromptImport';
import styles from './Upload.module.css';

export default function Upload({close,initialPrompt}){
 const ctx=useEditor(),[files,set]=useState([]),[busy,wait]=useState(false),[error,fail]=useState('');
 const [entry,pick]=useState(''),[props,edit]=useState('{}'),[mode,select]=useState('auto'),[markup,save]=useState('');
 const [skipped,ignore]=useState([]),[prompt,switchTo]=useState(Boolean(initialPrompt)),[json,paste]=useState(''),[file,inspect]=useState('');
 const [website,setWebsite]=useState(null),[review,reviewSite]=useState(false);
 const scripts=files.filter(f=>clientModule(f.path));
 const current=files.find(f=>f.path===file);
 async function choose(f){
   pick(f?.path||'');save('');
   if(!f){select('auto');return;}
   edit(JSON.stringify(declared(f.source),null,2));
   const {literalJsx}=await import('../../../services/staticJsx');
   try{save(literalJsx(f.source));select('static');}catch{select('sandbox');}
 }
 async function run(fn){
   fail('');wait(true);try{await fn();}catch(e){fail(e.message);}finally{wait(false);}
 }
 async function upload(list){
   set([]);pick('');ignore([]);inspect('');setWebsite(null);reviewSite(false);
   const selected=await readUpload(list);
   const design=designFile(selected.files);
   const site=await discoverWebsite(selected,list[0].name,ctx.documents.api);
   if(site){
    setWebsite(site);
    if(design||list.some(f=>/\.zip$/i.test(f.name))||site.pages.length>1)reviewSite(true);
   }
   if(design){paste(design.source);return;}
   const initial=defaultEntry(selected.files);
   await choose(initial);
   if(!initial&&!selected.files.some(f=>/\.(html?|css)$/i.test(f.path)))select('source');
   set(selected.files);ignore(selected.skipped);inspect(initial?.path||selected.files[0].path);
 }
 return <Modal wide title={prompt?"E-commerce AI prompt":"Upload Code"} close={()=>!busy&&close()}>
   <div className={styles.box}>
    <div className={styles.tabs}>
     <button aria-pressed={!prompt} disabled={busy} onClick={()=>{switchTo(false);fail('');}}><FileUp size={16}/> React / MERN</button>
     <button aria-pressed={prompt} disabled={busy} onClick={()=>{switchTo(true);fail('');}}><ClipboardList size={16}/> AI prompt &amp; JSON</button>
    </div>
    {prompt?<PromptImport initial={json} {...{run,busy,close}}/>:review&&website?
     <WebsiteReview data={website} {...{run,busy,close}} back={()=>{reviewSite(false);fail('');}}/>:<>
     <label className={styles.drop}>Choose a project ZIP or source files
      <input type="file" multiple accept=".zip,.html,.htm,.css,.jsx,.tsx,.js,.ts,.mjs,.cjs,.json" disabled={busy} onChange={e=>{const list=[...e.target.files];e.target.value='';if(list.length)run(()=>upload(list));}}/>
      <small>ZIP websites open in a new folder. Up to 24 JPEG, PNG, GIF or WebP images · 180 source files · 512 KiB each · 4 MiB combined · ZIP up to 32 MiB</small>
     </label>
     <p>Use frontend/ and backend/ folders in a MERN ZIP. Server files are available in Code and included under imports/ when you push. BlockNest runs the generated store API. Uploaded server modules are never executed.</p>
     {website&&<Button variant="secondary" onClick={()=>reviewSite(true)}>Import as website · {website.pages.length} detected pages</Button>}
     {files.length>0&&<>
      {scripts.length>0&&<label>React component or browser entry<select value={entry} disabled={busy} onChange={e=>{const f=scripts.find(f=>f.path===e.target.value);inspect(f.path);run(()=>choose(f));}}>
       {scripts.map(f=><option key={f.path}>{f.path}</option>)}</select></label>}
      <label>Import mode<select value={mode} onChange={e=>select(e.target.value)}>
       {!entry&&<option value="auto">Editable HTML and CSS</option>}
       {!!markup&&<option value="static">Editable JSX · convert static elements to blocks</option>}
       {!!entry&&<option value="sandbox">Custom Block · run in sandbox, edit props</option>}
       <option value="source">Keep source files only · no visual changes</option>
      </select></label>
      {mode==='sandbox'&&<><label>Declared props · JSON<textarea rows={3} value={props} onChange={e=>edit(e.target.value)}/></label>
       <small>React, React DOM, relative modules and imported CSS are supported. Other packages and network requests are unavailable in the sandbox.</small></>}
      <details><summary>Review {files.length} source files · {files.filter(f=>serverFile(f.path)).length} server files · {skipped.length} skipped</summary>
       <select aria-label="Imported file" value={file} onChange={e=>inspect(e.target.value)}>{files.map(f=><option key={f.path}>{f.path}</option>)}</select>
       <pre>{current?.source}</pre>{skipped.length>0&&<small>Excluded dependencies, credentials, assets or unsupported files · {skipped.slice(0,15).join(', ')}</small>}
      </details>
      <Button disabled={busy} onClick={()=>run(async()=>{await importFiles(ctx,files,entry,props,mode,markup);close();ctx.notify('Imported. Save your page to keep these changes.');})}>{mode==='source'?'Attach source files':'Add to page'}</Button>
     </>}
    </>}
    {busy&&<small role="status">Checking files…</small>}
    {error&&<span role="alert">{error}</span>}
   </div>
 </Modal>;
}
