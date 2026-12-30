// Modified for BlockNest Local Studio on 29 December 2026.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { generateFragment } from '../src/helper/assistant.js';
import { validateCode } from '../src/helper/code.js';
import { oembed, publicAddress, resolveProvider } from '../src/helper/oembed.js';
import { settings } from '../src/common/settings.js';
import providers from '../src/common/providers.json' with {type:'json'};

const config=settings({OPENAI_API_KEY:randomUUID()});
const answer=text=>Response.json({status:'completed',output:[{type:'reasoning'},{type:'message',role:'assistant',
 content:[{type:'output_text',text}]}]});
test('Responses API sends only the explicit prompt, and reads message output',async()=>{
  const result=await generateFragment(config,'create a hero',async(url,request)=>{
    assert.equal(url,'https://api.openai.com/v1/responses');
    const body=JSON.parse(request.body);
    assert.equal(body.model,'gpt-5-mini');
    assert.equal(body.input,'create a hero');assert.equal(body.store,false);
    assert.equal(request.headers.Authorization,'Bearer '+config.aiKey);
    assert.equal(request.redirect,'error');
    return answer('<section><h1>Hello</h1></section>');
  });
  assert.deepEqual(result,{html:'<section><h1>Hello</h1></section>'});
});
test('AI disabled, provider failure, rate limit and unsupported output fail safely',async()=>{
  await assert.rejects(generateFragment(settings({}),'prompt'),{status:503});
  for(const [response,status] of [[new Response('private',{status:429}),429],[new Response('private',{status:401}),502],
    [answer('<script>bad()</script>'),422],[answer('plain'),422],[answer('<div>1</div><p>2</p>'),422],
    [Response.json({status:'incomplete'}),422]]) {
    await assert.rejects(generateFragment(config,'prompt',()=>response),e=>e.status===status && !e.message.includes('private'));
  }
});
test('validated editor inputs include CSS and responsive groups, reject imports, links and markup',()=>{
  const css='h1, .title { color: red } @media (max-width: 640px) { body > p { padding: 1rem } }';
  assert.equal(validateCode({kind:'css',source:css}).source,css);
  for(const source of ['@import "https://example.com";','h1{background:url(https://example.com)}',
    'p{color:red;</style>}','p { background: image-set("x" 1x) }','x{','p{font-size:}']) {
    assert.throws(()=>validateCode({kind:'css',source}),{status:422});
  }
  assert.throws(()=>validateCode({kind:'page',source:'<main>No head</main>'}),{status:422});
  assert.throws(()=>validateCode({kind:'fragment',source:'<img onerror="bad()">'}),{status:422});
});
test('embed broker checks origin, DNS results and returns only text fields',async()=>{
  const request={provider:'embed',url:'https://youtu.be/demovideo01'};
  const result=await oembed(request,async url=>{
    assert.equal(url.origin,'https://www.youtube.com');
    assert.equal(url.searchParams.get('url'),request.url);
    return {title:'Demo',author_name:'Studio',html:'<script>not sent</script>'};
  });
  assert.deepEqual(result,{provider:'youtube',title:'Demo',author:'Studio'});
  for (const [provider,entry] of Object.entries(providers)) {
    const {key,endpoint}=resolveProvider({provider,url:'https://'+entry.domains[0]+'/test'});
    assert.equal(key,provider);assert.equal(endpoint.protocol,'https:');
  }
  for (const url of ['https://example.org','http://youtube.com/','https://youtube.com:444/x','https://user@youtube.com/']) {
    assert.throws(()=>resolveProvider({...request,url}),{status:422});
  }
  const good={address:'1.1.1.1',family:4};
  assert.equal(publicAddress([good]),good);
  for(const address of ['127.0.0.1','::1','10.1.1.1','169.254.0.1','::ffff:127.0.0.1']) {
    assert.throws(()=>publicAddress([good,{address}]),{status:502});
  }
  await assert.rejects(oembed(request,()=>({html:'unsafe'})),{status:502});
});
