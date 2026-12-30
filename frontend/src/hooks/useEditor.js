import { useDraft } from './useDraft';
import { useMedia } from './useMedia';
import { useEditing } from './useEditing';
import { useCallback, useEffect, useState } from 'react';
import { devices } from '../features/canvas/devices';
import { useDocuments } from './useDocuments';
import { contentApi } from '../services/content';
import { useCanvas } from './useCanvas';
import { useLayout } from './useLayout';

export function useEditorState(pageId, preview, routeGuard,owner) {
  const [expired,setExpired]=useState(false);
  const [api]=useState(()=>contentApi(owner,()=>setExpired(true)));
  const layout = useLayout();
  const mediaState=useMedia(pageId,preview);
  const [device, setDevice] = useState(() => {
    if (innerWidth <= 650) return devices[4];
    if (innerWidth <= 850) return devices[3];
    if (innerWidth <= 1030) return devices[2];
    return devices[0];
  });
  const [zoom, setZoom] = useState(0);
  const [percent, setPercent] = useState(100);
  const {tray,setTray,draft,setDraft}=useDraft(pageId,preview);
  const [hidden, setHidden] = useState(false);
  const [toast, setToast] = useState(null);
  const [fullscreen, setFullscreen] = useState(false);
  const notify = useCallback((message, error = false) => setToast({ message, error }), []);
  const [propertyTab, setPropertyTab] = useState('Style');

  function openPage(id, mode = preview) {
    layout.setDrawer('');
    location.hash = (mode ? 'preview/' : 'editor/') + id;
  }
  function inspect(id) {
    canvas.dispatch('inspect', id);
    if (layout.small) layout.setDrawer('');
  }
  function onKey(event) {
    if (event.defaultPrevented || event.isComposing) return;
    const key = event.key.toLowerCase();
    if (editing.dialog || document.querySelector('dialog[open]:not([data-side])')) return;
    const typing = event.target?.closest?.('input,textarea,select,[contenteditable="true"]');
    if (!preview && !typing && !canvas.editing && ['delete','backspace'].includes(key) && canvas.inspection?.movable) {
      event.preventDefault();
      editing.setDialog('delete');
      return;
    }
    if (key === 'escape') {
      if (canvas.editing) { canvas.dispatch('finish', true); return; }
      if (layout.drawer) {
        event.preventDefault();
        layout.setDrawer('');
      }
      else if (preview) openPage(pageId, false);
      else if (layout.floating) layout.setFloating(false);
      else setTray(false);
      return;
    }
    if (!(event.ctrlKey || event.metaKey) || preview || event.altKey) return;
    if (typing && key !== 's') return;
    if (typing && key==='s' && !canvas.editing) event.target.blur();
    if (key==='p' && event.shiftKey) documents.manage('new');
    else if (key === 'l' && event.shiftKey) layout.navigator();
    else if (key === 'e' && !event.shiftKey) setTray(!tray);
    else if (key === 's' && !event.shiftKey) draft?notify('Apply or cancel the source edit first.',true):documents.saveMessage();
    else if (key === 's' && event.shiftKey) editing.setDialog('section');
    else if (key === 'z') canvas.dispatch(event.shiftKey ? 'redo' : 'undo');
    else if (key === 'y') canvas.dispatch('redo');
    else return;
    event.preventDefault();
  }
  function navigate(filename) {
    const folder=canvas.record?.folder;
    const saved=folder!==undefined && documents.pages.find(item=>item.folder===folder && item.filename===filename+'.html');
    const destination=saved || documents.pages.find(item=>item.id===filename && !item._id);
    if (destination) openPage(destination.id,true);
    else notify('No page with this filename was found in the current folder or templates.');
  }
  const canvas = useCanvas(pageId, preview, onKey, notify,api,navigate);
  const editing = useEditing(canvas, pageId, preview, notify, layout, hidden, setHidden, routeGuard,draft);
  const documents=useDocuments(api,canvas,editing,pageId,openPage,notify);
  const {page}=documents;
  const [building,build]=useState(false);
  async function browserPreview(){
    if(building||draft||!page||canvas.phase!=='ready')return;
    const target=window.open('about:blank','_blank');
    if(!target)return notify('Allow pop-ups to open the browser preview.',true);
    target.opener=null;
    target.document.title='Building storefront';
    target.document.body.style.cssText='font:16px system-ui;padding:8vw;color:#282340;background:#f5f4fa';
    target.document.body.textContent='Preparing your React storefront… This preview uses the store’s real inventory and orders.';
    build(true);
    try{
     const {openBrowserPreview}=await import('../services/browserPreview');
     await openBrowserPreview({canvas,page,documents,pageId},target);
     notify('Browser preview ready. Orders update the store and inventory.');
    }catch(e){target.close();notify(e.message,true);}
    finally{build(false);}
  }
  async function openAdmin(section=''){
    const target=window.open('about:blank','_blank');
    if(!target)return notify('Allow pop-ups to open this website’s admin.',true);
    target.opener=null;
    try{
      const {adminUrl}=await api('admin/releases');
      target.location.replace(adminUrl+(section?'#'+section:''));
    }catch(e){target.close();notify(e.message,true);}
  }
  useEffect(() => {
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });
  useEffect(() => {
    const sync = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  useEffect(() => {
    document.title = (preview ? 'Preview · ' : '') + (page?.title || 'Editor') + ' · BlockNest';
    layout.setDrawer('');
    if (preview) layout.setFloating(false);
  }, [page?.title, pageId, preview]);
  useEffect(() => {
    if (canvas.phase !== 'ready') return;
    const changed = canvas.dispatch('hidden', hidden && !preview);
    if (hidden && !preview) notify(changed + ' hidden elements revealed.');
  }, [canvas.phase, canvas.dispatch, hidden, preview, notify]);
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { notify('Fullscreen is unavailable in this browser.', true); }
  }
  function chooseDevice(item) {
    setDevice(item === device ? null : item);
    setZoom(0);
  }
  return {
    ...editing, ...mediaState, openAdmin,browserPreview,building,expired,setExpired,draft,setDraft, documents, pageId, page, preview, layout, canvas, openPage, inspect, tray, setTray, device, chooseDevice,
    percent, setPercent, zoom, setZoom, hidden, setHidden, fullscreen, toggleFullscreen,
    toast, setToast, notify, propertyTab, setPropertyTab
  };
}
