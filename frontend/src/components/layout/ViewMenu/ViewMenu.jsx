// Modified for BlockNest Local Studio on 29 December 2026.
import {
  Ellipsis, LogOut, Store, RefreshCw, Maximize, Minimize, EyeOff, ExternalLink, Sun, Moon, Layers, Download, Hand, MonitorCog, Undo2, Redo2
} from 'lucide-react';
import { useState } from 'react';
import { useEditor } from '../../../context/EditorContext';
import { IconButton } from '../../common/IconButton/IconButton';
import { Popover } from '../../common/Popover/Popover';
import styles from './ViewMenu.module.css';

export function ViewMenu() {
  const { browserPreview,building,openAdmin,signOut,layout, page, draft, setDialog, openMedia, pageId, preview, hidden, setHidden, fullscreen, toggleFullscreen, canvas, designer, setDesigner, dirty, reloadPage } = useEditor();
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('blocknest.theme') || 'auto'; } catch { return 'auto'; }
  });
  function changeTheme(value) {
    setTheme(value);
    window.applyBlockNestTheme(value);
    try { localStorage.setItem('blocknest.theme', value); } catch {}
  }
  return <Popover trigger={props =>
    <IconButton compact icon={Ellipsis} label="View options" {...props} />}>
    <button onClick={signOut}><LogOut size={16}/>Sign out</button>
    <button onClick={reloadPage}><RefreshCw size={16} />Reload page</button>
    {!dirty && <a href={'#preview/' + pageId} target="_blank" rel="noopener noreferrer">
      <ExternalLink size={16} />Open preview in new tab</a>}
    <button disabled={building||draft} onClick={browserPreview}><ExternalLink size={16}/>Browser preview · real orders</button>
    <button onClick={toggleFullscreen}>{fullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
      {fullscreen ? 'Exit fullscreen' : 'Fullscreen'}</button>
    {!preview && <>
      <button onClick={()=>openAdmin()}><Store size={16}/>Store admin</button>
      <button onClick={()=>setDialog('github')}>GitHub · Add repository</button>
      <button disabled={draft} onClick={()=>setDialog('upload')}>Upload Code</button>
      <button disabled={draft} onClick={()=>setDialog('prompt')}>Copy AI prompt</button>
      <button disabled={draft} onClick={()=>setDialog('generate')}>AI Generate</button>
      <button disabled={draft} onClick={()=>setDialog('publish')}>Push website</button>
      <button aria-pressed={hidden} onClick={() => setHidden(!hidden)}><EyeOff size={16} />Show hidden elements</button>
      <button onClick={layout.navigator}><Layers size={16} />Navigator <small>Ctrl ⇧ L</small></button>
      <hr />
      <button onClick={() => canvas.dispatch('undo')} disabled={!canvas.history?.undo && !canvas.editing}><Undo2 size={16} />Undo<small>Ctrl Z</small></button>
      <button onClick={() => canvas.dispatch('redo')} disabled={!canvas.history?.redo}><Redo2 size={16} />Redo<small>Ctrl Y</small></button>
      <button aria-pressed={designer} onClick={() => setDesigner(!designer)}><Hand size={16} />Designer mode</button>
      <button onClick={()=>openMedia()}><Layers size={16}/>Media library</button>
      <button disabled={!page||draft||canvas.phase!=='ready'} onClick={()=>setDialog('export')}><Download size={16} />Download ZIP</button>
    </>}
    <hr />
    <p className={styles.label}>Editor theme</p>
    {[['light', Sun], ['dark', Moon], ['auto', MonitorCog]].map(([name, Icon]) =>
      <button key={name} aria-pressed={theme === name} onClick={() => changeTheme(name)}>
        <Icon size={16} />{name === 'auto' ? 'System' : name === 'dark' ? 'Dark' : 'Light'}
      </button>)}
  </Popover>;
}
