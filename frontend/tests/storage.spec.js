// Modified for BlockNest Store — Stage 1, owner and customer access.
import { ownerLogin } from './owner-login.js';
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';

const button=(p,name)=>p.getByRole('button',{name,exact:true});
const tab=(p,name)=>p.getByRole('tab',{name,exact:true});
const control=(p,name)=>p.getByLabel(name,{exact:true});
const frame=p=>p.frameLocator('iframe[title="Website canvas"]');
const heading=p=>frame(p).locator('h1').first();
const dialog=p=>p.getByRole('dialog');
let cookies,errors;
test.beforeAll(async({request,baseURL})=>{
  await ownerLogin(request,baseURL);
  cookies=(await request.storageState()).cookies;
});
test.beforeEach(async({page})=>{
  page.setDefaultTimeout(6500);
  errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.context().addCookies(cookies);
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/#editor/index');
  await expect(heading(page)).toBeVisible();
  await expect(button(page,'Drag element')).toBeVisible();
});
test.afterEach(()=>expect(errors).toEqual([]));

async function input(page,name,value) {
  const field=control(page,name);
  await field.fill(value);
  await field.blur();
}
async function saveCopy(page,name) {
  await button(page,'Save options').click();
  await button(page,'Save as new page').click();
  await input(page,'Page name',name);
  await input(page,'Folder','Sites/Summer');
  await button(page,'Save page').click();
  await expect(page).toHaveURL(/#editor\/[0-9a-f]{24}$/);
  await expect(page.getByLabel('Unsaved changes')).toHaveCount(0);
  await expect(button(page,'Switch page')).toContainText(name);
}
async function insert(page,category,name) {
  await tab(page,'Library').click();
  await control(page,'Library category').selectOption(category);
  await control(page,'Search library').fill(name);
  await button(page.getByRole('complementary',{name:'Browser'}),name).click();
}
test('save, reload, update, undo through the checkpoint and reopen isolated preview',async({page})=>{
  await input(page,'Font size','53');
  await tab(page,'Content').click();
  await input(page,'Element ID','summer-heading');
  await saveCopy(page,'Summer');
  await page.reload();
  await expect(heading(page)).toHaveAttribute('id','summer-heading');
  await expect(heading(page)).toHaveCSS('font-size','53px');
  await input(page,'Font size','47');
  await page.keyboard.press('Control+s');
  await expect(page.getByText('Saved summer.html.')).toBeVisible();
  await button(page,'Undo').click();
  await expect(heading(page)).toHaveCSS('font-size','53px');
  await expect(control(page,'Unsaved changes')).toHaveCount(1);
  await button(page,'Redo').click();
  await expect(control(page,'Unsaved changes')).toHaveCount(0);
  await page.goto(page.url().replace('#editor/','#preview/'));
  await page.reload();
  await expect(heading(page)).toHaveCSS('font-size','47px');
  await expect(page.locator('iframe')).toHaveAttribute('sandbox','allow-same-origin');
  await button(page,'Exit preview').click();
  await expect(button(page,'Switch page')).toContainText('Summer');
});
test('create nested page, rename, duplicate without moving source, confirm deletion',async({page})=>{
  await button(page,'New folder').click();
  await input(page,'Folder','Business/2026');
  await button(page,'Create folder').click();
  await expect(page.getByText('2026',{exact:true})).toBeVisible();
  await button(page,'New page').click();
  await control(page,'Page template').selectOption('contact');
  await input(page,'Page name','Contact team');
  await input(page,'Filename','contact-team');
  await input(page,'Folder','Business/2026');
  await button(page,'Create page').click();
  await expect(heading(page)).toHaveText('Contact us');
  await button(page,'Options for Contact team').click();
  await button(page,'Rename').click();
  await input(page,'Page name','Our team');
  await button(dialog(page),'Save changes').click();
  await button(page,'Options for Our team').click();
  await button(page,'Duplicate').click();
  await button(dialog(page),'Duplicate').click();
  await expect(button(page,'Switch page')).toContainText('Our team copy');
  await expect(button(page,'Our team')).toBeVisible();
  await button(page,'Options for Our team copy').click();
  await button(page,'Delete').click();
  await button(dialog(page),'Cancel').click();
  await button(page,'Options for Our team copy').click();
  await button(page,'Delete').click();
  await button(dialog(page),'Delete').click();
  await expect(page).toHaveURL(/#editor\/index$/);
  await expect(button(page,'Our team copy')).toHaveCount(0);
  await expect(button(page,'Our team')).toBeVisible();
});
test('reusable blocks keep local style rules and independent IDs after reload',async({page})=>{
  await input(page,'Font size','49');
  await button(page,'More element actions').click();
  await button(page,'Save as reusable').click();
  await input(page,'Reusable name','Headline');
  await button(page,'Save reusable').click();
  await expect(page.getByText('Saved to Reusable.')).toBeVisible();
  await button(page,'Undo').click();
  await page.reload();
  await insert(page,'Reusable','Headline');
  await button(page,'Headline').click();
  const rows=frame(page).locator('h1[id^="bn-"]');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(1)).toHaveCSS('font-size','49px');
  expect(await rows.first().getAttribute('id')).not.toBe(await rows.nth(1).getAttribute('id'));
  await button(page,'Undo').click();
  await expect(rows).toHaveCount(1);
  await button(page,'Redo').click();
  await expect(rows).toHaveCount(2);
});
test('media folder, upload, rename, pick, persist the image and delete with confirmation',async({page})=>{
  await insert(page,'Components','Image');
  await tab(page,'Content').click();
  await button(page,'Choose from media').click();
  await button(page,'New media folder').click();
  await input(page,'Folder name','Team/Photos');
  await button(page,'Create folder').click();
  await expect(page).toHaveURL(/media=Team%2FPhotos/);
  await control(page,'Image files').setInputFiles(resolve('public/alpine.jpg'));
  await expect(control(page,'alpine.webp')).toBeChecked();
  await button(page,'Rename image').click();
  await input(page,'Image name','mountains');
  await button(page,'Rename').click();
  await expect(control(page,'mountains.webp')).toBeChecked();
  await button(page,'Use image').click();
  const image=frame(page).locator('img[src^="/api/media/"]');
  await expect.poll(()=>image.evaluate(el=>el.naturalWidth)).toBeGreaterThan(0);
  await saveCopy(page,'Landscape');
  await page.reload();
  await expect.poll(()=>image.evaluate(el=>el.naturalWidth)).toBeGreaterThan(0);
  await button(page,'Media library').click();
  await control(page,'Find images').fill('mount');
  await control(page,'mountains.webp').check();
  await button(page,'Delete images').click();
  await button(page,'Cancel').click();
  await expect(control(page,'mountains.webp')).toHaveCount(1);
  await button(page,'Delete images').click();
  await button(page,'Delete').click();
  await expect(control(page,'mountains.webp')).toHaveCount(0);
});
test('section list drop and page preset stick to a saved document',async({page})=>{
  const nav=frame(page).locator('body > nav').first();
  await expect(nav).toBeVisible();
  const grip=page.getByTitle('Drag to reorder',{exact:true}).first();
  const target=button(page,'Products');
  await grip.dragTo(target,{targetPosition:{x:25,y:34}});
  await expect(frame(page).locator('body > :first-child')).not.toHaveJSProperty('tagName','NAV');
  await button(page,'Undo').click();
  await expect(frame(page).locator('body > :first-child')).toHaveJSProperty('tagName','NAV');
  await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:''}));
  await insert(page,'Styles','Gold dark');
  const preset=frame(page).locator('link[data-page-preset]');
  await expect(preset).toHaveAttribute('data-page-preset','gold-dark');
  await saveCopy(page,'Themed');
  await page.reload();
  await expect(preset).toHaveAttribute('data-page-preset','gold-dark');
  await expect.poll(()=>frame(page).locator('html').evaluate(el=>getComputedStyle(el).getPropertyValue('--bs-primary').trim().toLowerCase())).toBe('#f9d548');
});

test('stale save keeps the local edit and allows recovery with Save as',async({page,baseURL})=>{
  await saveCopy(page,'Shared');
  const url='/api/pages/'+page.url().split('/').at(-1);
  const {html,revision}=await (await page.request.get(url)).json();
  const response=await page.request.put(url,{headers:{Origin:baseURL,'X-BlockNest':'1'},
    data:{html:html.replace('<h1','<h1 data-saved="other"'),revision}});
  expect(response.status()).toBe(200);
  await input(page,'Font size','61');
  await page.keyboard.press('Control+s');
  await expect(page.getByText(/This item changed in another tab/)).toBeVisible();
  await expect(control(page,'Unsaved changes')).toHaveCount(1);
  await saveCopy(page,'Recovered');
  await page.reload();
  await expect(heading(page)).toHaveCSS('font-size','61px');
  expect((await (await page.request.get(url)).json()).html).toContain('data-saved="other"');
});

test('add two files to a gallery as one undo step and reopen both images',async({page})=>{
  await insert(page,'Components','Gallery');
  await tab(page,'Content').click();
  await button(page,'Add from media').click();
  const buffer=readFileSync(resolve('public/alpine.jpg'));
  await control(page,'Image files').setInputFiles(['ridge','lake'].map(name=>({name:name+'.jpg',mimeType:'image/jpeg',buffer})));
  for (const name of ['ridge','lake']) await expect(control(page,name+'.webp')).toBeChecked();
  await button(page,'Add images').click();
  const photos=frame(page).locator('[data-component-gallery] img[src^="/api/media/"]');
  await expect(photos).toHaveCount(2);
  await button(page,'Undo').click();
  await expect(photos).toHaveCount(0);
  await button(page,'Redo').click();
  await saveCopy(page,'Photography');
  await page.reload();
  await expect(photos).toHaveCount(2);
  await expect.poll(()=>photos.evaluateAll(images=>images.every(el=>el.naturalWidth>0))).toBe(true);
});

test('Openverse dialog with a controlled provider response preserves source credit',async({page})=>{
  const row={name:'A mountain',creator:'Lee',source:'https://example.org/source',license:'CC0',
    terms:'https://creativecommons.org/publicdomain/zero/1.0/',url:'https://example.org/mountain.jpg'};
  await page.route(row.url,r=>r.fulfill({path:resolve('public/alpine.jpg')}));
  await page.route('**/api/openverse',r=>r.fulfill({json:{items:[row],next:false}}));
  await insert(page,'Components','Image');
  await tab(page,'Content').click();
  await button(page,'Choose from media').click();
  await tab(page,'Openverse').click();
  await control(page,'Search Openverse').fill('mountain');
  await button(dialog(page),'Search').click();
  await expect(dialog(page).getByText('A mountain · Lee')).toHaveAttribute('href',row.source);
  await button(dialog(page),'Use image').click();
  await saveCopy(page,'Mountain');
  await page.reload();
  const image=frame(page).locator('img[src="'+row.url+'"]');
  await expect(image).toHaveAttribute('data-image-credit',/Lee.*example.org.*CC0/);
});

test('preview resolves a local HTML link to the saved sibling in its own folder',async({page,baseURL})=>{
  await saveCopy(page,'Main');
  const source=page.url().split('/').at(-1);
  const headers={Origin:baseURL,'X-BlockNest':'1'};
  const response=await page.request.post('/api/pages/'+source+'/duplicate',{headers,data:{
    name:'Detail',filename:'my_detail.html',folder:'Sites/Summer',revision:1
  }});
  expect(response.status()).toBe(201);
  const target=await response.json();
  const {html,revision}=await (await page.request.get('/api/pages/'+source)).json();
  const updated=await page.request.put('/api/pages/'+source,{headers,data:{
    html:html.replace(/<body([^>]*)>/,'<body$1><a href="my_detail.html">View details</a>'),revision
  }});
  expect(updated.status()).toBe(200);
  await page.reload();
  await expect(heading(page)).toBeVisible();
  await button(page,'Preview').click();
  await frame(page).getByText('View details',{exact:true}).click();
  await expect(page).toHaveURL(new RegExp('#preview/'+target._id+'$'));
  await expect(heading(page)).toBeVisible();
});
