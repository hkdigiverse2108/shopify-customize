import { model } from 'mongoose';
import { ownedRecord, content } from './owned-record.js';

export const Page = model('Page', ownedRecord({ ...content, css:{type:String,select:false,default:''},filename:String, preset:String, template:String }));
