import {siteId} from './sites.js';
import {Router,json,raw} from 'express';
import {validate} from '../validation/index.js';
import {limitRequests} from '../helper/security.js';
import {stream} from './events.js';
import {basket,pricing,checkout,cart,identify,place,quote} from './checkout.js';
import {dashboard,paymentSettings,changeStatus,history} from './admin.js';
import {callback,verify,webhook} from './payments.js';
import {settings,publicSettings} from './models.js';
export function hooks(router){
 router.post('/store/razorpay/webhook',limitRequests(180,60000),raw({type:'application/json',limit:'128kb'}),webhook);
}
export function ownerStore(router){
 const admin=Router();
 admin.use(limitRequests(120,60000),json({limit:'16kb'}));
 admin.get('/',dashboard);
 admin.put('/payments',paymentSettings);
 admin.patch('/orders/:number',changeStatus);
 router.use('/admin/commerce',admin);
}
export function commerce(router){
 const shop=Router();
 shop.get('/events',limitRequests(60,60000),stream);
 shop.use(limitRequests(240,60000),json({limit:'24kb'}));
 shop.get('/settings',async(req,res)=>res.json(publicSettings(await settings(siteId(req)))));
 shop.get('/cart',identify,cart);
 shop.put('/cart',identify,validate(basket),cart);
 shop.get('/mine',identify,history);
 shop.post('/quote',validate(pricing),quote);
 shop.post('/orders',limitRequests(15,60000),identify,validate(checkout),place);
 shop.post('/verify',identify,validate(callback),verify);
 router.use('/store',shop);
}
