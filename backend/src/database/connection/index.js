import { access, constants, mkdir } from 'node:fs/promises';
import mongoose from 'mongoose';

export async function connectStorage(config) {
  await mkdir(config.uploadDir, { recursive: true });
  await checkUploads(config);
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000, bufferTimeoutMS: 2000 });
  await Promise.all(Object.values(mongoose.models).map(model => model.init()));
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
