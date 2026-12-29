// Modified for BlockNest Store — Stage 1, owner and customer access.
import { Schema, model } from 'mongoose';

const sessionSchema = new Schema({
  user: { type: Schema.Types.ObjectId, required: true, ref: 'User', index: true },
  credentialVersion: {type: Number, default: 0},
  accessHash: { type: String, required: true, unique: true },
  refreshHash: { type: String, required: true, unique: true },
  accessUntil: { type: Date, required: true },
  expiresAt: { type: Date, required: true, expires: 0 }
}, { timestamps: true, strict: 'throw' });

export const Session = model('Session', sessionSchema);
