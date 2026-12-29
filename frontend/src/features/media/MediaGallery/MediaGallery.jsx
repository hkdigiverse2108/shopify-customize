import { useEffect, useRef, useState } from 'react';
import { Folder, FolderPlus, Upload, Search, Images, Pencil, Trash2 } from 'lucide-react';
import { useEditor } from '../../../context/EditorContext';
import { Modal } from '../../../components/common/Modal/Modal';
import { Button } from '../../../components/common/Button/Button';
import { IconButton } from '../../../components/common/IconButton/IconButton';
import { Input } from '../../../components/common/Input/Input';
import { Tabs } from '../../../components/common/Tabs/Tabs';
import { folderTree,validFolder } from '../../../utils/folders';
import { Openverse } from '../Openverse/Openverse';
import styles from './MediaGallery.module.css';

const src=item=>'/api/media/'+item._id+'/content';
const bytes=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(2)+' MB';
const tabs=[{name:'My files'},{name:'Openverse'}];
export function MediaGallery() {
  const {media,browseMedia,closeMedia,documents:docs}=useEditor();
  const {folder,multiple,pick}=media;
  const [tab,setTab]=useState('My files');
  const [rows,setRows]=useState([]);
  const [selected,select]=useState([]);
  const [query,setQuery]=useState('');
  const [busy,setBusy]=useState('Loading images…');
  const [error,setError]=useState('');
  const [action,setAction]=useState('');
  const [draft,setDraft]=useState('');
  const [message,say]=useState('');
  const input=useRef(null);
  const active=rows.find(row=>selected.includes(row._id));
  const tree=folderTree([folder,...rows.map(v=>v.folder),...docs.folders.filter(f=>f.area==='media').map(f=>f.folder)]);
  function go(path) {
    if (busy) return;
    select([]);setQuery('');setAction('');setError('');say('');browseMedia(path);
  }
  async function load() {
    const result=await docs.api('media');
    setRows(result.items);
    select([]);setAction('');
  }
  async function run(label,fn) {
    setBusy(label);setError('');say('');
    try {await fn();}
    catch(err){setError(Object.values(err.fields||{})[0]||err.message);}
    finally {setBusy('');}
  }
  useEffect(()=>{run('Loading images…',load);},[]);
  function upload(files) {
    if (!files.length) return;
    run('Uploading…',async()=>{
      if (files.length>12) throw Error('Upload up to 12 files at a time.');
      const ids=[];
      for (const file of files) {
        if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type) || file.size>5242880 || !file.size) throw Error('Choose a JPEG, PNG, GIF or WebP up to 5 MiB.');
        setBusy('Uploading '+(ids.length+1)+' of '+files.length+'…');
        const body=new FormData();
        body.append('folder',folder);body.append('file',file);
        const item=await docs.api('media','POST',body);
        ids.push(item._id);
        setRows(prev=>[item,...prev]);select(multiple?[...ids]:[item._id]);setQuery('');
      }
      say(ids.length===1?'Image uploaded.':ids.length+' images uploaded.');
    });
  }
  function submit(e) {
    e.preventDefault();
    run('Working…',async()=>{
      if (action==='folder') {
        const path=[folder,draft.trim()].filter(Boolean).join('/');
        if (!draft.trim()||!validFolder(path)) throw Error('Use simple folder names separated by slashes.');
        await docs.api('folders','POST',{folder:path,area:'media'});
        await docs.refresh();go(path);say('Folder created.');
      } else if (action==='rename') {
        const name=draft.trim().replace(/\.webp$/i,'')+'.webp';
        if (!/^[\p{L}\p{N}_ -]{1,95}\.webp$/u.test(name)) throw Error('Use a short filename without punctuation.');
        const row=await docs.api('media/'+active._id,'PATCH',{name,folder:active.folder,revision:active.revision});
        setRows(prev=>prev.map(item=>item._id===row._id?row:item));say('Image renamed.');setQuery('');
      } else {
        for (const item of rows.filter(r=>selected.includes(r._id))) {
          await docs.api('media/'+item._id,'DELETE',{revision:item.revision});
          setRows(prev=>prev.filter(r=>r._id!==item._id));select(ids=>ids.filter(id=>id!==item._id));
        }
        say('Selection deleted.');
      }
      setAction('');
    });
  }
  function choose(url,credit) {
    const result=pick(url,credit);
    if (result===true || result===undefined) closeMedia();
    else setError(result || 'Select an image target first.');
  }
  function folders(node) {
    return [...node.children].map(([name,child])=><div key={child.path}>
      <button title={child.path} aria-current={child.path===folder?'location':undefined} onClick={()=>go(child.path)}><Folder size={14}/>{name}</button>
      {folders(child)}
    </div>);
  }
  const visible=rows.filter(row=>query?row.name.toLowerCase().includes(query.trim().toLowerCase()):row.folder===folder);
  return <Modal title="Media library" wide close={()=>{if(!busy)closeMedia();}}>
    <div className={styles.panel} onKeyDown={e=>{if(e.key==='Escape' && (query||action)){e.preventDefault();setQuery('');setAction('');}}}>
      {!multiple && <Tabs label="Image source" items={tabs} selected={tab} onChange={setTab}/>}
      {tab==='Openverse'?<Openverse choose={pick?choose:null}/>:<>
        <div className={styles.tools}>
          <Input type="search" icon={Search} name="media-search" aria-label="Find images" placeholder="Find images" value={query}
            maxLength={80} onChange={e=>setQuery(e.target.value)}/>
          <IconButton label="New media folder" icon={FolderPlus} disabled={!!busy||!!action} onClick={()=>{setDraft('');setAction('folder');}}/>
          <input hidden ref={input} aria-label="Image files" type="file" accept="image/png,image/jpeg,image/gif,image/webp" multiple
            onChange={e=>{upload([...e.target.files]);e.target.value='';}}/>
          <Button disabled={!!busy||!!action} onClick={()=>input.current.click()}><Upload size={15}/>Upload</Button>
        </div>
        <div className={styles.body}>
          <aside>
            <button aria-current={!folder?'location':undefined} onClick={()=>go('')}><Images size={15}/>All folders</button>
            {folders(tree)}
          </aside>
          <section onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy && !action)upload([...e.dataTransfer.files]);}}>
            <nav><button onClick={()=>go('')}>My files</button>
              {folder.split('/').filter(Boolean).map((part,i,parts)=><button key={i} onClick={()=>go(parts.slice(0,i+1).join('/'))}>/ {part}</button>)}
            </nav>
            <div className={styles.grid}>
              {visible.map(row=><label key={row._id} data-active={selected.includes(row._id)}>
                <img src={src(row)} alt="" loading="lazy"/>
                <input name="selected-media" disabled={!!action||!!busy} type={multiple?'checkbox':'radio'} checked={selected.includes(row._id)} aria-label={row.name}
                  onChange={e=>select(multiple?(e.target.checked?[...selected,row._id]:selected.filter(v=>v!==row._id)):[row._id])}/>
                <strong title={row.name}>{row.name}</strong><span>{bytes(row.bytes)} · {row.width} × {row.height}</span>
              </label>)}
              {!visible.length && !busy && <div className={styles.empty}><Images size={29}/>
                <strong>{query?'No matching images':'Drop images here or choose Upload'}</strong>
                JPEG, PNG, GIF or WebP · up to 5 MiB each</div>}
            </div>
          </section>
        </div>
        {action ? <form className={styles.actions} onSubmit={submit}>
          {action==='delete'?<strong>Delete {selected.length} image(s)? Pages using them will lose the image.</strong>:
            <Input aria-label={action==='folder'?'Folder name':'Image name'} name="asset-name" required maxLength={95}
              placeholder={action==='folder'?'Folder name':'Image name'} value={draft} onChange={e=>setDraft(e.target.value)}/>}
          <Button disabled={!!busy} variant="secondary" onClick={()=>setAction('')}>Cancel</Button>
          <Button disabled={!!busy} type="submit">{action==='delete'?'Delete':action==='rename'?'Rename':'Create folder'}</Button>
        </form>:<div className={styles.actions}>
          <span>{selected.length?selected.length+' selected':visible.length+' images'}</span>
          <IconButton label="Rename image" icon={Pencil} disabled={!!busy||selected.length!==1}
            onClick={()=>{setDraft(active.name);setAction('rename');}}/>
          <IconButton label="Delete images" icon={Trash2} disabled={!!busy||!active} onClick={()=>setAction('delete')}/>
          {pick && <Button disabled={!!busy||!active} onClick={()=>choose(multiple?selected.map(id=>src({_id:id})):src(active))}>
            {multiple?'Add images':'Use image'}</Button>}
        </div>}
      </>}
      {(busy||message) && <span role="status">{busy||message}</span>}
      {error && <p role="alert">{error} <button onClick={()=>run('Loading…',load)}>Refresh library</button></p>}
    </div>
  </Modal>;
}
