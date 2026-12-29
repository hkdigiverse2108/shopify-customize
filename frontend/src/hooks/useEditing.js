import { useEffect, useLayoutEffect, useRef, useState } from 'react';

export function useEditing(canvas, pageId, preview, notify, layout, hidden, setHidden, routeGuard,draft) {
  const [designer, setDesigner] = useState(false);
  const [dialog, setDialog] = useState(null);
  const dirty = !!(canvas.history?.dirty || canvas.editing);
  const { dispatch } = canvas;

  const pending = useRef(null);
  const allowed = useRef(null);
  useLayoutEffect(() => {
    if (!dirty && !draft) return;
    const warn = event => {
      event.preventDefault();
      event.returnValue = true;
    };
    // The shell checks this before setting its route, including on back and forward.
    routeGuard.current = event => {
      const target = new URL(event.newURL).hash.split('?')[0];
      if(draft && !allowed.current){
        window.history.replaceState({},'',event.oldURL);
        notify('Apply or cancel the source edit before leaving.',true);
        return true;
      }
      if (['#editor/' + pageId, '#preview/' + pageId].includes(target)) return false;
      if (allowed.current === target) {
        allowed.current = null;
        return false;
      }
      window.history.replaceState({}, '', event.oldURL);
      pending.current = target;
      setDialog('discard');
      return true;
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      routeGuard.current = null;
    };
  }, [dirty, pageId, routeGuard,draft,notify]);

  function discard() {
    setDialog(null);
    if (pending.current === null) canvas.reload();
    else {
      allowed.current = pending.current;
      location.hash = pending.current;
    }
    pending.current = null;
  }

  useEffect(() => {
    if (canvas.phase === 'ready' && !preview) dispatch('designer', designer);
  }, [canvas.phase, dispatch, designer, preview]);
  useEffect(() => {
    if (hidden && canvas.revealOff) setHidden(false);
  }, [canvas.revealOff, setHidden]);
  useEffect(() => { allowed.current=null; setDialog(null); }, [pageId, preview]);

  function insert(item, position) {
    const where = position || (item.type === 'Sections' ? 'end' : 'after');
    if (dispatch('insert', { item, position: where })) {
      setDialog(null);
      layout.setDrawer('');
      return true;
    }
    return false;
  }
  function reloadPage() {
    if(draft)return notify('Apply or cancel the source edit before reloading.',true);
    if (!dirty) return canvas.reload();
    pending.current = null;
    setDialog('discard');
  }
  function allowPage(id) {
    allowed.current='#editor/'+id;
    location.hash=allowed.current;
  }
  return { designer, setDesigner, dialog, setDialog, dirty, insert, reloadPage, discard, allowPage };
}
