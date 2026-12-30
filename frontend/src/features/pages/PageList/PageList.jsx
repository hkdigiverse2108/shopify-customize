import {CompanyManager} from '../CompanyManager/CompanyManager';
import {Building2,ChevronRight,ExternalLink,Store} from 'lucide-react';
import { useState } from 'react';
import { File, Home, Send, Search, FileWarning, Folder, FolderPlus, FilePlus, Ellipsis, Images } from 'lucide-react';
import { Input } from '../../../components/common/Input/Input';
import { Accordion } from '../../../components/common/Accordion/Accordion';
import { useEditor } from '../../../context/EditorContext';
import { folderTree } from '../../../utils/folders';
import { SectionList } from '../../sections/SectionList/SectionList';
import templates from '../pages.json';
import styles from './PageList.module.css';

const icons={index:Home,contact:Send,blank:File,error404:FileWarning};
export function PageList() {
  const {pageId,openPage,canvas,documents:docs,reloadPage,openMedia,openAdmin,browserPreview,building,preview,draft}=useEditor();
  const [manage,show]=useState(false);
  const [search,setSearch]=useState('');
  const [menu,setMenu]=useState('');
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
  const root=folderTree([...own.map(p=>p.folder),...docs.folders.filter(f=>f.area==='pages'&&include(f.folder)).map(f=>f.folder)]);
  const current=docs.page?.folder;
  const priority=['index.html','shop.html','product.html','cart.html','checkout.html'];
  const rank=f=>priority.includes(f)?priority.indexOf(f):priority.length;
  own.sort((a,b)=>rank(a.filename)-rank(b.filename)||a.filename.localeCompare(b.filename));
  function branch(node) {
    return <>
      {[...node.children].sort(([,a],[,b])=>Number(current===b.path)-Number(current===a.path)).map(([name,dir])=><details className={styles.company} data-active={current===dir.path} key={dir.path+'|'+(current||'')} open={!!search||current===dir.path||current?.startsWith(dir.path+'/')||(!current&&node.children.size===1)}>
        <summary title={dir.path}><ChevronRight size={14}/><Building2 size={17}/><span>{name}<small>{current===dir.path?'Active · ':''}{own.filter(p=>p.folder===dir.path).length} pages</small></span></summary>{branch(dir)}
        {current===dir.path&&!search&&<div className={styles.tools}>
          <button disabled={building||draft||canvas.phase!=='ready'} onClick={browserPreview}><ExternalLink size={14}/>{building?'Building…':'Browser preview'}</button>
          <button onClick={()=>openAdmin()}><Store size={14}/>Store admin · /admin</button>
        </div>}</details>)}
      {own.filter(p=>p.folder===node.path).map(p=><div key={p.id}>
        <div className={styles.row}><button title={p.filename} aria-current={pageId===p.id?'page':undefined}
          onClick={()=>openPage(p.id)}><File size={14}/><span>{p.name}<small>{p.filename}</small></span></button>
          <button aria-label={'Options for '+p.name} title="Page actions" onClick={()=>setMenu(menu===p.id?'':p.id)}><Ellipsis size={15}/></button></div>
        {menu===p.id && <div className={styles.menu}>
          <button onClick={()=>openPage(p.id,true)}>View</button>
          {pageId===p.id && <button onClick={reloadPage}>Reload</button>}
          {['Rename','Duplicate','Delete'].map(action=><button key={action} onClick={()=>{setMenu('');docs.manage(action.toLowerCase(),p);}}>{action}</button>)}
        </div>}
      </div>)}
    </>;
  }
  return <>{manage&&<CompanyManager close={()=>show(false)}/>}<div className={styles.list}>
    <button className={styles.manage} onClick={()=>show(true)}><Building2 size={17}/>Super admin<ChevronRight size={15}/></button>
    <div className={styles.search}>
      <Input type="search" icon={Search} name="page-search" aria-label="Search pages and sections" placeholder="Find a company or page"
        maxLength={80} value={search} onChange={e=>setSearch(e.target.value)}/>
    </div>
    <div className={styles.create}>
      <button onClick={()=>docs.manage('new')}><FilePlus size={15}/>New page</button>
      <button aria-label="New folder" title="New folder" onClick={()=>docs.manage('folder')}><FolderPlus size={16}/></button>
      <button aria-label="Media library" title="Media library" onClick={()=>openMedia()}><Images size={16}/></button>
    </div>
    {docs.loading && <p className={styles.empty}>Loading pages…</p>}
    {docs.error && <button onClick={docs.refresh}>Retry loading pages</button>}
    {(own.length>0 || root.children.size>0) && <Accordion key={'companies-'+current} label="Companies" count={root.children.size+(own.some(p=>!p.folder)?1:0)}>{branch(root)}</Accordion>}
    {items.length>0 && <Accordion key={current||"builtin"} initial={!!search||!current} label="Templates" count={items.length}>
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
  </div></>;
}
