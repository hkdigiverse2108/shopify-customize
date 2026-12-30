// Modified for BlockNest Store — Stage 1, owner and customer access.
import { Router, json } from 'express';
import { authController } from '../controllers/index.js';
import { limitRequests } from '../helper/index.js';
import { validate, register, login, empty, recoveryRequest, recoverySubmit } from '../validation/index.js';
import { userRouter } from './user.js';

export function authRouter() {
  const router = Router();
  const credentials = limitRequests(20, 15 * 60_000);
  router.use(limitRequests(180, 60_000), json({ limit: '8kb', inflate: false }));
  router.post('/create-account',credentials,validate(register),(req,res,next)=>{
    if(req.app.locals.storefrontOnly)return res.sendStatus(404);
    req.createBuilder=true;next();
  },authController.register);
  router.post('/register', credentials, validate(register), authController.register);
  router.post('/login', credentials, validate(login), authController.login);
  router.post('/refresh', limitRequests(30, 60_000), validate(empty), authController.refresh);
  router.post('/logout', validate(empty), authController.logout);
  router.post('/forgot',limitRequests(5,900000),validate(recoveryRequest),authController.forgot);
  router.post('/reset',limitRequests(12,900000),validate(recoverySubmit),authController.reset);
  router.use(userRouter());
  return router;
}
