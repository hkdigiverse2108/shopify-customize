import { Schema,model } from 'mongoose';

const variant=new Schema({
  units:Number,mrp:Number,best:Boolean,
  label:{type:String,required:true},
  pricePaise:{type:Number,required:true,min:1},
  stock:{type:Number,required:true,min:0}
},{strict:'throw'});

const schema=new Schema({
  site:{type:String,default:null,immutable:true},
  owner:{type:Schema.Types.ObjectId,ref:'User',required:true,immutable:true},
  name:{type:String,required:true},
  category:String,badge:String,tagline:String,quality:String,video:String,gst:Number,hsn:String,mrp:Number,
  stockMode:String,pieces:Number,display:Schema.Types.Mixed,
  slug:{type:String,required:true},
  description:{type:String,default:''},
  published:{type:Boolean,default:false},
  images:[{type:Schema.Types.ObjectId,ref:'Media'}],
  variants:{type:[variant],validate:v=>v.length>0},
  revision:{type:Number,default:1},
  archived:{type:Boolean,default:false}
},{timestamps:true,strict:'throw'});
schema.index({slug:1,site:1},{unique:true,partialFilterExpression:{archived:false}});
schema.index({owner:1,archived:1,updatedAt:-1});
schema.index({published:1,archived:1,name:1});
schema.index({images:1});
export const Product=model('Product',schema);
