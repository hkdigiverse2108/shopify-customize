import {before,after,test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import mongoose from 'mongoose';
import {MongoMemoryReplSet} from 'mongodb-memory-server-core';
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
  db=await MongoMemoryReplSet.create({binary:{version:'7.0.26'},replSet:{count:1,args:process.platform==='win32'?[]:['--nounixsocket']}});
  const config=settings({MONGODB_URI:db.getUri('single'),UPLOAD_DIR:dir});
  await connectStorage(config);
  app=createApp(config);
});
after(async()=>{await mongoose.disconnect();await db?.stop();if(dir)await rm(dir,{recursive:true,force:true});});

import {createHmac} from 'node:crypto';
import {Order,Settings,settings as paymentConfig} from '../src/store/models.js';
test('reading preferences never retriggers the exported storefront change stream',async()=>{
 const before=await paymentConfig();
 await new Promise(resolve=>setTimeout(resolve,10));
 await get('store/settings').expect(200);
 const after=await Settings.findById('store');
 assert.equal(after.updatedAt.getTime(),before.updatedAt.getTime());
});
import {Product} from '../src/database/index.js';
test('store-wide quotes, COD, stock, historical totals and verified webhook retry',async()=>{
 const email='owner@example.com',password=randomUUID();
 await post('auth/reset',{token:await issueTicket(email,true),setup:true,password}).expect(204);
 const owner=cookies(await post('auth/login',{email,password}).expect(200));
 const pay=(cod,fee,revision,razorpay=false)=>request(app).put('/api/admin/commerce/payments').set('X-BlockNest','1')
   .set('Cookie',owner).send({cod,fee,revision,razorpay}).expect(200);
 const product={slug:'shampoo',name:'Shampoo',description:'',images:[],published:true,variants:[{label:'100 ml',pricePaise:4000,stock:5}]};
 const p=(await post('admin/products',product,owner).expect(201)).body;
 const guest=cookies(await get('store/cart').expect(200));
 const lines=[{variant:p.variants[0]._id,qty:2}],method='cod';
 const buyerInfo={name:'Test customer',phone:'9876543210',address:'Test Address',city:'Anand',pin:'388001',email:'test@example.com'};
 const price=()=>post('store/quote',{lines,method},guest);
 await price().expect(409);
 await pay(true,5000,1);
 const body={lines,method,requestId:randomUUID(),quote:(await price().expect(200)).body.quote,buyerInfo};
 const buy=()=>post('store/orders',body,guest);
 await Product.updateOne({_id:p._id},{$set:{'variants.0.pricePaise':10000}});
 await buy().expect(409);
 await pay(true,2000,2);
 const updated=(await price().expect(200)).body;
 assert.equal(updated.total,22000);
 body.quote=updated.quote;
 await post('store/orders',{...body,total:1},guest).expect(422);
 const receipt=(await buy().expect(201)).body;
 assert.equal((await buy().expect(200)).body.number,receipt.number);
 assert.equal((await Product.findById(p._id)).variants[0].stock,3);
 await pay(false,0,3);
 await post('store/orders',{...body,requestId:randomUUID()},guest).expect(409);
 const actual=(await get('admin/commerce',owner)).body.orders;
 assert.equal(actual.length,1);assert.equal(actual[0].charge,2000);
 await get('admin/commerce').expect(401);
 const status=()=>request(app).patch('/api/admin/commerce/orders/'+receipt.number).set('X-BlockNest','1')
  .set('Cookie',owner).send({revision:1,status:'cancelled'});
 await status().expect(204);await status().expect(409);
 assert.equal((await Product.findById(p._id)).variants[0].stock,5);
 process.env.RAZORPAY_KEY_ID='rzp_test_local';process.env.RAZORPAY_KEY_SECRET=randomUUID();process.env.RAZORPAY_WEBHOOK_SECRET=randomUUID();
 await Order.create({method:'razorpay',total:10000,status:'pending',number:'test',payment:'pending',providerOrder:'order_test',key:'test'});
 const raw=JSON.stringify({event:'payment.captured',payload:{payment:{entity:{id:'pay_test',order_id:'order_test',amount:10000,status:'captured',currency:'INR'}}}});
 const hook=(event,signature)=>request(app).post('/api/store/razorpay/webhook').set('Content-Type','application/json')
  .set('x-razorpay-event-id',event).set('x-razorpay-signature',signature).send(raw);
 await hook('evt1','incorrect').expect(400);
 const sig=createHmac('sha256',process.env.RAZORPAY_WEBHOOK_SECRET).update(raw).digest('hex');
 for(const event of ['evt1','evt1','evt2'])await hook(event,sig).expect(204);
 assert.equal((await Order.findOne({number:'test'})).history.length,1);
});
