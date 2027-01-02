import { model } from 'mongoose';
import { ownedRecord } from './owned-record.js';

export const Media = model('Media', ownedRecord({
  store: String,
  storageKey: { type: String, required: true, select: false, match: /^[a-f0-9]{32}$/, unique: true },
  bytes: { type: Number, min: 0, required: true },
  mime: { type: String, required: true },
  width:Number, height:Number
}));
