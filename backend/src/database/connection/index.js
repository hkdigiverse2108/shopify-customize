// Modified for BlockNest Local Studio on 29 December 2026.
import {prepareReplica} from "../replica.js";
import { access, constants, mkdir } from 'node:fs/promises';
import mongoose from 'mongoose';

export async function connectStorage(config) {
  await mkdir(config.uploadDir, { recursive: true });
  await checkUploads(config);
  await prepareReplica(config.mongoUri);
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000, bufferTimeoutMS: 2000 });
  await Promise.all(Object.values(mongoose.models).map(model => model.init()));
  // Upgrade the two legacy global uniqueness constraints only after scoped indexes exist.
  for(const [name,field,scope] of [['Product','slug','site'],['User','email','scope']]){
    const model=mongoose.models[name];
    if(!model)continue;
    const indexes=await model.listIndexes();
    if(indexes.some(i=>i.unique&&i.key[field]===1&&i.key[scope]===1)&&
       indexes.some(i=>i.unique&&i.name===field+'_1'&&Object.keys(i.key).length===1)){
      await model.collection.dropIndex(field+'_1').catch(err=>{if(err.code!==27)throw err;});
    }
  }
}

function checkUploads(config) {
  return access(config.uploadDir, constants.W_OK | constants.X_OK);
}

export async function isReady(config) {
  if (mongoose.connection.readyState !== 1) return false;
  try {
    await Promise.all([mongoose.connection.db.command({ ping: 1 }, { timeoutMS: 2000 }), checkUploads(config)]);
    return true;
  } catch {
    return false;
  }
}
