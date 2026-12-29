import { model } from 'mongoose';
import { ownedRecord } from './owned-record.js';

export const Folder = model('Folder',ownedRecord({ area:{type:String,enum:['media','pages'],required:true} }));
