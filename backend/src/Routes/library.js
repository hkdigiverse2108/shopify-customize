// Modified for BlockNest Local Studio on 29 December 2026.
// Modified for BlockNest Store — Stage 1, owner and customer access.
import { Router, json } from 'express';
import { toolRouter } from './tools.js';
import { requireUser, requireOwner, limitRequests } from '../helper/index.js';
import { Page, ReusableBlock, Media, Folder } from '../database/index.js';
import { libraryController as library, mediaController as media, openverseController } from '../controllers/index.js';
import * as rules from '../validation/index.js';
import { HttpError } from '../common/index.js';

const { validate } = rules;

export function libraryRouter() {
  const router=Router();
  router.param('id',rules.validateId);
  router.use(requireUser,requireOwner,(req,res,next)=>{
    const owner = req.get('x-blocknest-owner');
    if (owner && owner!==String(req.user._id)) throw new HttpError(403,'Account changed. Reload the editor.');
    next();
  });
  router.get('/media/:id/content',limitRequests(600,60000),media.serveMedia);
  router.get('/openverse/:imageId/thumbnail',limitRequests(180,60000),openverseController.thumbnail);
  router.use(limitRequests(300,60000),json({limit:'10mb',inflate:false}));
  router.get('/library',library.overview);
  router.get('/pages',library.list(Page));
  router.get('/pages/:id',library.getContent(Page));
  router.get('/pages/:id/preview',library.getContent(Page));
  router.post('/pages',validate(rules.createPage),library.newPage);
  router.put('/pages/:id',validate(rules.savePage),library.updatePage);
  router.patch('/pages/:id',validate(rules.editPage),library.renamePage);
  router.post('/pages/:id/duplicate',validate(rules.editPage),library.duplicate);
  router.delete('/pages/:id',validate(rules.remove),library.remove(Page));
  router.get('/blocks',library.list(ReusableBlock));
  router.get('/blocks/:id',library.getContent(ReusableBlock));
  router.post('/blocks',validate(rules.createBlock),library.newBlock);
  router.patch('/blocks/:id',validate(rules.editBlock),library.renameBlock);
  router.delete('/blocks/:id',validate(rules.remove),library.remove(ReusableBlock));
  router.get('/folders',library.list(Folder));
  router.post('/folders',validate(rules.createFolder),library.newFolder);
  router.get('/media',library.list(Media));
  router.post('/media',limitRequests(30,60000),media.receive,validate(rules.mediaFields),media.createMedia);
  router.patch('/media/:id',validate(rules.editMedia),media.renameMedia);
  router.delete('/media/:id',validate(rules.remove),media.removeMedia);
  router.post('/openverse',limitRequests(15,60000),validate(rules.searchFields),openverseController.search);
  router.use(toolRouter());
  return router;
}
