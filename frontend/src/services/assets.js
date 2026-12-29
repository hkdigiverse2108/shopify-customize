import { restoreSession } from './auth';

export async function readAsset(url,owner,signal) {
  const media=/^\/api\/media\/[a-f0-9]{24}\/content$/.test(url.pathname);
  if(url.origin!==location.origin || (!media && !/^\/(?:landing\/(?:img|demo\/img|css|fonts)\/|runtime\/|licenses\/|alpine\.jpg$)/.test(url.pathname))) {
    throw Error('Unknown asset path.');
  }
  async function send() {
    signal.throwIfAborted();
    return fetch(url,{redirect:'error',credentials:media?'same-origin':'omit',
      headers:media?{'X-BlockNest-Owner':owner}:{},signal:AbortSignal.any([signal,AbortSignal.timeout(14000)])});
  }
  let res=await send();
  if(res.status===401 && media){
    const {user}=await restoreSession();
    if(user?.id!==owner)throw Error('Session expired.');
    res=await send();
  }
  if(!res.ok || res.headers.get('content-type')?.includes('text/html'))throw Error('Asset not found.');
  const bytes=await res.arrayBuffer();
  if(bytes.byteLength>10*1024*1024)throw Error('Asset too large.');
  return new Uint8Array(bytes);
}
