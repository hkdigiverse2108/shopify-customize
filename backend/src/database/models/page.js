// Modified for BlockNest Local Studio on 29 December 2026.
import { model,Schema } from 'mongoose';
import { ownedRecord, content } from './owned-record.js';

export const Page = model('Page', ownedRecord({ ...content,design:{type:Schema.Types.Mixed,select:false}, css:{type:String,select:false,default:''},filename:String, preset:String, template:String }));
