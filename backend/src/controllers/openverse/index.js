import { openverseThumbnail, searchOpenverse } from '../../helper/index.js';

export async function thumbnail(req, res) {
  const bytes=await openverseThumbnail(req.params.imageId);
  res.type('image/webp').send(bytes);
}

export async function search(req, res) {
  res.json(await searchOpenverse(req.body));
}
