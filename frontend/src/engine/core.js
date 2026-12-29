import { attach } from './session';
import { installDocument } from './document';

export function mount(frame, { fetchPage, onKey }) {
  const listeners = new Set();
  function emit(type, data) { for (const handler of listeners) handler(type, data); }
  let controller, active, destroyed = false;
  function close() {
    controller?.abort();
    active = undefined;
    frame.removeAttribute('srcdoc');
  }
  async function loadPage(id) {
    if (destroyed) return;
    close();
    const next = controller = new AbortController();
    const { signal } = next;
    emit('loading', id);
    const timer = setTimeout(() => {
      if (!signal.aborted) {
        next.abort();
        emit('error', 'The page took too long to respond.');
      }
    }, 18000);
    try {
      const snapshot = await fetchPage(id, signal);
      if (signal.aborted) return;
      const doc = await installDocument(frame, snapshot, signal);
      if (signal.aborted) return;
      emit('record',snapshot._id ? {_id:snapshot._id,revision:snapshot.revision,name:snapshot.name,filename:snapshot.filename,folder:snapshot.folder} : null);
      active = attach(doc, signal, emit, onKey,snapshot);
      active.start();
    } catch (error) {
      if (!signal.aborted) emit('error', error.message || 'Cannot open this page.');
    } finally {
      clearTimeout(timer);
    }
  }
  return {
    loadPage,
    subscribe(handler) { listeners.add(handler); return () => listeners.delete(handler); },
    dispatch(type, data) { return active?.dispatch(type, data); },
    serialize() { return active?.serialize() ?? ''; },
    destroy() { destroyed = true; close(); listeners.clear(); }
  };
}

