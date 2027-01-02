// Branded Stores edition. All business records belong to the new site.
import {syncStock} from '../store/stock.js';
import {Types} from 'mongoose';
import {z} from 'zod';
import {Website} from '../store/sites.js';
import {Product,Media,Page} from '../database/index.js';
import {Settings,Order} from '../store/models.js';
import {HttpError} from '../common/index.js';
import {productCreate} from '../validation/product.js';
import {brandSchema} from '../store/brand.js';
import {createPage} from '../validation/index.js';
export const importSchema=z.strictObject({
 pages:z.array(createPage).min(1).max(30),
 brand:brandSchema.optional(),
 catalog:z.strictObject({products:z.array(productCreate).min(1).max(24),cod:z.boolean(),fee:z.number().int().min(0).max(10000000)}).optional()
});
export async function provision(owner,{pages,brand,catalog},session){
 const folder=pages[0].folder;
 if(!folder||pages.some(p=>p.folder!==folder))throw new HttpError(422,'Choose one new folder for the website.');
 const key=folder.toLowerCase();
 if(await Website.exists({owner,folder:key}).session(session)||await Page.exists({owner,folder}).collation({locale:'en',strength:2}).session(session))
   throw new HttpError(409,'This website folder is already in use. Choose a new folder.');
 const id=new Types.ObjectId().toString();
 await new Website({_id:id,owner,folder:key,label:brand?.name||folder,brand}).save({session});
 if(catalog){
   for(const p of catalog.products){
    if(p.display||p.video?.startsWith('video:')||(p.stockMode==='shared'&&p.pieces==null))throw new HttpError(422,'Add linked media and product sections in admin after import. Set stock for shared packs.')
    syncStock(p)
   }
   const media=[...new Set(catalog.products.flatMap(p=>p.images))];
   if(media.length!==await Media.countDocuments({owner,_id:{$in:media}}).session(session))throw new HttpError(422,'Use your own product images.');
   if(catalog.products.some(p=>p.variants.some(v=>v._id)))throw new HttpError(422,'Imported variants must have new IDs.');
   await Product.insertMany(catalog.products.map(p=>({...p,owner,site:id})),{session,ordered:true});
   await new Settings({_id:id,cod:catalog.cod,fee:catalog.fee}).save({session});
 }
 return id;
}
export async function undoWebsite(owner,group,session){
 if(!group.site)return;
 const site=group.site;
 const row=await Website.findOne({_id:site,owner}).session(session);
 if(!row||await Order.exists({site}).session(session)||
   await Product.exists({site}).session(session)||await Settings.exists({_id:site,revision:{$gt:1}}).session(session)||
   await Page.exists({owner,folder:row.folder,_id:{$nin:group.ids}}).collation({locale:'en',strength:2}).session(session))
   throw new HttpError(409,'The website now has store data or additional pages. Undo is unavailable.');
 await Settings.deleteOne({_id:site},{session});
 await Website.deleteOne({_id:site,owner},{session});
}
