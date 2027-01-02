import {queueBooking} from './shipping.js';
import {scope} from './sites.js';
import mongoose from 'mongoose';
import {createHmac,timingSafeEqual} from 'node:crypto';
import {z} from 'zod';
import {HttpError} from '../common/index.js';
import {Order,Event,razorReady} from './models.js';
import {transition,receipt} from './checkout.js';
import {changed} from './events.js';
const invalid=()=>new HttpError(400,'Payment verification failed.');
const match=(body,sig,key)=>{
 if(!key||!(/^[a-f0-9]{64}$/i.test(sig||'')))throw invalid();
 const expected=createHmac('sha256',key).update(body).digest();
 if(!timingSafeEqual(expected,Buffer.from(sig,'hex')))throw invalid();
};
export async function gateway(path,body){
 if(!razorReady())throw new HttpError(503,'Set Razorpay credentials first.');
 const basic=Buffer.from(process.env.RAZORPAY_KEY_ID+':'+process.env.RAZORPAY_KEY_SECRET).toString('base64');
 try{
   const res=await fetch('https://api.razorpay.com/v1/'+path,{method:body?'POST':'GET',redirect:'error',
    headers:{Authorization:'Basic '+basic,'Content-Type':'application/json'},body:body&&JSON.stringify(body),
    signal:AbortSignal.timeout(12000)});
   if(!res.ok)throw invalid();
   return await res.json();
 }catch{throw new HttpError(502,'Razorpay did not confirm the request. Check your order before retrying.');}
}
export async function createPayment(order){
 try{
  const p=await gateway('orders',{amount:order.total,currency:'INR',receipt:order.number});
  if(!/^order_\w+$/.test(p.id)||p.amount!==order.total||p.currency!=='INR')throw invalid();
  order.providerOrder=p.id;
  await order.save();
  return order;
 }catch(err){
  await mongoose.connection.transaction(async session=>{
    const current=await Order.findOne({_id:order.id,status:'pending'}).session(session);
    if(current){current.payment='failed';await transition(current,'cancelled',session);}
  });
  changed("catalog",order.site);throw err;
 }
}
async function settle(req,payment,eventId,type){
 const refund=type==='payment.refunded';
 if(!/^pay_\w+$/.test(payment?.id)||!/^order_\w+$/.test(payment.order_id))throw invalid();
 if(payment.status!==(refund?'refunded':'captured')||payment.currency!=='INR')throw invalid();
 await mongoose.connection.transaction(async session=>{
   const o=await Order.findOne({...scope(req),providerOrder:payment.order_id,method:'razorpay'}).session(session);
   if(!o||o.total!==payment.amount||(o.paymentId&&o.paymentId!==payment.id))throw invalid();
   if(eventId){
     const event=await Event.updateOne({_id:eventId},{$setOnInsert:{type,order:o.number}},{upsert:true,session});
     if(!event.upsertedCount)return;
   }
   if(o.payment==='refunded'||(!refund&&['paid','review'].includes(o.payment)))return;
   o.paymentId=payment.id;
   if(refund){
     o.payment='refunded';
     await transition(o,'refunded',session);
   }else if(o.released){
     o.payment='review';await transition(o,'cancelled',session);
   }else{
     o.payment='paid';o.set('mail.next',new Date());
     await queueBooking(o,session);await transition(o,'paid',session);
   }
 });
 changed('catalog',scope(req).site);
}
export const callback=z.strictObject({razorpay_payment_id:z.string().regex(/^pay_\w{1,64}$/),
 razorpay_order_id:z.string().regex(/^order_\w{1,64}$/),razorpay_signature:z.string().length(64)});
export async function verify(req,res){
 const {razorpay_payment_id:id,razorpay_order_id:ref,razorpay_signature:sig}=req.body;
 const order=await Order.findOne({...scope(req),providerOrder:ref,buyer:req.buyer});
 if(!order)throw invalid();
 match(order.providerOrder+'|'+id,sig,process.env.RAZORPAY_KEY_SECRET);
 const p=await gateway('payments/'+id);
 if(p.id!==id||p.order_id!==order.providerOrder)throw invalid();
 if(p.status==='captured')await settle(req,p,null,'payment.captured');
 res.json(receipt(await Order.findById(order.id)));
}
export async function webhook(req,res){
 if(!razorReady()||!Buffer.isBuffer(req.body))throw invalid();
 match(req.body,req.get('x-razorpay-signature'),process.env.RAZORPAY_WEBHOOK_SECRET);
 const eventId=req.get('x-razorpay-event-id');
 if(!/^[\w-]{1,120}$/.test(eventId||''))throw invalid();
 let data;
 try{data=JSON.parse(req.body);}catch{throw invalid();}
 if(['payment.captured','order.paid','payment.refunded'].includes(data?.event))
   await settle(req,data.payload?.payment?.entity,eventId,data.event);
 if(data?.event==='refund.processed'){
   const paymentId=data.payload?.refund?.entity?.payment_id;
   if(!/^pay_\w+$/.test(paymentId||''))throw invalid();
   const payment=await gateway('payments/'+paymentId);
   if(payment.status==='refunded')await settle(req,payment,eventId,'payment.refunded');
 }
 res.sendStatus(204);
}
