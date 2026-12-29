import { model } from 'mongoose';
import { ownedRecord, content } from './owned-record.js';

export const ReusableBlock = model('ReusableBlock', ownedRecord({
  kind: { type: String, enum: ['block', 'section'], required: true }, ...content
}));
