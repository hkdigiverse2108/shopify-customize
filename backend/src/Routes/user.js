import { Router } from 'express';
import { userController } from '../controllers/index.js';
import { requireUser } from '../helper/index.js';

export function userRouter() {
  const router = Router();
  router.get('/session', userController.session);
  router.get('/me', requireUser, userController.me);
  return router;
}
