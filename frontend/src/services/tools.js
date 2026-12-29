import { validateSize } from './content';
export async function applyCode(canvas,api,base,mode,source) {
  const kind=['append','replace'].includes(mode)?'fragment':mode;
  if (kind==='css') {
    if(new Blob([source]).size>131072) throw Error('Keep CSS below 128 KiB.');
  } else validateSize(source,kind==='fragment');
  const result=await api('validate','POST',{kind,source});
  const status=canvas.dispatch('applySource',{id:base.id,revision:base.revision,mode,source:result.source});
  if (status!==true) throw Error(status||'Reopen the page and try again.');
}
export const lookupEmbed=(api,provider,url)=>api('oembed','POST',{provider,url});
export const aiStatus=api=>api('ai');
export const askAI=(api,prompt,signal)=>api('ai','POST',{prompt},signal);
