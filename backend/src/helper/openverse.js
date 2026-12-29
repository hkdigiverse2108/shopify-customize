import { decodeImage } from './images.js';
import { z } from 'zod';
import { HttpError } from '../common/httpStatus.js';

function publicUrl(raw) {
  try {
    const url=new URL(raw);
    if (url.protocol==='https:' && !url.username && !url.password && !url.port && url.hostname.includes('.') &&
        !/[\s"'()<>\\]/.test(raw) && raw.length<2000) return url.href;
  } catch { /* Ignore incomplete metadata. */ }
  return '';
}
const endpoint='https://api.openverse.org/v1/images/';
const imageId=z.uuid();
async function readLimited(response,limit) {
  if (!response.ok || Number(response.headers.get('content-length'))>limit) throw Error();
  let size=0;
  const chunks=[];
  for await (const chunk of response.body) {
    if ((size+=chunk.length)>limit) throw Error();
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

// The client can supply only an ID. Never request a result's arbitrary source or thumbnail URL.
export async function openverseThumbnail(id,fetcher=fetch) {
  if (!imageId.safeParse(id).success) throw new HttpError(400,'Invalid preview ID.');
  try {
    const response=await fetcher(new URL(id+'/thumb/',endpoint),{
      // The endpoint negotiates on the default Accept header. Validate the actual bytes below.
      redirect:'error',signal:AbortSignal.timeout(8000)
    });
    const mimetype=response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
    const buffer=await readLimited(response,1048576);
    return (await decodeImage({buffer,mimetype},true)).data;
  } catch {
    throw new HttpError(502,'This preview is unavailable.');
  }
}

export async function searchOpenverse(fields,fetcher=fetch) {
  const url=new URL(endpoint);
  const {q,page,license,aspect}=fields;
  url.search=new URLSearchParams({q,page,license,page_size:12,mature:false,...(aspect?{aspect_ratio:aspect}:{})});
  try {
    const response=await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(7500),headers:{Accept:'application/json'}});
    if (response.status===429) throw new HttpError(429,'Openverse search limit reached. Please try again later.');
    const {results,page_count}=JSON.parse((await readLimited(response,500000)).toString());
    const items=results.slice(0,12).filter(item=>!item.mature && item.license===license).map(item=>({
      name:String(item.title||'Untitled').slice(0,100),creator:String(item.creator||'Unknown').slice(0,90),
      source:publicUrl(item.foreign_landing_url),license:license.toUpperCase(),terms:publicUrl(item.license_url),
      url:publicUrl(item.url),preview:imageId.safeParse(item.id).success?'/api/openverse/'+item.id+'/thumbnail':''
    })).filter(row=>row.source && row.url && row.terms);
    return {items,next:page<Math.min(20,page_count)};
  } catch(error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(502,'Openverse is unavailable. Retry later or use your own images.');
  }
}
