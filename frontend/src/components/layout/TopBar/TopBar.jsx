import {
  ArrowLeft, Download, ChevronDown, FileText, PanelLeft, PanelRight, Undo2, Redo2, Eye, X
} from 'lucide-react';
import { IconButton } from '../../common/IconButton/IconButton';
import { Popover } from '../../common/Popover/Popover';
import { SaveOptions } from '../SaveOptions/SaveOptions';
import { DeviceBar } from '../../../features/canvas/DeviceBar/DeviceBar';
import { ViewMenu } from '../ViewMenu/ViewMenu';
import { useEditor } from '../../../context/EditorContext';

import styles from './TopBar.module.css';

export function TopBar() {
  const { documents:{pages}, layout, dirty, draft, page, pageId, openPage, setDialog, preview, canvas } = useEditor();
  return <header className={styles.bar}>
    <div className={styles.group}>
      <a className={styles.brand} href="#workspace" title="Back to workspace" aria-label="Back to workspace">
        <ArrowLeft size={15} /><img src="/mark.svg" alt="" width="26" height="27" /><span>BlockNest</span>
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
      <ViewMenu />
      {!preview && <IconButton compact icon={PanelRight} label="Toggle inspector"
        aria-pressed={layout.small ? layout.drawer === 'right' : layout.right} onClick={() => layout.toggle('right')} />}
      <button className={styles.preview} onClick={() => openPage(pageId, !preview)}
        disabled={draft||(!preview && canvas.phase !== 'ready')} title={preview ? 'Exit preview' : 'Preview'}
        aria-label={preview ? 'Exit preview' : 'Preview'}>
        {preview ? <X size={16} /> : <Eye size={16} />}<span>{preview ? 'Exit preview' : 'Preview'}</span>
      </button>
      {!preview && <SaveOptions />}
    </div>
  </header>;
}
