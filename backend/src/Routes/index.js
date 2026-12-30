// Modified for BlockNest Local Studio on 29 December 2026.
import {companyRoutes} from '../store/company.js';
import {builderSite} from '../store/sites.js';
import {projectRoutes} from '../design/projects.js';
import {customRouter} from '../release/custom.js';
import {releases} from '../release/routes.js';
import {oauth} from '../release/gitAccess.js';
import {hooks,ownerStore,commerce} from '../store/routes.js';
// Modified for BlockNest Store Stage 2 — product catalog.
import { productsRouter, storefrontRouter } from './products.js';
// Modified for BlockNest Store — Stage 1, owner and customer access.
import { Router } from 'express';
import cookieParser from 'cookie-parser';
import { requestPolicy } from '../helper/index.js';
import { requireUser, requireOwner } from '../helper/auth.js';
import { adminController } from '../controllers/index.js';
import { authRouter } from './auth.js';
import { libraryRouter } from './library.js';

export function apiRouter() {
  const router = Router();
  hooks(router);
  router.get('/github/callback',cookieParser(),oauth);
  router.use(requestPolicy, cookieParser());
  router.use('/auth', authRouter());
  router.use('/admin',requireUser,requireOwner,builderSite);
  const preview=Router({mergeParams:true});
  preview.use(requireUser,requireOwner,builderSite);
  preview.use((req,res,next)=>(req.method==='GET'||(req.method==='POST'&&req.path==='/store/quote'))?next():res.sendStatus(405));
  commerce(preview);
  preview.use('/store',storefrontRouter());
  router.use('/preview/:pageRef',preview);
  router.get('/admin/access',adminController.access);
  ownerStore(router);
  router.use('/admin/companies',companyRoutes(true));
  router.use('/admin/projects',projectRoutes());
  router.use('/admin/custom',customRouter());
  router.use('/admin/releases',releases());
  commerce(router);
  router.use('/admin/products',productsRouter());
  router.use('/store',storefrontRouter());
  router.use(libraryRouter());
  return router;
}
