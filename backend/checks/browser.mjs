import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import request from 'supertest';
import { settings } from '../src/common/settings.js';
import { connectStorage, Page } from '../src/database/index.js';
import { createApp } from '../src/index.js';
import { site } from '../src/store/site.js';
import { lookup } from '../src/store/sites.js';

let database, dir, web, config;
const agentCookie = (res) => res.headers['set-cookie'].map((v) => v.split(';')[0]).join('; ');
const send = (app, path, body, cookie = '', method = 'post') =>
  request(app)
    [method]('/api/' + path)
    .set('Host', 'localhost:8090')
    .set('Cookie', cookie)
    .set('X-BlockNest', '1')
    .send(body);
const get = (app, path, cookie = '') =>
  request(app).get(path).set('Host', 'localhost:8090').set('Cookie', cookie);
import { chromium } from '../../frontend/node_modules/playwright/index.mjs';
import express from 'express';
import { readFile } from 'node:fs/promises';
let browser, server;
try {
  dir = await mkdtemp(join(tmpdir(), 'browser-'));
  database = await MongoMemoryReplSet.create({
    binary: { version: '7.0.26' },
    replSet: { count: 1, args: process.platform === 'win32' ? [] : ['--nounixsocket'] },
  });
  config = settings({ MONGODB_URI: database.getUri('browser'), UPLOAD_DIR: dir });
  await connectStorage(config);
  web = createApp(config);
  const login = { email: 'owner@example.com', password: randomUUID() };
  const signup = await send(web, 'auth/create-account', { ...login, name: 'Forest Soap' }).expect(201);
  const { websiteId } = (await get(web, '/api/admin/releases', agentCookie(signup))).body;
  const url = 'http://localhost:8090';
  const app = site(config, url, websiteId);
  const admin = agentCookie(await send(app, 'owner-login', login).expect(204));
  const p = (
    await send(
      app,
      'admin/products',
      {
        name: 'Cedar soap',
        category: 'Soap',
        slug: 'cedar',
        gst: 5,
        hsn: '3401',
        description: 'Handmade',
        published: true,
        images: [],
        variants: [{ pricePaise: 25000, label: '100g', stock: 10 }],
      },
      admin,
    ).expect(201)
  ).body;
  await send(
    app,
    'admin/commerce/payments',
    { cod: true, fee: 1000, razorpay: false, revision: 1 },
    admin,
    'put',
  ).expect(200);
  const record = (kind, value) => send(app, 'admin/commerce/records', { kind, value }, admin).expect(204);
  await record('coupon', {
    code: 'SAVE',
    mode: 'Percent',
    amount: 10,
    minimum: 10000,
    cap: 0,
    limit: 1,
    products: [p._id],
    active: true,
  });
  await record('rewards', {
    shipping: 2000,
    freeAt: 30000,
    extraAt: 0,
    percent: 0,
    giftAt: 0,
    gifts: [],
    prepaid: 0,
  });
  const css = await readFile('../frontend/src/features/store/Shop/catalog.css', 'utf8');
  app.get('/', (_, res) =>
    res.send(
      '<section data-store="list"></section><section data-store="inquiry"></section><script type="module">import {connectStore} from "/services/storefront.js";connectStore(document,' +
        JSON.stringify(css) +
        ')</script>',
    ),
  );
  app.use('/services', express.static('../frontend/src/services'));
  server = app.listen(8090);
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  const panel = await browser.newPage({ viewport: { width: 1440, height: 960 } }),
    shop = await browser.newPage();
  const errs = [];
  for (const page of [panel, shop]) {
    page.setDefaultTimeout(9000);
    page.on('pageerror', (e) => {
      errs.push(e.message);
      console.log('JS error', e.message);
    });
    page.on('response', async (r) => {
      if (r.status() >= 400) console.log(r.url(), r.status(), (await r.text().catch(() => '')).slice(0, 150));
    });
  }
  await panel.goto(url + '/admin/login');
  for (const k in login) await panel.fill('[name=' + k + ']', login[k]);
  await panel.click('[type=submit]');
  await panel.getByText('Order value', { exact: true }).waitFor();
  await shop.goto(url);
  await shop.getByText('View product').click();
  await shop.getByText('Add to cart').click();
  await shop.getByText('Checkout', { exact: true }).click();
  const buyerInfo = {
    name: 'Test buyer',
    phone: '9876543210',
    pin: '395001',
    city: 'Surat',
    address: 'Test address',
    email: 'buyer@example.com',
  };
  for (const k in buyerInfo)
    await shop.locator('section[data-store=list] [name=' + k + ']').fill(buyerInfo[k]);
  await shop.locator('section[data-store=list] [name=state]').fill('Gujarat');
  await shop.getByPlaceholder('Coupon code').fill('SAVE');
  await shop.getByText('Apply or clear code').click();
  await shop.getByText(/Confirm ₹255/).click();
  await shop.getByText(/Order BN-/).waitFor();
  await panel.getByText('Test buyer', { exact: false }).first().waitFor({ timeout: 6000 });
  console.log('Website order visible without refresh');
  assert.ok(await panel.getByText('₹255', { exact: true }).count());
  await panel.keyboard.press('Control+k');
  await panel.keyboard.type('Test buyer');
  await panel.locator('.popup button').first().click();
  await panel.getByText('Mark packed').waitFor();
  await checkEditor('receipt');
  await panel.emulateMedia({ media: 'print' });
  assert.ok(await panel.locator('.paperOrder').isVisible());
  assert.match(await panel.locator('.paperOrder').innerText(), /₹255/);
  if (process.env.CHECK_SCREEN) await panel.pdf({ path: '/tmp/receipt.pdf', format: 'A4' });
  await panel.emulateMedia({ media: 'screen' });
  await panel.keyboard.press('Escape');
  for (const link of await panel.locator('nav a').all()) {
    console.log(await link.innerText());
    await link.click();
    await panel.waitForTimeout(200);
  }
  async function checkEditor(name) {
    const dialog = panel.locator('dialog.studio');
    await dialog.waitFor();
    for (const width of [1440, 390]) {
      await panel.setViewportSize({ width, height: width > 700 ? 960 : 844 });
      const box = await dialog.boundingBox();
      assert.ok(
        box.width >= width * 0.9 && box.height > 750 && Math.abs((width - box.width) / 2 - box.x) < 2,
        JSON.stringify(box),
      );
      const overflow = await dialog.evaluate((d) =>
        [...d.querySelectorAll('.stage,header,footer,.block')]
          .filter((x) => x.scrollWidth > x.clientWidth + 2)
          .map((x) => [x.className, x.scrollWidth, x.clientWidth]),
      );
      if (process.env.CHECK_SCREEN) await panel.screenshot({ path: '/tmp/' + name + width + '.png' });
      assert.deepEqual(overflow, [], name + ' ' + width + ' ' + JSON.stringify(overflow));
    }
    await panel.setViewportSize({ width: 1440, height: 960 });
  }
  await panel.locator('nav a').filter({ hasText: 'Delivery & payments' }).click();
  await panel.getByText('Delivery settings & logs').click();
  await panel.getByLabel('Preferred courier name').fill('Test courier');
  await checkEditor('delivery');
  await panel.getByText('Save settings', { exact: true }).click();
  await panel.getByText('Delivery settings saved.').waitFor();
  await panel.keyboard.press('Escape');
  await panel.getByText('Payment settings', { exact: true }).click();
  await checkEditor('payment');
  await panel.getByText('Save payment options').click();
  await panel.locator('dialog.studio').waitFor({ state: 'detached' });
  console.log('Saved carrier & payment settings');
  await panel.goto(url + '/admin#orders');
  await panel.getByText('Manual order', { exact: true }).click();
  for (const k in buyerInfo) await panel.locator('dialog [name=' + k + ']').fill(buyerInfo[k]);
  await panel.locator('dialog [name=state]').selectOption('Gujarat');
  await checkEditor('order');
  await panel.getByLabel('Product', { exact: true }).selectOption({ index: 1 });
  await panel.getByText('Add to order', { exact: true }).click();
  await panel.getByText('Confirm order', { exact: true }).click({ trial: true });
  await panel.locator('dialog .stage').evaluate((el) => (el.scrollTop = 0));
  if (process.env.CHECK_SCREEN) await panel.screenshot({ path: '/tmp/manual-preview.png' });
  await panel.getByText('Confirm order', { exact: true }).click();
  await panel.getByText('2 records').waitFor();
  await panel.setViewportSize({ width: 390, height: 844 });
  assert.ok(await panel.evaluate(() => document.documentElement.scrollWidth <= 390));
  await panel.setViewportSize({ width: 1400, height: 960 });
  for (const tab of [
    'FAQs',
    'Coupons',
    'Reviews',
    'Customers',
    'CMS manager',
    'Inquiries',
    'SEO',
    'Subscribers',
  ]) {
    await panel.locator('nav a').filter({ hasText: tab }).first().click();
    await panel.locator('.tools .primary').click();
    const dialog = panel.locator('dialog');
    for (const el of await dialog.locator('input:not([type=checkbox]),textarea').all()) {
      const name = await el.getAttribute('name');
      await el.fill(
        {
          code: 'TEN',
          email: 'person@example.com',
          amount: '10',
          rating: '4',
          path: '/',
          limit: '0',
          cap: '0',
          minimum: '0',
        }[name] || 'Test text',
      );
    }
    await dialog.getByText('Save changes').click();
    await panel.getByText('Changes saved.', { exact: false }).waitFor();
    console.log('Saved', tab);
  }
  await panel.locator('nav a').filter({ hasText: 'Cart rewards' }).click();
  await panel.getByText('Edit cart rewards').click();
  await panel.locator('[name=freeAt]').fill('450');
  await checkEditor('rewards');
  await panel.getByText('Save changes').click();
  await panel.getByText('₹450', { exact: true }).waitFor();
  await panel.locator('nav a').filter({ hasText: 'Products' }).click();
  await panel.getByText('Add product').click();
  for (const [name, value] of Object.entries({
    'product-name': 'Mint Soap',
    category: 'Soaps',
    gst: '5',
    size0: '50g',
    price0: '199',
    stock0: '12',
  }))
    await panel.locator('dialog [name=' + name + ']').fill(value);
  const productDialog = panel.locator('dialog.studio');
  await productDialog.getByLabel('People viewing now', { exact: false }).check();
  await productDialog.getByLabel('Sold in the last 24 hours', { exact: false }).check();
  await productDialog.getByText('Add step', { exact: true }).click();
  await productDialog.getByLabel('Step title', { exact: true }).fill('Lather with water');
  await productDialog.getByLabel('Step description', { exact: true }).fill('Use a small amount.');
  await productDialog.getByText('Add badge', { exact: true }).click();
  await productDialog.getByLabel('Badge text', { exact: true }).fill('Ships in 24 hours');
  await productDialog.getByText('Add specification', { exact: true }).click();
  await productDialog.getByLabel('Property', { exact: true }).fill('Weight');
  await productDialog.getByLabel('Value', { exact: true }).fill('50 g');
  await productDialog.locator('.catalogPick input').first().check();
  await productDialog.getByLabel('Show comparison').check();
  await productDialog.getByLabel('Surface / result name', { exact: true }).fill('Soap comparison');
  const picture = await productDialog.locator('header .seal').screenshot();
  for (const label of ['Upload photos', 'Upload before', 'Upload after']) {
    await productDialog
      .getByLabel(label, { exact: true })
      .setInputFiles({ name: label + '.png', mimeType: 'image/png', buffer: picture });
    await productDialog.locator('button[type=submit]:enabled').waitFor();
  }
  if (process.env.TEST_MP4) {
    await productDialog.getByLabel('Upload MP4', { exact: true }).setInputFiles(process.env.TEST_MP4);
    await productDialog.locator('video').waitFor();
  }
  await checkEditor('prod');
  await panel.locator('dialog [type=submit]').click();
  await panel.getByText('Mint Soap saved.').waitFor();
  console.log('Product saved');
  await shop.goto(url);
  await shop.getByRole('button', { name: 'View Mint Soap' }).click();
  await shop.getByText('Soap comparison').waitFor();
  const slider = shop.getByLabel('Compare before and after');
  await slider.fill('75');
  assert.equal(
    await shop.locator('.comparison').evaluate((el) => el.style.getPropertyValue('--split')),
    '75%',
  );
  await shop.getByText('How to use', { exact: true }).click();
  await shop.getByText('Lather with water').waitFor();
  await shop.getByText('Frequently bought together').waitFor();
  await shop.getByText(/1 viewing now/).waitFor();
  assert.ok(
    await shop
      .locator('.comparison img')
      .evaluateAll((els) => els.length === 2 && els.every((e) => e.naturalWidth)),
  );
  if (process.env.TEST_MP4) await shop.locator('video').waitFor();
  console.log('Live catalog, upload, comparison, instructions, session counts and cross-sell passed.');

  assert.deepEqual(errs, []);
  console.log('PASS');
} catch (e) {
  console.log(e.message);
  throw e;
} finally {
  await browser?.close();
  server?.closeAllConnections();
  server?.close();
  await mongoose.disconnect();
  await database?.stop();
  if (dir) await rm(dir, { recursive: true, force: true });
}
