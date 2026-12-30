import {staffMedia} from '../../store/company.js';
import {scope} from '../../store/sites.js';
import {changed} from '../../store/events.js';
import {Order} from '../../store/models.js';
import { Product, Media } from '../../database/index.js';
import { HttpError } from '../../common/index.js';
import { sendImage } from '../media/index.js';

const visible={archived:false,published:true};
const mine=req=>({...scope(req),owner:req.user._id,archived:false});
const publicFields='name slug description images variants';
const missing=()=>new HttpError(404,'Product unavailable.');
const stale=()=>new HttpError(409,'This product changed. Reload the catalog and try again.');
const select=(req)=>({...mine(req),_id:req.params.id});

export async function catalog(req,res){
  const items=await Product.find({...visible,...scope(req)}).select(publicFields).sort({name:1,_id:1}).lean();
  res.json({items});
}
export async function details(req,res){
  if(!/^[a-z0-9-]{1,90}$/.test(req.params.slug))throw missing();
  const item=await Product.findOne({...visible,...scope(req),slug:req.params.slug}).select(publicFields).lean();
  if(!item)throw missing();
  res.json(item);
}
export async function image(req,res){
  const product=await Product.findOne({...visible,...scope(req),images:req.params.id}).select('owner').lean();
  if(!product)throw missing();
  const record=await Media.findOne({_id:req.params.id,owner:product.owner}).select('+storageKey').lean();
  if(!record)throw missing();
  await sendImage(req,res,record);
}
export async function list(req,res){
  const items=await Product.find(mine(req)).sort({updatedAt:-1}).lean();
  res.json({items});
}
async function checkedFields(req,prior){
  const {revision,...fields}=req.body;
  const count=await Media.countDocuments({...await staffMedia(req),_id:{$in:fields.images},owner:req.user._id});
  if(count!==fields.images.length)throw new HttpError(422,'Select images from your own media library.');
  for(const v of fields.variants){
    if(v._id&&!prior?.variants.some(old=>String(old._id)===v._id))throw new HttpError(422,'Unknown product variant.');
  }
  if(prior){
    const removed=prior.variants.filter(v=>!fields.variants.some(r=>r._id===String(v._id)));
    if(removed.length&&await Order.exists({...scope(req),'lines.variant':{$in:removed.map(v=>String(v._id))},status:'pending'}))throw new HttpError(409,'A pending order needs this size. Set its stock to zero instead.');
  }
  return fields;
}
async function write(action){
  try{return await action();}
  catch(err){
    if(err.code===11000)throw new HttpError(409,'This product URL is already used. Choose another slug.');
    throw err;
  }
}
export async function create(req,res){
  const fields=await checkedFields(req);
  const product=await write(()=>Product.create({...fields,...scope(req),owner:req.user._id}));
  changed();
  res.status(201).json(product);
}
export async function update(req,res){
  const filter={...select(req),revision:req.body.revision};
  const prior=await Product.findOne(filter).lean();
  if(!prior)throw stale();
  const fields=await checkedFields(req,prior);
  const product=await write(()=>Product.findOneAndUpdate(filter,{$set:fields,$inc:{revision:1}},
    {returnDocument:'after',runValidators:true}));
  if(!product)throw stale();
  changed();
  res.json(product);
}
export async function remove(req,res){
  const item=await Product.findOneAndUpdate({...select(req),revision:req.body.revision},
    {$set:{archived:true,published:false},$inc:{revision:1}});
  if(!item)throw stale();
  changed();
  res.sendStatus(204);
}
