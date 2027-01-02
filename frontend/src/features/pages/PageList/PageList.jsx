import { useEffect, useState } from 'react';
import { File, Home, Send, Search, FileWarning, Folder, FolderPlus, FilePlus, Ellipsis, Images, Store, KeyRound, Trash2 } from 'lucide-react';
import { Input } from '../../../components/common/Input/Input';
import { Button } from '../../../components/common/Button/Button';
import { Modal } from '../../../components/common/Modal/Modal';
import { Accordion } from '../../../components/common/Accordion/Accordion';
import { useEditor } from '../../../context/EditorContext';
import { folderTree } from '../../../utils/folders';
import { SectionList } from '../../sections/SectionList/SectionList';
import { ClientAccessDialog } from './ClientAccessDialog';
import templates from '../pages.json';
import styles from './PageList.module.css';

const icons={index:Home,contact:Send,blank:File,error404:FileWarning};
export function PageList() {
  const {pageId,openPage,canvas,documents:docs,reloadPage,openMedia,openAdmin,notify}=useEditor();
  const [search,setSearch]=useState('');
  const [menu,setMenu]=useState(null);
  const [access,setAccess]=useState(null);
  const [deleting,setDeleting]=useState(null);
  const [deleteBusy,setDeleteBusy]=useState(false);
  useEffect(()=>{
    if(!menu)return;
    const close=()=>setMenu(null);
    const onKey=e=>{if(e.key==='Escape')close();};
    window.addEventListener('click',close);
    window.addEventListener('keydown',onKey);
    return ()=>{window.removeEventListener('click',close);window.removeEventListener('keydown',onKey);};
  },[menu]);
  const include=value=>value.toLowerCase().includes(search.trim().toLowerCase());
  const items=templates.filter(item=>include([item.group,item.title,item.id].join(' ')));
  const groups=[...new Set(items.map(item=>item.group).filter(Boolean))];
  function templateButton(item) {
    const Icon=icons[item.id]||File;
    return <button key={item.id} aria-current={pageId===item.id?'page':undefined}
      onClick={()=>openPage(item.id)}><Icon size={16}/>{item.title}</button>;
  }
  const parts=canvas.tree?.children.filter(child=>['header','footer','main','nav','section'].includes(child.tag)&&include(child.name))||[];
  const own=docs.pages.filter(p=>p._id && include([p.name,p.filename,p.folder].join(' ')));
  async function confirmDeleteFolder(){
    if(!deleting)return;
    const {dirPath,name,folderPages}=deleting;
    setDeleteBusy(true);
    try{
      await docs.api('admin/projects/folder','DELETE',{folder:dirPath});
      await docs.refresh();
      setDeleting(null);
      if(folderPages.some(p=>p.id===pageId))openPage('index',false);
      notify?.(`Deleted folder ${name}.`);
    }catch(e){
      notify?.(e.message||'Could not delete folder.',true);
    }finally{
      setDeleteBusy(false);
    }
  }
  const root=folderTree([...own.map(p=>p.folder),...docs.folders.filter(f=>f.area==='pages'&&include(f.folder)).map(f=>f.folder)]);
  function branch(node, topLevel=false) {
    return <>
      {[...node.children].map(([name,dir])=>{
        const folderPages=own.filter(p=>p.folder===dir.path||p.folder.startsWith(dir.path+'/'));
        const firstPage=folderPages[0];
        const active=folderPages.some(p=>p.id===pageId);
        if(topLevel){
          return <div className={styles.company} data-active={active} key={dir.path}>
            <details open>
              <summary>
                <Folder size={14}/><span className={styles.companyName} title={name}>{name}</span>
                <button type="button" className={styles.delFolderBtn} title={'Delete folder '+name} aria-label={'Delete folder '+name}
                  onClick={e=>{e.preventDefault();e.stopPropagation();setDeleting({dirPath:dir.path,name,folderPages});}}>
                  <Trash2 size={13}/>
                </button>
              </summary>
              {firstPage&&<div className={styles.companyBtns}>
                <button type="button" className={styles.adminBtn} title={'Assign client login for '+name}
                  onClick={e=>{e.preventDefault();e.stopPropagation();setAccess({company:name,pageId:firstPage.id});}}>
                  <KeyRound size={12}/>Access
                </button>
                <button type="button" className={styles.adminBtn} title={'Open Store admin for '+name}
                  onClick={e=>{e.preventDefault();e.stopPropagation();openAdmin('',firstPage.id);}}>
                  <Store size={12}/>Store admin
                </button>
              </div>}
              {branch(dir,false)}
            </details>
          </div>;
        }
        return <details className={styles.folder} key={dir.path} open>
          <summary><Folder size={14}/>{name}</summary>{branch(dir,false)}
        </details>;
      })}
      {own.filter(p=>p.folder===node.path).map(p=><div key={p.id}>
        <div className={styles.row}><button title={p.filename} aria-current={pageId===p.id?'page':undefined}
          onClick={()=>openPage(p.id)}><File size={14}/><span>{p.name}</span></button>
          <button aria-label={'Options for '+p.name} title="Page actions" onClick={e=>{
            e.stopPropagation();
            if(menu?.page.id===p.id){setMenu(null);return;}
            const r=e.currentTarget.getBoundingClientRect();
            setMenu({page:p,left:r.right+8,top:Math.max(8,Math.min(r.top,window.innerHeight-160))});
          }}><Ellipsis size={15}/></button></div>
      </div>)}
    </>;
  }
  return <>
  <div className={styles.list}>
    <div className={styles.search}>
      <Input type="search" icon={Search} name="page-search" aria-label="Search pages and sections" placeholder="Search pages and sections"
        maxLength={80} value={search} onChange={e=>setSearch(e.target.value)}/>
    </div>
    <div className={styles.create}>
      <button onClick={()=>docs.manage('new')}><FilePlus size={15}/>New page</button>
      <button aria-label="New folder" title="New folder" onClick={()=>docs.manage('folder')}><FolderPlus size={16}/></button>
      <button aria-label="Media library" title="Media library" onClick={()=>openMedia()}><Images size={16}/></button>
    </div>
    {docs.loading && <p className={styles.empty}>Loading pages…</p>}
    {docs.error && <button onClick={docs.refresh}>Retry loading pages</button>}
    {(own.length>0 || root.children.size>0) && <Accordion label="My pages" count={own.length}>{branch(root,true)}</Accordion>}
    {items.length>0 && <Accordion label="Templates" count={items.length}>
      {items.filter(item=>!item.group).map(templateButton)}
      {groups.length>0 && <details className={styles.folder} open={!!search || items.some(t=>t.group && t.id===pageId)}>
        <summary><Folder size={14}/>More templates</summary>
        {groups.map(group=><details key={group} className={styles.folder}
          open={!!search || items.some(t=>t.group===group && t.id===pageId)}>
          <summary><Folder size={14}/>{group}</summary>
          {items.filter(item=>item.group===group).map(templateButton)}
        </details>)}
      </details>}
    </Accordion>}
    {parts.length>0 && <Accordion label="Page sections" count={parts.length}><SectionList items={parts}/></Accordion>}
    {!parts.length && !items.length && !own.length && <p className={styles.empty}>No pages or sections found.</p>}
  </div>
    {menu && <div className={styles.menu} style={{top:menu.top,left:menu.left}} onClick={e=>e.stopPropagation()}>
      <button onClick={()=>{const p=menu.page;setMenu(null);openPage(p.id,true);}}>View</button>
      {pageId===menu.page.id && <button onClick={()=>{setMenu(null);reloadPage();}}>Reload</button>}
      {['Rename','Duplicate','Delete'].map(action=><button key={action} onClick={()=>{const p=menu.page;setMenu(null);docs.manage(action.toLowerCase(),p);}}>{action}</button>)}
    </div>}
    {access && <ClientAccessDialog company={access.company} pageId={access.pageId} close={()=>setAccess(null)} />}
    {deleting && <Modal title={`Delete "${deleting.name}"`} close={()=>!deleteBusy&&setDeleting(null)}>
      <div style={{display:'grid',gap:'18px'}}>
        <p style={{margin:0,color:'var(--subtle)',lineHeight:1.5}}>
          Are you sure you want to delete <strong>{deleting.name}</strong> and all <strong>{deleting.folderPages.length}</strong> {deleting.folderPages.length===1?'page':'pages'} inside it? This cannot be undone.
        </p>
        <div style={{display:'flex',gap:'10px',justifyContent:'flex-end'}}>
          <Button variant="secondary" disabled={deleteBusy} onClick={()=>setDeleting(null)}>Cancel</Button>
          <Button disabled={deleteBusy} style={{background:'#dc2626',borderColor:'#dc2626',color:'#fff'}} onClick={confirmDeleteFolder}>{deleteBusy?'Deleting…':'Delete folder'}</Button>
        </div>
      </div>
    </Modal>}
  </>;
}
