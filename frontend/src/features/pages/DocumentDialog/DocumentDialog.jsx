import { useState } from 'react';
import { useEditor } from '../../../context/EditorContext';
import { Modal } from '../../../components/common/Modal/Modal';
import { Input } from '../../../components/common/Input/Input';
import { Select } from '../../../components/common/Select/Select';
import { Button } from '../../../components/common/Button/Button';
import { validFolder,validName } from '../../../utils/folders';
import styles from './DocumentDialog.module.css';

const labels={new:'New page',saveAs:'Save as new page',duplicate:'Duplicate page',reuse:'Save as reusable',folder:'New folder'};
const verbs={new:'Create page',saveAs:'Save page',duplicate:'Duplicate',reuse:'Save reusable',folder:'Create folder',rename:'Save changes',delete:'Delete'};
const slug=name=>name.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,80).replace(/^-|-$/g,'')||'page';

export function DocumentDialog() {
  const {documents:docs,page,canvas,dirty,pageId}=useEditor();
  const {action,item,error}=docs.task;
  const type=item?.kind||'page';
  const copying=action==='duplicate';
  const reuse=action==='reuse' || item?.kind;
  const folderOnly=action==='folder';
  const removing=action==='delete';
  const source=action==='saveAs'?page:item;
  const title=labels[action] || (removing?'Delete ':'Rename ')+type+(removing?'?':'');
  const isCopy=copying || (action==='saveAs' && source?._id);
  const initialName=source?.name||source?.title||'';
  const [name,setName]=useState(isCopy?initialName.slice(0,95)+' copy':initialName);
  const [folder,setFolder]=useState(source?.folder||(action==='new'?page?.folder:'')||'');
  const [file,setFile]=useState(copying?item.filename.slice(0,-5).slice(0,75)+'-copy.html':action==='saveAs'?'':source?.filename||'');
  const [template,setTemplate]=useState('blank');
  const [kind,setKind]=useState(['section','header','footer','main','nav'].includes(canvas.inspection?.tag)?'section':'block');
  const [issue,setIssue]=useState('');
  function submit(e) {
    e.preventDefault();
    setIssue('');
    if (removing) return docs.submit({});
    if (!folderOnly && !validName(name)) return setIssue('Choose a name without slashes or angle brackets.');
    if (reuse) return docs.submit({name:name.trim(),...(action==='reuse'?{kind}:{})});
    if (!validFolder(folder) || (folderOnly && !folder)) return setIssue('Enter up to six folder names, such as Store/Summer.');
    if (folderOnly) return docs.submit({folder});
    let filename=(file.trim() || slug(name)).toLowerCase();
    if (!filename.endsWith('.html')) filename+='.html';
    if (!/^[a-z0-9][a-z0-9_-]{0,79}\.html$/.test(filename)) return setIssue('Use letters, digits, hyphens or underscores and an .html extension.');
    docs.submit({name:name.trim(),filename,folder,...(action==='new'?{template}:{})});
  }
  const options=docs.pages.map(p=>[p.id,p._id ? 'Saved · '+[p.folder,p.filename].filter(Boolean).join('/') : [p.group,p.title].filter(Boolean).join(' · ')]);
  const folders=[...new Set([...docs.pages.map(p=>p.folder),...docs.folders.filter(f=>f.area==='pages').map(f=>f.folder)].filter(Boolean))];
  return <Modal title={title} close={docs.close}>
    <form className={styles.form} onSubmit={submit}>
      {removing ? <p>Delete “{item.name}” permanently? {dirty && pageId===item._id && 'Your unsaved edits will also be lost.'}</p> : <>
        {action==='new' && <label>Start with<Select label="Page template" options={options} value={template} onChange={setTemplate}/></label>}
        {action==='reuse' && <label>Save selection as<Select label="Reusable type" value={kind} options={[['block','Block'],['section','Section']]} onChange={setKind}/></label>}
        {!folderOnly && <Input label={reuse?'Reusable name':'Page name'} name="document-name" required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/>}
        {!reuse && !folderOnly && <Input label="Filename" name="page-file" placeholder={slug(name)+'.html'} maxLength={85} value={file} onChange={e=>setFile(e.target.value)}/>}
        {!reuse && <Input label="Folder" name="folder" list="folder-list" maxLength={200} required={folderOnly} value={folder}
          placeholder={folderOnly?'Store/Summer':'Root'} onChange={e=>setFolder(e.target.value)} hint="Separate nested folders with a slash."/>}
        <datalist id="folder-list">{folders.map(f=><option key={f}>{f}</option>)}</datalist>
        {copying && <p>Copies the last saved version. The original page stays in place.</p>}
        {action==='saveAs' && <p>Creates an independent page you can also use as a starter.</p>}
      </>}
      {(issue||error) && <p role="alert">{issue||error}</p>}
      <footer data-danger={removing}>
        <Button variant="secondary" onClick={docs.close} disabled={docs.saving}>Cancel</Button>
        <Button type="submit" disabled={docs.saving}>{docs.saving?'Working…':verbs[action]}</Button>
      </footer>
    </form>
  </Modal>;
}
