// Modified for BlockNest Store — Stage 1, owner and customer access.
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import request from 'supertest';
import { createApp } from '../src/index.js';
import { settings } from '../src/common/settings.js';
import { connectStorage } from '../src/database/connection/index.js';
import sharp from 'sharp';
import { readdir } from 'node:fs/promises';
import { searchOpenverse, openverseThumbnail } from '../src/helper/openverse.js';

let db,dir,config,app,alice,bob;
const send=(who,method,path,body)=>request(app)[method]('/api/'+path).set('Cookie',who)
  .set('X-BlockNest','1').send(body);
const html='<!DOCTYPE html><html><head><link rel="stylesheet" id="landing-css" href="/landing/css/style.bundle.css"><title>Project</title></head><body><h1>Draft</h1></body></html>';
const sample={name:'Store',filename:'index.html',folder:'Shop/India',template:'index',html};
const meta={name:'Catalog',filename:'catalog.html',folder:'Site',revision:1};
const rule={selector:'#hero:hover',owner:'hero',key:'font-size',value:'32px',width:767.98};
async function register(name) {
  const response=await send('','post','auth/register',{name,email:name+'@example.com',password:randomBytes(16).toString('hex')}).expect(201);
  return response.headers['set-cookie'].map(c=>c.split(';')[0]).join('; ');
}
before(async()=>{
  dir=await mkdtemp(join(tmpdir(),'blocknest-files-'));
  db=await MongoMemoryServer.create({binary:{version:'7.0.26'},instance:{args:process.platform==='win32'?[]:['--nounixsocket']}});
  config=settings({MONGODB_URI:db.getUri('files'),UPLOAD_DIR:dir});
  await connectStorage(config);
  app=createApp(config);
  alice=await register('Alice');
  bob=await register('Bob');
  await mongoose.model('User').updateOne({email:'alice@example.com'},{role:'owner'});
});
after(async()=>{await mongoose.disconnect();await db?.stop();if(dir)await rm(dir,{recursive:true,force:true});});

test('page create, duplicate, update, collision and stale writes preserve saved content',async()=>{
  const {body:row}=await send(alice,'post','pages',sample).expect(201);
  const path='pages/'+row._id;
  await send(alice,'post','pages',sample).expect(409);
  const {body:copy}=await send(alice,'post',path+'/duplicate',meta).expect(201);
  assert.notEqual(copy._id,row._id);
  await send(alice,'patch',path,meta).expect(409);
  const changed={revision:1,html:html.replace('Draft','Saved'),rules:[rule],preset:'gold-dark'};
  await send(alice,'put',path,changed).expect(200);
  await send(alice,'put',path,changed).expect(409);
  await send(alice,'delete',path,{revision:1}).expect(409);
  const {body}=await send(alice,'get',path+'/preview').expect(200);
  assert.equal(body.revision,2);
  assert.match(body.html,/Saved/);
  assert.deepEqual(body.rules,[rule]);
  assert.equal(body.preset,'gold-dark');
  assert.match((await send(alice,'get','pages/'+copy._id)).body.html,/Draft/);
  for(const [method,extra,data] of [['get',''],['get','/preview'],['post','/duplicate',meta],['patch','',meta],['put','',changed],['delete','',{revision:2}]]) {
    await send(bob,method,path+extra,data).expect(403);
  }
  await send(alice,'delete','pages/'+copy._id,{revision:1}).expect(204);
  await send(alice,'patch',path,{...meta,revision:2}).expect(200);
});
test('rejects unsafe paths, executable HTML, CSS injection, extra fields and oversized pages',async()=>{
  for (const invalid of [{folder:'../bad'},{filename:'name/one.html'},{folder:'%2e%2e'},{owner:'alice'},
    {html:html.replace('Draft','<script>alert(1)</script>')},{html:html.replace('Draft','<img src="/alpine.jpg" onerror="bad()">')},
    {html:html.replace('Draft','<a href="javascript:bad()">x</a>')},{html:html.replace('Draft','<svg><foreignObject/></svg>')},
    {html:html.replace('Draft','<iframe srcdoc="hello"></iframe>')},{rules:[{...rule,value:'red; display:none'}]}]) {
    await send(alice,'post','pages',{...sample,...invalid}).expect(422);
  }
  await send(alice,'post','pages',{...sample,html:'x'.repeat(2097153)}).expect(413);
  await send(alice,'post','blocks',{name:'unsafe',kind:'block',html:'<svg onload="bad()"></svg>'}).expect(422);
});
test('folders, blocks and sections survive reconnect and remain owner scoped',async()=>{
  const {body:block}=await send(alice,'post','blocks',{name:'Card',kind:'block',html:'<div id="hero">Hello</div>',rules:[rule]}).expect(201);
  await send(alice,'post','blocks',{name:'Card',kind:'section',html:'<section>Section</section>'}).expect(201);
  await send(alice,'post','folders',{area:'media',folder:'Empty/Folder'}).expect(201);
  await mongoose.disconnect();await connectStorage(config);app=createApp(config);
  const {body:data}=await send(alice,'get','library').expect(200);
  assert.equal(data.folders.length,1);
  assert.equal(data.blocks.length,2);
  assert.equal(data.pages.length,1);
  assert.equal((await send(alice,'get','blocks?kind=section')).body.items.length,1);
  const path='blocks/'+block._id;
  assert.deepEqual((await send(alice,'get',path)).body.rules,[rule]);
  await send(bob,'get',path).expect(403);
  await send(bob,'delete',path,{revision:1}).expect(403);
  await send(bob,'get','library').expect(403);
  await send(alice,'patch',path,{name:'New card',revision:1}).expect(200);
  await send(alice,'delete',path,{revision:2}).expect(204);
});
const upload=(data,name='lake.png',folder='Portfolio',mime='image/png')=>request(app).post('/api/media')
  .set('Cookie',alice).set('X-BlockNest','1').field('folder',folder).attach('file',data,{filename:name,contentType:mime});
test('image bytes are re-encoded, retrievable by owner after restart and removed on delete',async()=>{
  const data=await sharp({create:{width:8,height:5,channels:3,background:'red'}}).png().toBuffer();
  const {body:file}=await upload(data).expect(201);
  assert.equal(file.name,'lake.webp');
  assert.equal(file.storageKey,undefined);
  await upload(data).expect(409);
  assert.equal((await readdir(dir)).length,1);
  await mongoose.disconnect();await connectStorage(config);app=createApp(config);
  const path='media/'+file._id;
  const content=await send(alice,'get',path+'/content').expect(200).expect('Content-Type','image/webp');
  assert.equal((await sharp(content.body).metadata()).width,8);
  await send(bob,'get',path+'/content').expect(403);
  const edit={folder:'New',name:'renamed.webp',revision:1};
  await send(bob,'patch',path,edit).expect(403);
  await send(alice,'patch',path,edit).expect(200);
  assert.equal((await send(alice,'get','media?folder=New')).body.total,1);
  await send(bob,'delete',path,{revision:2}).expect(403);
  await send(alice,'delete',path,{revision:2}).expect(204);
  assert.deepEqual(await readdir(dir),[]);
});
test('rejects unsafe uploads without creating files',async()=>{
  await upload(Buffer.from('<svg/>'),'bad.svg','','image/svg+xml').expect(415);
  await upload(Buffer.from('fake')).expect(415);
  await upload(Buffer.from('fake'),'x.png','../bad').expect(422);
  await upload(Buffer.alloc(5242881)).expect(413);
  assert.deepEqual(await readdir(dir),[]);
});
test('Openverse adapter uses one fixed origin, filters results and handles rate limits',async()=>{
  const args={q:'clouds',page:1,license:'cc0',aspect:'wide'};
  const row={id:'f11c35b6-a17d-432b-bcc0-780028877ebb',thumbnail:'https://example.org/untrusted',url:'https://example.org/a.jpg',license:'cc0',license_url:'https://creativecommons.org/publicdomain/zero/1.0/',
    foreign_landing_url:'https://example.org/'};
  const result=await searchOpenverse(args,async(url,options)=>{
    assert.equal(url.origin,'https://api.openverse.org');
    assert.equal(url.searchParams.get('aspect_ratio'),'wide');
    assert.equal(options.redirect,'error');
    return Response.json({results:[row,{...row,mature:true},{...row,url:'javascript:bad()'}],page_count:3});
  });
  assert.equal(result.items.length,1);assert(result.next);
  assert.equal(result.items[0].preview,'/api/openverse/'+row.id+'/thumbnail');
  await assert.rejects(searchOpenverse(args,()=>new Response('',{status:429})),{status:429});
});

test('Openverse previews require authentication and a valid image ID, and bound the decoded image',async()=>{
  const id='f11c35b6-a17d-432b-bcc0-780028877ebb';
  await send('','get','openverse/'+id+'/thumbnail').expect(401);
  await send(alice,'get','openverse/bad/thumbnail').expect(400);
  const bytes=await sharp({create:{width:800,height:480,channels:3,background:'blue'}}).jpeg().toBuffer();
  const image=await openverseThumbnail(id,async(url,options)=>{
    assert.equal(url.href,'https://api.openverse.org/v1/images/'+id+'/thumb/');
    assert.equal(options.redirect,'error');
    assert.equal(options.headers?.Accept,undefined);
    return new Response(bytes,{headers:{'Content-Type':'image/jpeg'}});
  });
  const meta=await sharp(image).metadata();
  assert.equal(meta.format,'webp');
  assert.equal(meta.width,320);
  for (const response of [new Response('bad',{headers:{'content-type':'image/jpeg'}}),
    new Response(Buffer.alloc(1048577)),new Response(bytes,{headers:{'content-type':'image/png'}}),
    Response.redirect('https://example.org/')]) {
    await assert.rejects(openverseThumbnail(id,()=>response),{status:502});
  }
});

test('authenticated tools, disabled AI, blocked origins and CSS persistence on duplicate',async()=>{
  await send('','get','ai').expect(401);
  assert.deepEqual((await send(alice,'get','ai').expect(200)).body,{enabled:false});
  await send(alice,'post','ai',{prompt:'Create a button'}).expect(503);
  await send(alice,'post','oembed',{url:'https://example.org/',provider:'youtube'}).expect(422);
  await send(alice,'post','validate',{kind:'page',source:html}).expect(200);
  await send(alice,'post','validate',{kind:'css',source:'@import "x";'}).expect(422);
  const css='h1{letter-spacing:1px}';
  const {body:row}=await send(alice,'post','pages',{...sample,filename:'styles.html',css}).expect(201);
  await send(alice,'put','pages/'+row._id,{revision:1,html,css:'x{ background:url(x) }'}).expect(422);
  const {body:copy}=await send(alice,'post','pages/'+row._id+'/duplicate',{...meta,filename:'styles-copy.html'}).expect(201);
  assert.equal((await send(alice,'get','pages/'+copy._id)).body.css,css);
  await send(bob,'get','pages/'+copy._id).expect(403);
});
