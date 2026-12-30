// Modified for BlockNest Local Studio on 29 December 2026.
import { Schema } from 'mongoose';

export function ownedRecord(fields) {
  const schema = new Schema({
    owner: { type: Schema.Types.ObjectId, required: true, immutable: true, ref: 'User' },
    name: { type: String, required: true, trim: true, maxlength: 180 },
    folder: { type:String, default:'' },
    pathKey: String,
    revision: { type:Number, default:1 },
    ...fields
  }, { timestamps: true, minimize:false, strict: 'throw' });
  schema.index({ owner: 1, updatedAt: -1, _id: -1 });
  schema.index({ owner:1, pathKey:1 }, { unique:true, partialFilterExpression:{pathKey:{$type:'string'}} });
  return schema;
}

export const content = {
  html: { type:String, select:false, default:'' },
  rules: { type:[Schema.Types.Mixed], select:false, default:[] }
};
