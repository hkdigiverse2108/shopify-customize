import {before,after,test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import mongoose from 'mongoose';
import {MongoMemoryServer} from 'mongodb-memory-server-core';
import request from 'supertest';
import {settings} from '../src/common/settings.js';
import {connectStorage,User,Page} from '../src/database/index.js';
import {createApp} from '../src/index.js';
import {issueTicket} from '../src/helper/recovery.js';

let dir,db,app;
const post=(route,body,cookie='')=>request(app).post('/api/'+route).set('X-BlockNest','1').set('Cookie',cookie).send(body);
const get=(route,cookie='')=>request(app).get('/api/'+route).set('Cookie',cookie);
const cookies=res=>res.headers['set-cookie'].map(v=>v.split(';')[0]).join('; ');
before(async()=>{
  dir=await mkdtemp(join(tmpdir(),'store-'));
  db=await MongoMemoryServer.create({binary:{version:'7.0.26'},instance:{args:process.platform==='win32'?[]:['--nounixsocket']}});
  const config=settings({MONGODB_URI:db.getUri('single'),UPLOAD_DIR:dir});
  await connectStorage(config);
  app=createApp(config);
});
after(async()=>{await mongoose.disconnect();await db?.stop();if(dir)await rm(dir,{recursive:true,force:true});});

test('store setup, retained pages, reset, customer isolation and revocation',async()=>{
  const email='owner@example.com',password=randomUUID();
  const email2='customer@example.com';
  const member=await post('auth/register',{email,name:'Shop owner',password}).expect(201);
  const old=cookies(member);
  const shopper=cookies(await post('auth/register',{email:email2,name:'Customer',password}).expect(201));
  await post('auth/register',{email:'fake@example.com',name:'Test',role:'owner',password}).expect(422);
  const owner=member.body.user.id;
  await User.collection.updateOne({_id:new mongoose.Types.ObjectId(owner)},{$unset:{role:1,credentialVersion:1}});
  await Page.create({owner,name:'Legacy',filename:'index.html',html:'<h1>Original</h1>'});
  for(const route of ['admin/access','library','pages','blocks','media','ai']){
    await get(route).expect(401);
    await get(route,shopper).expect(403);
  }
  await post('pages',{},shopper).expect(403);
  await post('auth/forgot',{email}).expect(503);
  const fake=await issueTicket(email2);
  await post('auth/reset',{token:fake,setup:true,password}).expect(400);
  const one=await issueTicket(email,true);
  const two=await issueTicket(email2,true);
  const newPass=randomUUID();
  await post('auth/reset',{token:one,password:newPass,setup:true}).expect(204);
  await post('auth/reset',{token:two,password:newPass,setup:true}).expect(409);
  await assert.rejects(issueTicket('another@example.com',true));
  await get('admin/access',old).expect(401);
  await post('auth/refresh',{},old).expect(401);
  await post('auth/login',{email,password}).expect(401);
  const admin=cookies(await post('auth/login',{email,password:newPass}).expect(200));
  await get('admin/access',admin).expect(204);
  assert.equal((await get('pages',admin)).body.items[0].name,'Legacy');
  await get('admin/access',shopper).expect(403);
  const expired=await issueTicket(email);
  await User.updateOne({email},{resetUntil:new Date(0)});
  await post('auth/reset',{token:expired,password}).expect(400);
  const token=await issueTicket(email);
  const results=await Promise.all([post('auth/reset',{token,password}),post('auth/reset',{token,password})]);
  assert.deepEqual(results.map(r=>r.status).sort(),[204,400]);
  await get('admin/access',admin).expect(401);
  await post('auth/refresh',{},admin).expect(401);
  await post('auth/login',{email,password}).expect(200);
});
