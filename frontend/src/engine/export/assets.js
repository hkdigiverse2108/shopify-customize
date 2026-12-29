// Resolve references from the file that owns them. Archive paths are independent of request URLs.
export function relativePath(from,to) {
  const dirs=from.split('/').slice(0,-1);
  const parts=to.split('/');
  while(dirs.length && parts.length>1 && dirs[0]===parts[0]){dirs.shift();parts.shift();}
  return '../'.repeat(dirs.length)+parts.join('/');
}
function outputPath(path) {
  const media=path.match(/^\/api\/media\/([a-f0-9]{24})\/content$/);
  if(media)return 'assets/media/'+media[1]+'.webp';
  if(!/^\/(?:[\w-]+\/)*[\w.-]+$/.test(path)||path.includes('..'))throw Error('Unsupported asset name.');
  return 'assets'+path;
}
async function rewriteCss(input,base,target,resource) {
  // Landing ships WOFF2 fonts. Drop the old EOT and WOFF fallback lists.
  const css=input.replace(/src:\s*url\([^)]*line-awesome[^)]*\.eot"\);\s*src:\s*[^;]*?url\("([^"]+\.woff2)"\)[^;]*;/g,
    'src:url("$1") format("woff2");');
  const matches=[...css.matchAll(/url\(\s*(["']?)([^"')]+)\1\s*\)/gi)];
  let text='',offset=0;
  for(const match of matches){
    const raw=match[2].trim();
    if(/^(data:|#)/i.test(raw))continue;
    const url=await resource(raw,base,target);
    text+=css.slice(offset,match.index)+(url?'url("'+url+'")':'none');
    offset=match.index+match[0].length;
  }
  return text+css.slice(offset);
}
export function collectAssets(zip,read,warnings) {
  const cache=new Map();
  let bytes=0;
  async function resource(raw,base,target) {
    if(!raw||/^(data:|#)/i.test(raw))return raw;
    const url=new URL(raw,base);
    if(url.origin!==location.origin){
      warnings.add('External resource requires a connection to '+url.host+'.');return raw;
    }
    const path=url.pathname;
    if(!cache.has(path)) {
      const task=(async()=>{
        try{
          const output=outputPath(path);
          const value=await read(url);
          bytes+=value.length;
          if(bytes>80000000 || cache.size>700)throw new RangeError('Export exceeds 80 MB or 700 assets. Export fewer pages.');
          const data=path.endsWith('.css')?await rewriteCss(new TextDecoder().decode(value),url.href,output,resource):value;
          zip.file(output,data);return output;
        }catch(err){
          if(err instanceof RangeError || err.name==='AbortError')throw err;
          if(path==='/landing/css/style.bundle.css' || path.startsWith('/runtime/')) {
            throw Error('A required website file is unavailable. Retry the export. ('+path+')');
          }
          warnings.add('Missing asset '+path);return '';
        }
      })();
      cache.set(path,task);
    }
    const file=await cache.get(path);
    return file?relativePath(target,file)+url.hash:'';
  }
  async function rewrite(doc,target) {
    const base=location.origin+'/';
    for(const el of doc.querySelectorAll('link[rel=stylesheet],script[src],img[src],video[src],audio[src],source[src],video[poster],[data-component-video][poster]')){
      for(const key of ['src','href','poster']) {
        if(!el.hasAttribute(key))continue;
        const local=await resource(el.getAttribute(key),base,target);
        if(local)el.setAttribute(key,local);else el.removeAttribute(key);
      }
    }
    for(const el of doc.querySelectorAll('[style],style')){
      if(el.localName==='style')el.textContent=await rewriteCss(el.textContent,base,target,resource);
      else el.setAttribute('style',await rewriteCss(el.getAttribute('style'),base,target,resource));
    }
    for(const el of doc.querySelectorAll('[data-component-video][data-url],[data-path]')){
      if(el.hasAttribute('data-component-lottie'))el.removeAttribute('data-path');
      if(el.dataset.url?.startsWith('/api/media/'))el.dataset.url=await resource(el.dataset.url,base,target);
    }
    for(const frame of doc.querySelectorAll('iframe[src]'))warnings.add('Live embed needs '+new URL(frame.src).host+'.');
    if(doc.querySelector('[data-component-oembed] a,[data-component-twitter] a'))warnings.add('Some providers are represented by links.');
  }
  return {rewrite,resource};
}
