import { request } from './api';
import { restoreSession } from './auth';
import { prepareSaved, starter } from '../engine/storage';
import { fetchTemplate } from './templates';

export const isSaved = id => /^[\da-f]{24}$/.test(id);
export function contentApi(owner,expire) {
  return async (path,method='GET',body,signal,extra={}) => {
    const send=()=>request(path,body,{method,owner,signal,...extra});
    let result;
    try { result=await send(); }
    catch (error) {
      if (error.status!==401) throw error;
      const {user}=await restoreSession().catch(err=>{
        if(err.status===401)expire?.();
        throw err;
      });
      if(!user)expire?.();
      if (user?.id!==owner) throw Error('Session expired. Sign in again to continue.');
      result=await send();
    }
    if (result?.ownerId && result.ownerId!==owner) throw Error('Account changed. Reload the editor.');
    return result;
  };
}
export async function getPage(api,id,signal,preview=false) {
  if (!isSaved(id)) return fetchTemplate(id,signal);
  const record=await api('pages/'+id+(preview?'/preview':''),'GET',undefined,signal);
  return prepareSaved(record);
}
export async function fromStarter(api,id,title) {
  const snapshot=await getPage(api,id,AbortSignal.timeout(15000));
  return {...starter(snapshot,title),css:snapshot.css||'',rules:snapshot.rules||[],preset:snapshot.preset||'',template:isSaved(id)?'custom':id};
}
export function validateSize(html,block=false) {
  if (!html) throw Error('Select an editable element first.');
  if (new Blob([html]).size>(block?512*1024:2097152)) throw Error(block?'Blocks are limited to 512 KiB.':'Pages are limited to 2 MiB.');
}
