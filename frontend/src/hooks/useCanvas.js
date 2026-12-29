import { useCallback, useEffect, useRef, useState } from 'react';
import { mount } from '../engine/core';
import { getPage } from '../services/content';

const initial = { phase: 'loading', inspection: null, tree: null, geometry: {} };

export function useCanvas(pageId, preview, onKey, notify,api,navigate) {
  const adopted=useRef(null);
  function adopt(record) {
    if (record._id!==pageId) adopted.current=record._id;
    setState(prev=>({...prev,record}));
  }
  const frame = useRef(null);
  const engine = useRef(null);
  const handlers = useRef({});
  handlers.current = { onKey, preview, notify, navigate };
  const [state, setState] = useState(initial);
  const dispatch = useCallback((...args) => engine.current?.dispatch(...args), []);
  const serialize = useCallback(() => engine.current?.serialize() || '', []);
  const reload = useCallback(() => engine.current?.loadPage(pageId), [pageId]);

  useEffect(() => {
    const canvas = mount(frame.current, { fetchPage: (id,signal)=>getPage(api,id,signal,handlers.current.preview), onKey: e => handlers.current.onKey(e) });
    engine.current = canvas;
    const unsubscribe = canvas.subscribe((type, value) => {
      switch (type) {
        case 'loading': return setState(initial);
        case 'error': return setState({ ...initial, phase: 'error', error: value });
        case 'ready':
          canvas.dispatch('preview', handlers.current.preview);
          return setState(last => ({ ...last, phase: 'ready', title: value }));
        case 'revealOff': return setState(last => ({ ...last, revealOff: (last.revealOff || 0) + 1 }));
        case 'notice': return handlers.current.notify(value);
        case 'navigate': return handlers.current.navigate(value);
        default: setState(last => ({ ...last, [type]: value }));
      }
    });
    return () => { unsubscribe(); canvas.destroy(); engine.current = null; };
  }, []);
  useEffect(() => {
    if (adopted.current!==pageId) reload();
    adopted.current=null;
  }, [reload]);
  useEffect(() => { dispatch('preview', preview); }, [dispatch, preview]);

  return { ...state, frame, dispatch, serialize, reload, adopt };
}
