import { existsSync,mkdirSync,readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { setTimeout as delay } from 'node:timers/promises';
import { backend,privateDir } from './config.mjs';
const require=createRequire(join(backend,'package.json'));

function installed(){
 const dir=join(process.env.ProgramFiles||'C:\\Program Files','MongoDB','Server');
 if(process.platform==='win32'&&existsSync(dir)){
  return readdirSync(dir).sort().reverse().map(v=>join(dir,v,'bin','mongod.exe')).find(existsSync);
 }
}
export async function startDatabase(){
 const {MongoMemoryServer}=require('mongodb-memory-server-core');
 const {mongo}=require('mongoose');
 const dbPath=join(privateDir,'mongo');
 mkdirSync(dbPath,{recursive:true});
 console.log('Starting persistent local MongoDB. First use may download the MongoDB binary.');
 const db=new MongoMemoryServer({
  binary:{version:'7.0.26',systemBinary:process.env.MONGOMS_SYSTEM_BINARY||installed()},
  instance:{port:27931,ip:'127.0.0.1',dbPath,storageEngine:'wiredTiger',replSet:'bn',portGeneration:false,
   args:process.platform==='win32'?[]:['--nounixsocket']}
 });
 const client=new mongo.MongoClient('mongodb://127.0.0.1:27931/?directConnection=true');
 try{
  await db.start(true);
  await client.connect();
  const admin=client.db('admin');
  try{await admin.command({replSetGetStatus:1});}
  catch(e){
    if(e.code!==94)throw e;
    await admin.command({replSetInitiate:{_id:'bn',members:[{_id:0,host:'127.0.0.1:27931'}]}});
  }
  for(let i=0;i<100;i++){
    if((await admin.command({hello:1})).isWritablePrimary)return ()=>db.stop({doCleanup:false});
    await delay(300);
  }
  throw Error('Local MongoDB could not elect a primary.');
 }catch(e){
  await db.stop({doCleanup:false});
  throw e;
 }finally{await client.close();}
}
