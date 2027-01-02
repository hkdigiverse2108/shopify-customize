// Modified for BlockNest Local Studio on 29 December 2026.
import {
  ExternalLink, FileUp, ClipboardCopy, Store, Sparkles, CloudUpload, Code2, ArrowLeft, Download, ChevronDown, FileText, PanelLeft, PanelRight, Undo2, Redo2, Eye, X
} from 'lucide-react';
import { IconButton } from '../../common/IconButton/IconButton';
import { Popover } from '../../common/Popover/Popover';
import { SaveOptions } from '../SaveOptions/SaveOptions';
import { DeviceBar } from '../../../features/canvas/DeviceBar/DeviceBar';
import { ViewMenu } from '../ViewMenu/ViewMenu';
import { useEditor } from '../../../context/EditorContext';

import styles from './TopBar.module.css';

// Line Awesome by Icons8, MIT. Adapted from the bundled vector library.
function Github({size}){return <svg width={size} height={size} viewBox="0 0 32 32" fill="currentColor"><path d="M 16 4 C 9.371094 4 4 9.371094 4 16 C 4 21.300781 7.4375 25.800781 12.207031 27.386719 C 12.808594 27.496094 13.027344 27.128906 13.027344 26.808594 C 13.027344 26.523438 13.015625 25.769531 13.011719 24.769531 C 9.671875 25.492188 8.96875 23.160156 8.96875 23.160156 C 8.421875 21.773438 7.636719 21.402344 7.636719 21.402344 C 6.546875 20.660156 7.71875 20.675781 7.71875 20.675781 C 8.921875 20.761719 9.554688 21.910156 9.554688 21.910156 C 10.625 23.746094 12.363281 23.214844 13.046875 22.910156 C 13.15625 22.132813 13.46875 21.605469 13.808594 21.304688 C 11.144531 21.003906 8.34375 19.972656 8.34375 15.375 C 8.34375 14.0625 8.8125 12.992188 9.578125 12.152344 C 9.457031 11.851563 9.042969 10.628906 9.695313 8.976563 C 9.695313 8.976563 10.703125 8.65625 12.996094 10.207031 C 13.953125 9.941406 14.980469 9.808594 16 9.804688 C 17.019531 9.808594 18.046875 9.941406 19.003906 10.207031 C 21.296875 8.65625 22.300781 8.976563 22.300781 8.976563 C 22.957031 10.628906 22.546875 11.851563 22.421875 12.152344 C 23.191406 12.992188 23.652344 14.0625 23.652344 15.375 C 23.652344 19.984375 20.847656 20.996094 18.175781 21.296875 C 18.605469 21.664063 18.988281 22.398438 18.988281 23.515625 C 18.988281 25.121094 18.976563 26.414063 18.976563 26.808594 C 18.976563 27.128906 19.191406 27.503906 19.800781 27.386719 C 24.566406 25.796875 28 21.300781 28 16 C 28 9.371094 22.628906 4 16 4 Z"/></svg>;}
export function TopBar() {
  const {openAdmin,browserPreview,building,setTray,documents:{pages}, layout, dirty, draft, page, pageId, openPage, setDialog, preview, canvas } = useEditor();
  return <header className={styles.bar}>
    <div className={styles.group}>
      <a className={styles.brand} href="#editor/index" title="BlockNest home" aria-label="BlockNest home">
        <img src="/mark.svg" alt="" width="26" height="27" /><span>BlockNest</span>
      </a>
      {!preview && <IconButton compact icon={PanelLeft} label="Toggle left panel"
        aria-pressed={layout.small ? layout.drawer === 'left' : layout.left} onClick={() => layout.toggle('left')} />}
      <Popover align="left" trigger={props =>
        <button className={styles.page} aria-label="Switch page" {...props}>
          <span>{page?.title || 'Pages'}</span>{(dirty||draft) && <i className={styles.dirty} title="Unsaved changes" aria-label="Unsaved changes" />}<ChevronDown size={14} />
        </button>}>
        {pages.map(item => <button key={item.id} aria-current={page === item ? 'page' : undefined}
          onClick={() => openPage(item.id)}><FileText size={15} />{[item.group||item.folder,item.title].filter(Boolean).join(' · ')}</button>)}
      </Popover>
    </div>
    <DeviceBar />
    <div className={styles.group}>
      {!preview && <div className={styles.history}>
        <IconButton compact icon={Undo2} disabled={!canvas.history?.undo && !canvas.editing} label="Undo" onClick={() => canvas.dispatch('undo')} />
        <IconButton compact icon={Redo2} disabled={!canvas.history?.redo} label="Redo" onClick={() => canvas.dispatch('redo')} />
      </div>}
      {!preview && <div className={styles.export}>
        <IconButton compact icon={Download} label="Export website" disabled={!page||draft||canvas.phase!=='ready'}
          onClick={()=>setDialog('export')} /></div>}
      {!preview&&<div className={styles.studio}>
        <button type="button" className={styles.upload} aria-label="Upload Code" title="Upload React / MERN or paste a design" disabled={draft||canvas.phase!=='ready'} onClick={()=>setDialog('upload')}><FileUp size={16}/><span>Upload Code</span></button>
        <button type="button" className={styles.prompt} aria-label="AI Prompt" title="Copy the e-commerce prompt for any AI" disabled={draft||canvas.phase!=='ready'} onClick={()=>setDialog('prompt')}><ClipboardCopy size={16}/><span>AI Prompt</span></button>
        <IconButton compact icon={Sparkles} label="AI Generate" disabled={draft||canvas.phase!=='ready'} onClick={()=>setDialog('generate')}/>
        <button className={styles.upload} title="View generated code" aria-label="View generated code" disabled={draft||canvas.phase!=='ready'} onClick={()=>setTray('generated')}><Code2 size={16}/><span>Code</span></button>
      </div>}
      {!preview&&<button type="button" className={styles.store} aria-label="Store admin" title="Open this website’s /admin" disabled={!page||canvas.phase!=='ready'} onClick={()=>openAdmin()}><Store size={17}/><span>Store admin</span></button>}
      {!preview&&<button type="button" className={styles.github} title="GitHub · Add repository and push code" aria-label="GitHub" onClick={()=>setDialog('github')}>
        <Github size={20}/><span>GitHub</span>
      </button>}
      {!preview&&<div className={styles.publish}>
        <button className={styles.push} disabled={draft||!page||canvas.phase!=='ready'} onClick={()=>setDialog('publish')}><CloudUpload size={16}/>Push</button>
      </div>}
      <ViewMenu />
      {!preview && <IconButton compact icon={PanelRight} label="Toggle inspector"
        aria-pressed={layout.small ? layout.drawer === 'right' : layout.right} onClick={() => layout.toggle('right')} />}
      <button type="button" className={styles.browser} onClick={browserPreview} disabled={building||draft||!page||canvas.phase!=='ready'}
       title="Open React site in another tab. Orders and stock changes are real." aria-label="Browser preview">
        <ExternalLink size={16}/><span>{building?'Building…':'Browser preview'}</span>
      </button>
      <button className={styles.preview} onClick={() => openPage(pageId, !preview)}
        disabled={draft||(!preview && canvas.phase !== 'ready')} title={preview ? 'Exit preview' : 'Preview'}
        aria-label={preview ? 'Exit preview' : 'Preview'}>
        {preview ? <X size={16} /> : <Eye size={16} />}<span>{preview ? 'Exit preview' : 'Preview'}</span>
      </button>
      {!preview && <SaveOptions />}
    </div>
  </header>;
}
