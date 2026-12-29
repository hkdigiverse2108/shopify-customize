import test from 'node:test';
import assert from 'node:assert/strict';
import { collectAssets,relativePath } from '../src/engine/export/assets.js';

const origin='https://app.example';
globalThis.location={origin};
function collector(files) {
  const saved=new Map(),requests=[],warnings=new Set();
  const reader=async url=>{
    requests.push(url.pathname);
    if(!files[url.pathname])throw Error('Missing');
    return new TextEncoder().encode(files[url.pathname]);
  };
  const zip={file:(key,bytes)=>saved.set(key,bytes)};
  return {...collectAssets(zip,reader,warnings),saved,requests,warnings};
}
test('nested folders and same-name assets preserve separate paths',async()=>{
  const {resource,saved}=collector({'/landing/a/logo.png':'abc','/landing/b/logo.png':'def'});
  for(const dir of ['a','b']){
    const path='/landing/'+dir+'/logo.png';
    assert.equal(await resource(path,origin,'Store/US/home.html'),'../../assets'+path);
  }
  assert.equal(saved.size,2);
  assert.equal(relativePath('Store/US/home.html','Store/UK/home.html'),'../UK/home.html');
  assert.equal(relativePath('Store/US/home.html','Store/US/shop.html'),'shop.html');
});
test('stylesheet URLs resolve beside their owner, deduplicate query variants and retain fragments',async()=>{
  const {resource,saved,requests,warnings}=collector({
    '/landing/css/primary.css':'a{src:url("../fonts/type.woff2?v=3#name")} b{src:url(../fonts/type.woff2?x=1)}',
    '/landing/fonts/type.woff2':'data'
  });
  await resource('/landing/css/primary.css?v=2',origin,'index.html');
  assert.equal(saved.get('assets/landing/css/primary.css'),'a{src:url("../fonts/type.woff2#name")} b{src:url("../fonts/type.woff2")}');
  assert.equal(requests.length,2);
  assert.equal(warnings.size,0);
});
test('missing images and external resources give notes without reading remote content',async()=>{
  const {resource,requests,warnings}=collector({});
  assert.equal(await resource('/missing.png',origin,'index.html'),'');
  const remote='https://example.org/photo.jpg?private=1';
  assert.equal(await resource(remote,origin,'index.html'),remote);
  assert.deepEqual(requests,['/missing.png']);
  assert.equal(warnings.size,2);
  assert.doesNotMatch([...warnings].join(' '),/private/);
});
test('interrupted downloads do not silently produce partial archives',async()=>{
  const {resource}=collectAssets({},async()=>{throw new DOMException('Stopped','AbortError');},new Set());
  await assert.rejects(resource('/logo.png',origin,'index.html'),{name:'AbortError'});
});
