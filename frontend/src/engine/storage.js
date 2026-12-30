// Modified for BlockNest Local Studio on 29 December 2026.
import { readDocument } from './document';

const available = new Set(['','gold-dark','marcellus']);
export function persistence(doc,selection,history,sheet,hidden,commit,initial) {
  let preset='';
  function apply(value) {
    if (!available.has(value)) throw new Error('Unknown style preset.');
    preset=value;
    doc.head.querySelector('link[data-page-preset]')?.remove();
    if (preset) {
      const link=doc.createElement('link');
      link.rel='stylesheet';
      link.dataset.pagePreset=preset;
      link.href='/landing/css/styles/'+preset+'.css';
      link.onload=()=>selection.measure();
      doc.head.append(link);
    }
  }
  if (initial?.css) sheet.custom=initial.css;
  if (initial?.rules) sheet.restore(JSON.stringify(initial.rules));
  if (initial?.preset) apply(initial.preset);
  return function storage(type,data) {
    const node=selection.node;
    if(type==='activePreset')return preset;
    if (type==='checkpoint') return history.checkpoint(data);
    if (type==='preset') {
      if (!available.has(data) || data===preset) return;
      const prior=preset;
      apply(data);
      commit('Change page style',node,node,()=>apply(prior),()=>apply(data));
      return;
    }
    const block=type==='captureBlock';
    if (block && (!node || node===doc.body || !node.isConnected)) return;
    const rules=JSON.parse(sheet.snapshot()).filter(rule=>{
      if (rule.owner) {
        const el=doc.getElementById(rule.owner);
        return !!el && (!block || node.contains(el));
      }
      if (!block) return true;
      const cls=rule.selector.split(':')[0];
      return cls && (node.matches(cls) || node.querySelector(cls));
    });
    if (block) return {html:node.outerHTML,rules};
    return {html:readDocument(doc,hidden,'',true),rules,preset,css:sheet.custom,revision:history.state().revision};
  };
}

// Restore trusted local styles from a reviewed template without loading it into the canvas.
export function starter(snapshot,title) {
  const doc=new DOMParser().parseFromString(snapshot.html,'text/html');
  doc.title=title;
  for (const el of doc.querySelectorAll('[data-bn-style]')) {
    for (const [key,value] of snapshot.styles[+el.dataset.bnStyle]) el.style.setProperty(key,value);
    el.removeAttribute('data-bn-style');
  }
  return {html:'<!DOCTYPE html>\n'+doc.documentElement.outerHTML,rules:[],preset:''};
}

export function prepareSaved(record) {
  const doc=new DOMParser().parseFromString(record.html,'text/html');
  if (doc.querySelector('script,iframe,object,embed,base,style,meta[http-equiv],template,foreignObject,[srcdoc],[data-bn-style]')) {
    throw Error('This page contains unsupported active content.');
  }
  const styles=[];
  for (const el of doc.querySelectorAll('[style]')) {
    const style=el.style;
    el.dataset.bnStyle=String(styles.length);
    styles.push([...style].map(key=>[key,style.getPropertyValue(key),style.getPropertyPriority(key)]));
    el.removeAttribute('style');
  }
  return {...record,styles,html:'<!DOCTYPE html>\n'+doc.documentElement.outerHTML};
}
