import {test} from 'node:test';
import assert from 'node:assert/strict';
import {repository,differences} from '../src/release/github.js';
import {bundle,unpack} from '../src/release/compile.js';

test('add an existing GitHub repository by name, URL, or SSH clone address',()=>{
 for(const url of [' owner/shop ', 'https://github.com/owner/shop.git','https://github.com/owner/shop/','git@github.com:owner/shop.git']){
   assert.equal(repository(url),'owner/shop');
 }
 for(const bad of ['https://example.com/a/b','https://user@github.com/a/b','a/../../shop','x/y?key=123','owner/shop/tree/main','x/%2e%2e','a/','',null]){
   assert.throws(()=>repository(bad));
 }
});
test('review distinguishes changed and removed files',()=>{
 const old=new Map([['a',Buffer.from('unchanged')],['b',Buffer.from('old')],['c',Buffer.from('remove')]]);
 const hashes=differences(old).hashes;
 const next=new Map(old);
 next.set('b',Buffer.from('new'));next.delete('c');
 const review=differences(next,hashes);
 assert.deepEqual(review.changed,['b']);
 assert.deepEqual(review.deleted,['c']);
});
test('release excludes credentials, dependencies and unsafe paths',()=>{
 const data=['frontend/index.html','frontend/src/pages.json'].map(path=>({path,content:'e30='}));
 assert.equal(unpack(data).size,2);
 for(const path of ['imports/site/.env','backend/.env.production','backend/node_modules/module.js','imports/../file.js','client/.git/config','server/id.pem']){
   assert.throws(()=>unpack([...data,{path,content:'e30='}]));
 }
});
test('browser bundle supports CSS and nested JSX, forbids filesystem imports',async()=>{
 const files=new Map([['client/style.css','button{color:blue}'],['client/App.jsx','import "./style.css";export default function App(){return <button>OK</button>}']]);
 const output=await bundle(files,'import App from "./client/App";window.Example=App');
 assert.equal(output.length,2);
 for(const source of ['import "node:fs";','import "../../backend/server.js";','import "/tmp/server.js";']){
   await assert.rejects(bundle(files,source));
 }
});
