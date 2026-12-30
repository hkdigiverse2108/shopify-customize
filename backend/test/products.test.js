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
import {connectStorage} from '../src/database/index.js';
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

test('owner catalog, published variants, guest visibility and conflicting changes',async()=>{
  const email='owner@example.com',password=randomUUID();
  const shopper=cookies(await post('auth/register',{email:'guest@example.com',name:'Shopper',password}).expect(201));
  const token=await issueTicket(email,true);
  await post('auth/reset',{token,setup:true,password}).expect(204);
  const owner=cookies(await post('auth/login',{email,password}).expect(200));
  const admin='admin/products',store='store/products';
  const size={label:'100 ml',pricePaise:24950,stock:12};
  const draft={slug:'aloe-face-wash',name:'Aloe Face Wash',published:false,description:'Gentle cleanser',
    images:[],variants:[size,{label:'200 ml',pricePaise:45000,stock:3}]};
  await get(admin).expect(401);
  await post(admin,draft,shopper).expect(403);
  for(const change of [{images:[new mongoose.Types.ObjectId().toString()]},{variants:[size,size]},
    {variants:[{...size,stock:-1}]},{variants:[{...size,pricePaise:1.5}]},{name:'<script>'}]){
    await post(admin,{...draft,...change},owner).expect(422);
  }
  const product=(await post(admin,draft,owner).expect(201)).body;
  await post(admin,draft,owner).expect(409);
  const endpoint='/api/'+admin+'/'+product._id;
  const change=(method,body,user=owner)=>request(app)[method](endpoint).set('X-BlockNest','1').set('Cookie',user).send(body);
  const page=store+'/'+draft.slug;
  await get(page).expect(404);
  assert.deepEqual((await get(store)).body.items,[]);
  const publish={...draft,published:true,variants:product.variants,revision:product.revision};
  await change('put',publish,shopper).expect(403);
  await change('put',publish).expect(200);
  await change('put',publish).expect(409);
  const result=(await get(page).expect(200)).body;
  assert.deepEqual(result.variants,product.variants);
  assert.equal(result.owner,undefined);
  assert.equal((await get(store)).body.items.length,1);
  await change('delete',{revision:1}).expect(409);
  await change('delete',{revision:2}).expect(204);
  await get(page).expect(404);
  assert.deepEqual((await get(admin,owner)).body.items,[]);
  await post(admin,draft,owner).expect(201);
});
