import { serveSEO } from './seo.js';
import express from 'express';
import { readFile } from 'node:fs/promises';
import { Product } from '../database/index.js';
import { Record } from './records.js';
import { Carrier } from './shipping.js';
import { Order, Settings } from './models.js';
import { changed } from './events.js';
import { initApp } from '../helper/startup.js';
import { site } from './site.js';
import { startJobs } from './notifications.js';
import { fileURLToPath } from 'node:url';
const config = await initApp();
const { websiteId } = JSON.parse(await readFile(new URL('../../website.json', import.meta.url), 'utf8'));
if (!/^(store|[a-f0-9]{24})$/.test(websiteId)) throw Error('Invalid BlockNest website ID.');
const app = site(config, config.publicUrl, websiteId);
const dist = new URL('../../../frontend/dist/', import.meta.url);
const html = await readFile(new URL('index.html', dist), 'utf8');
app.locals.site =
  process.env.STORE_NAME ||
  html
    .match(/<title\b[^>]*>([^<]+)<\/title>/i)?.[1]
    ?.trim()
    .slice(0, 160);
app.use(async (req, res, next) => {
  if (!(await serveSEO(req, res, fileURLToPath(dist)))) next();
});
app.use(express.static(fileURLToPath(dist)));
// The exported server and the editor run in different processes. Forward
// changes committed in the shared replica set to this server's SSE clients.
function watch(model, type) {
  const changes = model.watch();
  changes.on('change', (event) => {
    if (
      type === 'payments' &&
      event.operationType === 'update' &&
      !Object.hasOwn(event.updateDescription.updatedFields, 'revision')
    )
      return;
    changed(type);
  });
  changes.once('error', async () => {
    await changes.close().catch(() => {});
    setTimeout(() => watch(model, type), 5000);
  });
}
watch(Order, 'operations');
watch(Record, 'operations');
watch(Product, 'catalog');
watch(Settings, 'payments');
watch(Carrier, 'operations');
if (process.env.RUN_STORE_JOBS === '1') startJobs(config, websiteId);
app.listen(config.port, () => console.log('Storefront ready at', config.publicUrl));
