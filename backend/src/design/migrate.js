import mongoose from 'mongoose';
import {initApp} from '../helper/startup.js';
import {Page} from '../database/index.js';
import {toDesign} from './pages.js';

await initApp();
const backup=mongoose.connection.collection('page_backup_v1');
const mode=process.argv[2]||'check';
if(!['check','apply','restore'].includes(mode))throw Error('Use check, apply or restore');
let count=0,failed=0;
try{
 if(mode==='restore'){
   for await(const page of backup.find()){
     const r=await Page.collection.replaceOne({_id:page._id,revision:page.revision,'design.version':1},page);
     count+=r.modifiedCount;
   }
 }else for await(const page of Page.collection.find({design:{$exists:false}})){
   try{
     const design=toDesign(page);
     if(mode==='apply'){
       await backup.updateOne({_id:page._id},{$setOnInsert:page},{upsert:true});
       const result=await Page.collection.updateOne({_id:page._id,revision:page.revision,design:{$exists:false}},
        {$set:{design},$unset:{html:'',css:'',rules:''}});
       if(!result.modifiedCount)throw Error('Record changed concurrently');
     }
     count++;
   }catch(e){failed++;console.error(String(page._id),e.message);}
 }
 console.log({mode,count,failed});
 if(failed)process.exitCode=1;
}finally{await mongoose.disconnect();}
