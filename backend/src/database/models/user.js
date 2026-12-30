// Modified for BlockNest Store — Stage 1, owner and customer access.
import { Schema, model } from 'mongoose';

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
  role: { type: String, enum: ['owner', 'creator', 'customer'], default: 'customer', required: true },
  scope: {type:String,default:null,immutable:true},
  credentialVersion: {type: Number, default: 0},
  resetDigest: {type: String, select: false},
  resetUntil: {type: Date, select: false},
  setupDigest: {type: String, select: false},
  setupUntil: {type: Date, select: false},
  passwordHash: { type: String, required: true, select: false }
}, { timestamps: true, strict: 'throw' });

userSchema.index({email:1,scope:1},{unique:true});
// The partial index also guards concurrent setup attempts on different accounts.
userSchema.index({role: 1}, {unique: true, partialFilterExpression: {role: 'owner'}});
userSchema.index({resetDigest: 1}, {unique: true, sparse: true});
userSchema.index({setupDigest: 1}, {unique: true, sparse: true});
export const User = model('User', userSchema);
