import { lookup } from 'node:dns/promises';
import { get } from 'node:https';
import ipaddr from 'ipaddr.js';
import providers from '../common/providers.json' with {type:'json'};
import { HttpError } from '../common/httpStatus.js';

export function resolveProvider({provider,url}) {
  let input;
  try {input=new URL(url);} catch {throw new HttpError(422,'Enter a complete HTTPS link.');}
  if (input.protocol!=='https:' || input.username || input.password || input.port || /[\s\\<>]/.test(url)) {
    throw new HttpError(422,'Use an HTTPS link without a port or credentials.');
  }
  for (const [key,config] of Object.entries(providers)) {
    if (provider!=='embed' && key!==provider) continue;
    const domain=config.domains.find(d=>input.hostname===d || input.hostname.endsWith('.'+d));
    if (!domain) continue;
    const endpoint=new URL(config.domainsByRegion?.[domain]||config.endpoint);
    endpoint.search=new URLSearchParams({url:input.href,format:'json',maxwidth:800,omit_script:'true'});
    return {key,endpoint};
  }
  throw new HttpError(422,'Choose a matching provider and a public link from that provider.');
}

const sameAddress=(a,b)=>ipaddr.process(a).toString()===ipaddr.process(b).toString();
export function publicAddress(records) {
  if(!records.length || records.some(r=>!ipaddr.isValid(r.address)||ipaddr.parse(r.address).range()!=='unicast')) {
    throw new HttpError(502,'Provider address is unavailable.');
  }
  return records.find(r=>r.family===4)||records[0];
}

async function getProvider(endpoint,signal) {
  const records=await lookup(endpoint.hostname,{all:true,verbatim:true});
  signal.throwIfAborted();
  const pinned=publicAddress(records);
  // Keep the original host for TLS and SNI, pin this connection to the checked address.
  return new Promise((resolve,reject)=>{
    const req=get(endpoint,{
      signal,agent:false,family:pinned.family,autoSelectFamily:false,
      lookup:(_host,_opts,done)=>done(null,pinned.address,pinned.family),
      headers:{Accept:'application/json','User-Agent':'BlockNest/1.0'}
    },res=>{
      const type=res.headers['content-type']||'';
      res.on('error',reject);
      if (res.statusCode!==200 || !/^application\/(?:json|json\+oembed|oembed\+json)(?:;|$)/i.test(type)) {
        res.destroy();reject(new Error('Invalid response'));return;
      }
      let size=0;
      const chunks=[];
      res.on('data',chunk=>{
        if ((size+=chunk.length)>262144) {res.destroy(new Error('Too large'));return;}
        chunks.push(chunk);
      });
      res.on('end',()=>{
        try {resolve(JSON.parse(Buffer.concat(chunks).toString()));} catch(err){reject(err);}
      });
    });
    req.on('socket',socket=>socket.once('secureConnect',()=>{
      if (!socket.remoteAddress || !sameAddress(socket.remoteAddress,pinned.address)) req.destroy(new Error('Address changed'));
    }));
    req.on('error',reject);
  });
}
const plain=value=>typeof value==='string'?value.replace(/[\x00-\x1f]/g,' ').trim().slice(0,200):'';
export async function oembed(fields,reader=getProvider) {
  const {key,endpoint}=resolveProvider(fields);
  const controller=new AbortController();
  let timer;
  try {
    const timeout=new Promise((_,reject)=>{
      timer=setTimeout(()=>{controller.abort();reject(new Error('Timeout'));},8000);
    });
    const data=await Promise.race([reader(endpoint,controller.signal),timeout]);
    const provider=plain(data.provider_name)||key;
    const author=plain(data.author_name);
    const title=plain(data.title)||author;
    if (!title) throw new Error('Missing title');
    // No HTML, script, image or iframe supplied by the upstream provider reaches the canvas.
    return {provider,title,author};
  } catch {
    throw new HttpError(502,'No provider details available. Check the link or retry later.');
  } finally {clearTimeout(timer);}
}
