// Modified for BlockNest Local Studio on 29 December 2026.
// Modified for BlockNest Store Stage 2 — product catalog.
import { connectStore } from '../services/storefront';
import catalogCss from '../features/store/Shop/catalog.css?raw';
import { documentModel } from './design';
import { sourceCommands } from './source';
import { persistence } from './storage';
import { createStyles } from './properties/styles';
import { propertyCommands } from './properties';
import { renderers } from './properties/renderers';
import { previewBehavior } from './properties/preview';
import { createSelection } from './selection';
import { hiddenElements } from './inspect';
import { readDocument, previewLink } from './document';
import { createHistory } from './undo';
import { inlineEditor } from './inline';
import { pointerGestures } from './dnd';
import { makeNode } from './fragments';
import { actions } from './actions';
import { canEdit } from './matching';

// Per-project cart for a reversible, read-only canvas walkthrough.
const baskets=new Map();
export function attach(doc, signal, emit, onKey, snapshot) {
  const model=documentModel(doc,snapshot?.design);
  const selection = createSelection(doc, emit, signal);
  const hidden = hiddenElements(doc);
  const history = createHistory(emit);
  const sheet = createStyles(doc);
  const render = renderers(doc,signal,emit);
  const behavior = previewBehavior(doc,signal,emit);
  const storage = persistence(doc,selection,history,sheet,hidden,commit,snapshot);
  const source=sourceCommands(doc,selection,history,sheet,hidden,commit);
  const properties = propertyCommands(doc,selection,commit,sheet);
  let preview = false, designer = false, previewSource = '';
  const observer = new MutationObserver(() => {
    if (preview) return;
    if (!editor.active) selection.rebuild();
    else selection.schedule();
  });
  function update(node) {
    sheet.update();
    model.read();
    render();
    observer.takeRecords();
    selection.rebuild(node);
  }
  function commit(label, before, after, undo, redo) {
    history.record({ label, before, after, undo, redo });
    update(after);
  }
  const editor = inlineEditor({ doc, signal, emit, update, commit });
  const { action, applyDrop } = actions({ doc, selection, commit, emit, sheet });
  const gestures = pointerGestures({ doc, signal, emit, selection, commit, applyDrop });

  function prepare() {
    editor.finish();
    if (hidden.active) {
      hidden.reset();
      emit('revealOff');
    }
  }
  function click(event) {
    if (editor.active?.contains(event.target)) {
      if (event.target.closest('a')) event.preventDefault();
      return;
    }
    event.preventDefault();
    if (preview) return behavior.click(event) || previewLink(event, doc, emit);
    editor.finish();
    selection.select(selection.element(event.target));
  }
  function press(event) {
    if (preview || editor.active?.contains(event.target) || event.button !== 0) return;
    editor.finish();
    const node = selection.element(event.target);
    if (!node || node === doc.body) return;
    if (event.detail > 1) return;
    if (!hidden.active && event.pointerType !== 'touch') {
      gestures.begin({ event, node, designer });
      event.preventDefault();
    }
  }
  function doubleClick(event) {
    if (preview || editor.active) return;
    let node = selection.element(event.target);
    while (node && node !== doc.body && !canEdit(node)) node = node.parentElement;
    if (!node || node === doc.body) return;
    event.preventDefault();
    prepare();
    selection.select(node);
    editor.start(node);
  }

  function dispatch(type, data) {
    if (type === 'preview') {
      gestures.stop();
      editor.finish();
      if (data && !preview) previewSource = serialize();
      if (!data) previewSource = '';
      preview = data;
      behavior.set(data);
      selection.hover(null);
      return;
    }
    if (type === 'notice') return emit('notice',data);
    if (type === 'measure') return selection.measure();
    if (type === 'hidden') {
      hidden.reset();
      const count = data && !preview ? hidden.reveal() : 0;
      selection.measure();
      return count;
    }
    if (type==='checkpoint') return storage(type,data);
    if (type==='designSnapshot') return model.snapshot(storage('capture'));
    if (preview) return;
    if(type==='bind'){
      const node=selection.node;
      if(!node||data.id!==selection.id||!['accent','product','props'].includes(data.key))return;
      const attr='data-'+data.key,old=node.getAttribute(attr);
      const undo=()=>old===null?node.removeAttribute(attr):node.setAttribute(attr,old);
      const redo=()=>node.setAttribute(attr,data.value);
      redo();commit('Edit binding',node,node,undo,redo);
      return;
    }
    if (type==='source') return source(type);
    if (type==='applySource') {prepare();return source(type,data);}
    if (['capture','captureBlock','preset'].includes(type)) {
      prepare();
      const snap=storage(type,data);
      if(type==='capture'){
        model.read();
        return {design:model.snapshot(snap),revision:snap.revision,html:snap.html};
      }
      return snap;
    }
    if (type === 'reorder') {
      const source=selection.resolve(data.source), target=selection.resolve(data.target);
      if (source?.parentNode!==doc.body || target?.parentNode!==doc.body || source===target) return false;
      return applyDrop(source,{parent:doc.body,next:data.after?target.nextSibling:target},false);
    }
    if (type === 'properties') return properties(type,data);
    if (type === 'hover') return selection.hover(selection.resolve(data));
    if (type === 'format') return editor.format(data);
    if (type === 'finish') return editor.finish(data);
    if (type === 'designer') { designer = !!data; return; }
    if (type === 'html') return selection.node?.innerHTML || '';
    prepare();
    const node = selection.node;
    switch (type) {
      case 'gallery': case 'property': case 'collection': case 'variable': case 'animate': case 'declarations':
        return properties(type,data);
      case 'inspect': return selection.select(selection.resolve(data), true);
      case 'inspectHover': return selection.select(selection.hovered || node);
      case 'text': return editor.start(node);
      case 'undo':
      case 'redo': {
        gestures.stop();
        const focus = history.travel(type === 'undo');
        if (focus) {
          update(focus);
          if (focus !== doc.body) focus.scrollIntoView({ block: 'nearest', behavior: 'instant' });
        }
        return;
      }
      case 'drag': return gestures.begin({ ...data, designer, node: data.item ? makeNode(doc, data.item) : node });
      default: return action(type, data);
    }
  }

  function start() {
    const key=String(snapshot?.owner||'')+'/'+(snapshot?.folder||'');
    if(!baskets.has(key))baskets.set(key,{lines:[]});
    const disconnect=connectStore(doc,catalogCss,{previewCart:baskets.get(key),interactive:()=>preview,onResize:()=>selection.schedule()});
    signal.addEventListener("abort",disconnect,{once:true});
    update(doc.querySelector('h1') || doc.querySelector('main') || doc.body);
    emit('history', history.state());
    observer.observe(doc.body, { childList: true, subtree: true, characterData: true });
    signal.addEventListener('abort', () => observer.disconnect(), { once: true });
    doc.addEventListener('pointerdown', press, { signal, capture: true });
    doc.addEventListener('pointermove', event => {
      if (!preview && !event.buttons && !editor.active) selection.hover(selection.element(event.target));
    }, { signal });
    doc.documentElement.addEventListener('pointerleave', () => {
      setTimeout(() => {
        if (!signal.aborted && !doc.defaultView.frameElement.ownerDocument.querySelector('[aria-label="Insert at hovered element"]:hover')) {
          selection.hover(null);
        }
      }, 80);
    }, { signal });
    doc.addEventListener('click', click, { signal, capture: true });
    doc.addEventListener('dblclick', doubleClick, { signal, capture: true });
    for (const key of ['submit','auxclick','dragstart','drop']) {
      doc.addEventListener(key, event => event.preventDefault(), { signal, capture: true });
    }
    doc.addEventListener('keydown', event => { if (!editor.key(event)) onKey(event); }, { signal });
    emit('ready', doc.title);
  }
  function serialize(){
    if(previewSource)return previewSource;
    if(hidden.active||editor.active)return readDocument(doc,hidden,sheet.css);
    return model.html(sheet.css,storage('activePreset'));
  }
  return {start,dispatch,serialize};
}
