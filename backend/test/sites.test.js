import {before,after,test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import mongoose from 'mongoose';
import {MongoMemoryReplSet} from 'mongodb-memory-server-core';
import request from 'supertest';
import {settings} from '../src/common/settings.js';
import {connectStorage,Page} from '../src/database/index.js';
import {createApp} from '../src/index.js';
import {site} from '../src/store/site.js';
import {lookup} from '../src/store/sites.js';

let database,dir,web,config;
const agentCookie=res=>res.headers['set-cookie'].map(v=>v.split(';')[0]).join('; ');
const send=(app,path,body,cookie='',method='post')=>request(app)[method]('/api/'+path).set('Host','localhost:8090')
 .set('Cookie',cookie).set('X-BlockNest','1').send(body);
const get=(app,path,cookie='')=>request(app).get(path).set('Host','localhost:8090').set('Cookie',cookie);
before(async()=>{
 dir=await mkdtemp(join(tmpdir(),'multi-store-'));
 database=await MongoMemoryReplSet.create({binary:{version:'7.0.26'},replSet:{count:1,args:process.platform==='win32'?[]:['--nounixsocket']}});
 config=settings({MONGODB_URI:database.getUri('test'),UPLOAD_DIR:dir});
 await connectStorage(config);
 web=createApp(config);
});
after(async()=>{await mongoose.disconnect();await database?.stop();if(dir)await rm(dir,{recursive:true,force:true});});
test('self-service creators, website and customer boundaries, and standalone dashboard',async()=>{
 const creators=[];
 for(const name of ['Maker A','Maker B']){
   const login={email:randomUUID()+'@example.com',password:randomUUID()};
   const signed=await send(web,'auth/create-account',{...login,name}).expect(201);
   const cookie=agentCookie(signed);
   assert.equal(signed.body.user.role,'creator');
   const info=(await get(web,'/api/admin/releases',cookie).expect(200)).body;
   const app=site(config,'http://localhost:8090',info.websiteId);
   const owner=signed.body.user.id;
   assert.equal(String((await lookup(info.websiteId)).owner),owner);
   const admin=agentCookie(await send(app,'owner-login',login).expect(204));
   creators.push({owner,login,admin,app,cookie,info});
 }
 const [a,b]=creators;
 assert.notEqual(a.info.adminUrl,b.info.adminUrl);
 await get(a.app,'/admin').expect(302);
 await get(a.app,'/admin/dashboard.js').expect(401);
 await get(a.app,'/admin',a.admin).expect(200);
 await get(a.app,'/api/admin/commerce',b.admin).expect(401);
 await get(a.app,'/api/admin/commerce',a.cookie).expect(401);
 await send(a.app,'owner-login',b.login).expect(401);
 await send(a.app,'auth/create-account',{...a.login,name:'Buyer'}).expect(404);
 const customer={email:'buyer@example.com',password:randomUUID()};
 const buyer=agentCookie(await send(a.app,'auth/register',{...customer,name:'A Buyer'}).expect(201));
 await send(a.app,'owner-login',customer).expect(401);
 await get(a.app,'/api/admin/products',buyer).expect(401);
 await send(b.app,'auth/login',customer).expect(401);
 await get(b.app,'/api/store/mine',buyer).expect(401);
 const folder=await Page.create({owner:a.owner,folder:'Second',name:'Home',filename:'index.html'});
 await get(web,'/api/admin/releases',b.cookie).set('X-BlockNest-Page',folder.id).expect(404);
 const extra=(await get(web,'/api/admin/releases',a.cookie).set('X-BlockNest-Page',folder.id).expect(200)).body;
 assert.notEqual(extra.websiteId,a.info.websiteId);
 const second=site(config,'http://localhost:8090',extra.websiteId);
 await send(second,'owner-login',a.login).expect(204);
 await get(second,'/api/admin/commerce',a.admin).expect(401);
 const product={slug:'wash',name:'Wash',description:'',published:true,images:[],variants:[{pricePaise:10000,stock:4,label:'100 ml'}]};
 const item=(await send(a.app,'admin/products',product,a.admin).expect(201)).body;
 for(const app of [b.app,second]){
  assert.equal((await get(app,'/api/store/products')).body.items.length,0);
 }
 await send(b.app,'admin/products',product,b.admin).expect(201);
 await send(a.app,'admin/commerce/payments',{cod:true,fee:2000,razorpay:false,revision:1},a.admin,'put').expect(200);
 const args={method:'cod',lines:[{variant:item.variants[0]._id,qty:1}]};
 const quote=(await send(a.app,'store/quote',args).expect(200)).body;
 assert.equal(quote.total,12000);
 await send(b.app,'store/quote',args).expect(409);
 const buyerInfo={name:'Buyer',email:customer.email,address:'Test Street',phone:'9000000000',city:'Anand',pin:'388001'};
 const order=(await send(a.app,'store/orders',{...args,quote:quote.quote,requestId:randomUUID(),buyerInfo},buyer).expect(201)).body;
 assert.equal((await get(a.app,'/api/admin/commerce',a.admin)).body.orders.length,1);
 assert.equal((await get(b.app,'/api/admin/commerce',b.admin)).body.orders.length,0);
 assert.equal((await get(b.app,'/api/admin/commerce',b.admin)).body.people.length,0);
 const route='admin/commerce/orders/'+order.number;
 await send(b.app,route,{status:'packed',revision:1},b.admin,'patch').expect(409);
 for(const [i,status] of ['packed','shipped','delivered'].entries())await send(a.app,route,{status,revision:i+1},a.admin,'patch').expect(204);
 assert.equal((await get(a.app,'/api/admin/commerce',a.admin)).body.revenue,12000);
 await send(a.app,'admin/logout',{},a.admin).expect(204);
 await get(a.app,'/api/admin/me',a.admin).expect(401);
});
