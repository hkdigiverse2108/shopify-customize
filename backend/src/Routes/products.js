import { Router,json } from 'express';
import { limitRequests } from '../helper/security.js';
import * as products from '../controllers/products/index.js';
import { validate,validateId,remove } from '../validation/index.js';
import { productCreate,productUpdate } from '../validation/product.js';

export function productsRouter(){
  const router=Router();
  router.param('id',validateId);
  router.use(limitRequests(120,60000),json({limit:'256kb',inflate:false}));
  router.get('/',products.list);
  router.post('/',validate(productCreate),products.create);
  router.put('/:id',validate(productUpdate),products.update);
  router.delete('/:id',validate(remove),products.remove);
  return router;
}
export function storefrontRouter(){
  const router=Router();
  router.param('id',validateId);
  router.get('/images/:id',limitRequests(600,60000),products.image);
  router.use(limitRequests(180,60000));
  router.get('/products',products.catalog);
  router.get('/products/:slug',products.details);
  return router;
}
