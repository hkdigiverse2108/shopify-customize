import mongoose from 'mongoose';
// Only bootstrap the bundled Compose server, never a user-supplied connection.
export async function prepareReplica(uri){
 if(uri!=='mongodb://mongodb:27017/blocknest?replicaSet=bn'||process.env.BN_INIT_RS!=='1')return;
 const client=new mongoose.mongo.MongoClient('mongodb://mongodb:27017/?directConnection=true');
 try{
  await client.connect();
  const admin=client.db('admin');
  try{await admin.command({replSetGetStatus:1});}
  catch(e){
   if(e.code!==94)throw e;
   await admin.command({replSetInitiate:{_id:'bn',members:[{_id:0,host:'mongodb:27017'}]}});
  }
  for(let i=0;i<70;i++){
   if((await admin.command({hello:1})).isWritablePrimary)return;
   await new Promise(done=>setTimeout(done,500));
  }
  throw Error('Waiting for a primary');
 }finally{await client.close();}
}
