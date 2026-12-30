// Modified for BlockNest Local Studio on 29 December 2026.
import { accepts } from './placement';
import { readDocument } from './document';
import { uniqueIds } from './fragments';

const check=(ok,message)=>{if (!ok) throw Error(message);};

function checked(root) {
  check(!root.querySelector('script,style,base,iframe,object,embed,noscript,template,foreignObject,meta[http-equiv],[srcdoc],[data-bn-style]'),
    'Active markup is disabled in the canvas.');
  for (const el of root.querySelectorAll('*')) {
    for (const {name} of el.attributes) check(!/^on/i.test(name),'Remove event attributes.');
  }
}

// Keep the document, head and body identities stable for observers, gestures and prior undo actions.
function setAttributes(target,attrs) {
  for (const a of [...target.attributes]) target.removeAttribute(a.name);
  for (const [name,value] of attrs) {
    if (name==='style') target.style.cssText=value;
    else target.setAttribute(name,value);
  }
}
function restoreStyles(root) {
  const styled=[...root.querySelectorAll('[style]')];
  if(root.hasAttribute?.('style'))styled.push(root);
  for(const el of styled){
    const css=el.getAttribute('style');
    el.removeAttribute('style');
    el.style.cssText=css;
  }
}
function snapshot(doc,source=doc) {
  const attrs=el=>[...el.attributes].map(a=>[a.name,a.value]);
  const sets=[source.documentElement,source.head,source.body].map(attrs);
  const children=el=>[...el.childNodes].map(child=>source===doc?child:doc.importNode(child,true));
  const head=children(source.head),body=children(source.body);
  if (source!==doc) {
    head.unshift(doc.head.querySelector('[data-bn-policy]'));
    const preset=doc.head.querySelector('link[data-page-preset]');
    if(preset) head.push(preset);
  }
  return ()=>{
    [doc.documentElement,doc.head,doc.body].forEach((node,i)=>setAttributes(node,sets[i]));
    doc.head.replaceChildren(...head);
    doc.body.replaceChildren(...body);
    if(source!==doc) restoreStyles(doc.body);
  };
}

export function sourceCommands(doc,selection,history,sheet,hidden,commit) {
  function inspect() {
    return {html:readDocument(doc,hidden,'',true),css:sheet.custom,element:selection.node?.outerHTML||'',
      revision:history.state().revision,id:selection.id};
  }
  function apply({mode,source,revision,id,css}) {
    check(revision===history.state().revision,'The page changed. Reopen the editor before applying.');
    const node=selection.node;
    if (mode==='css') {
      const old=sheet.custom;
      if(old===source) return true;
      check(!source.includes('<'),'Remove HTML from CSS.');
      sheet.custom=source;
      commit('Edit page CSS',node,node,()=>{sheet.custom=old;},()=>{sheet.custom=source;});
    } else if(mode==='page') {
      const parsed=new DOMParser().parseFromString(source,'text/html');
      checked(parsed);
      check(parsed.head.querySelector('link#landing-css[href="/landing/css/style.bundle.css"]'),'Keep the Landing stylesheet.');
      const previous=sheet.custom,restore=snapshot(doc),applyPage=snapshot(doc,parsed);
      const undo=()=>{restore();sheet.custom=previous;};
      const redo=()=>{applyPage();if(css!==undefined)sheet.custom=css;};
      try {redo();} catch(err){undo();throw err;}
      const next=(node?.id && doc.getElementById(node.id))||doc.querySelector('h1,main')||doc.body;
      commit('Edit page HTML',node,next,undo,redo);
      doc.head.querySelector('#landing-css').onload=()=>selection.measure();
    } else {
      check(id===selection.id && node?.isConnected,'Selection changed. Select the element again.');
      const template=doc.createElement('template');
      template.innerHTML=source;
      checked(template.content);
      check(template.content.childElementCount===1,'Use one element.');
      const replacement=doc.importNode(template.content.firstElementChild,true);
      const append=mode==='append';
      check(append || (mode==='replace' && node!==doc.body),'Choose an element inside the page.');
      const parent=append?node:node.parentElement;
      check(accepts(parent,replacement),'This HTML does not fit the target. Choose a different element or use Replace.');
      uniqueIds(replacement,doc,append?null:node);
      const redo=()=>append?node.append(replacement):node.replaceWith(replacement);
      const undo=()=>append?replacement.remove():replacement.replaceWith(node);
      redo();
      restoreStyles(replacement);
      commit(append?'Append element':'Replace element',node,replacement,undo,redo);
    }
    return true;
  }
  return (type,payload)=>{
    try {return type==='source'?inspect():apply(payload);}
    catch(err){return err.message||'Cannot apply source.';}
  };
}
