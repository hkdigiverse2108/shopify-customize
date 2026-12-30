import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {toDesign,materialize,decodeDesign} from '../src/design/pages.js';
import {generate} from '../src/design/assistant.js';
import {unpack} from '../src/release/compile.js';
import {differences} from '../src/release/github.js';
import {createPage} from '../src/validation/library.js';
const input={html:'<!DOCTYPE html><html><head><link id="landing-css" rel="stylesheet" href="/landing/css/style.bundle.css"></head><body><section data-store="list">List</section><button style="color: blue;">Go &amp; shop</button></body></html>',rules:[],css:'',preset:''};
test('versioned page tree round trips a binding, text and design without catalog data',()=>{
 const design=toDesign(input),body=design.root.children.find(n=>n.type==='body');
 assert.equal(body.children[0].binding.kind,'list');
 assert.equal(body.children[0].props['data-store'],undefined);
 const changed=structuredClone(design);
 changed.root.children.find(n=>n.type==='body').children[0].binding={kind:'card',product:'example'};
 assert.match(materialize({design:changed}).html,/data-store="card" data-product="example"/);
 assert.match(body.children[1].style,/blue/);
 const copy=toDesign(decodeDesign({design}));
 assert.deepEqual(copy,design);
 assert.equal(materialize({design}).html,materialize({design:copy}).html);
 assert.equal(createPage.safeParse({design,name:'Store',folder:'Website',filename:'index.html',template:'custom'}).success,true);
 body.children[1].props.onclick='alert()';
 assert.throws(()=>toDesign(decodeDesign({design})));
});
test('bad page IDs, invalid structures and paths fail closed',()=>{
 const design=toDesign(input);
 design.root.children[0].id=design.root.id;
 assert.throws(()=>toDesign(decodeDesign({design})));
 assert.throws(()=>unpack([{path:'../test',content:'AA=='}]));
 assert.throws(()=>unpack([{path:'backend/.env',content:'AA=='}]));
 const files=new Map([['index.html',Buffer.from('example')]]);
 const a=differences(files);
 assert.deepEqual(differences(files,a.hashes).changed,[]);
});
test('AI adapter accepts valid structured provider data and rejects malformed responses',async()=>{
 const cfg={aiKey:randomUUID(),aiModel:'gpt-5-mini'},edit={mode:'edit',outline:[{target:4,label:'header'}],prompt:'Make the header blue'};
 const fake=data=>async()=>Response.json({output:[{content:[{type:'output_text',text:JSON.stringify(data)}]}]});
 const plan={pages:[],edits:[{target:4,background:'#0000ff',color:'',text:''}],append:[]};
 assert.deepEqual(await generate(cfg,edit,fake(plan)),plan);
 await assert.rejects(generate(cfg,edit,fake({html:'<script>'})));
 await assert.rejects(generate(cfg,{...edit,outline:[]},fake(plan)));
});
test('shared serializer copies match',async()=>{
 const load=path=>readFile(new URL(path,import.meta.url),'utf8');
 assert.equal(await load('../src/design/tree.js'),await load('../../frontend/src/engine/tree.js'));
});
