import { Router } from 'express';
import { toolsController } from '../controllers/index.js';
import { limitRequests } from '../helper/index.js';
import { validate, requestAI, requestCode, requestEmbed } from '../validation/index.js';

// Mounted under the authenticated library router, after origin, owner and JSON checks.
export function toolRouter() {
  const router = Router();
  router.post('/validate', limitRequests(60,60000), validate(requestCode), toolsController.validateSource);
  router.get('/ai', toolsController.aiStatus);
  router.post('/ai', limitRequests(8,60000), validate(requestAI), toolsController.generate);
  router.post('/oembed', limitRequests(20,60000), validate(requestEmbed), toolsController.embed);
  return router;
}
