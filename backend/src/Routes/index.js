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
  router.use(requestPolicy, cookieParser());
  router.use('/auth', authRouter());
  router.use('/admin',requireUser,requireOwner);
  router.get('/admin/access',adminController.access);
  router.use(libraryRouter());
  return router;
}
