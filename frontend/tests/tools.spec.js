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
const password=process.env.BN_TEST_PASSWORD;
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
import JSZip from 'jszip';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

async function tool(page,name){
  await button(page,'More element actions').click();
  await button(page,name).click();
}
const get=p=>p.locator('.CodeMirror').evaluate(el=>el.CodeMirror.getValue());
const set=(p,code)=>p.locator('.CodeMirror').evaluate((el,value)=>el.CodeMirror.setValue(value),code);
async function source(page,type='HTML'){
  await button(page,'View source (Ctrl+E)').click();
  if(type==='CSS')await tab(page,'CSS').click();
  await button(page,'Edit '+type).click();
  return get(page);
}
test('HTML source follows selection, rejects scripts and replays a document edit',async({page})=>{
  const original=await heading(page).innerText();
  const html=await source(page);
  expect(html).not.toContain('data-bn-policy');
  await button(page,'Find in source (Ctrl+F)').click();
  await expect(page.locator('.CodeMirror-dialog input')).toBeVisible();
  await page.keyboard.press('Escape');
  await button(page,'Wrap lines').click();
  await expect(button(page,'Wrap lines')).toHaveAttribute('aria-pressed','false');
  await set(page,html.replace('</body>','<script>bad()</script></body>'));
  await button(page,'Apply HTML').click();
  await expect(page.locator('[aria-label="Source tray"] [role=alert]')).toBeVisible();
  await expect(heading(page)).toHaveText(original);
  const updated=html.replace(/<h1\b[^>]*>[\s\S]*?<\/h1>/i,'<h1 id="title" style="color:#aa2200">Page updated</h1>');
  await set(page,updated);
  await button(page,'Apply HTML').click();
  await expect(heading(page)).toHaveText('Page updated');
  await expect(heading(page)).toHaveCSS('color','rgb(170, 34, 0)');
  await button(page,'Close source').click();
  await button(page,'Undo').click();
  await expect(heading(page)).toHaveText(original);
  await button(page,'Redo').click();
  await expect(heading(page)).toHaveText('Page updated');
});
test('CSS formatting, keyboard apply, undo, persistence and preview',async({page})=>{
  await source(page,'CSS');
  await set(page,'h1{letter-spacing:7px!important;}');
  await button(page,'Format source').click();
  await expect.poll(()=>get(page)).toContain('\n');
  await page.locator('.CodeMirror').evaluate(el=>el.CodeMirror.focus());
  await page.keyboard.press('Control+s');
  await expect(heading(page)).toHaveCSS('letter-spacing','7px');
  await button(page,'Close source').click();
  await button(page,'Undo').click();
  await expect(heading(page)).not.toHaveCSS('letter-spacing','7px');
  await button(page,'Redo').click();
  await saveCopy(page,'Format');
  await page.reload();
  await expect(heading(page)).toHaveCSS('letter-spacing','7px');
  await button(page,'Preview').click();
  await expect(heading(page)).toHaveCSS('letter-spacing','7px');
});
test('element code honors ID, replacement undo and redo',async({page})=>{
  await tool(page,'Edit element code');
  await set(page,'<h1 id="only-heading">A new heading</h1>');
  await button(page,'Apply element').click();
  await expect(heading(page)).toHaveId('only-heading');
  await tool(page,'Edit element code');
  await set(page,'<h1 id="only-heading">Another heading</h1>');
  await button(page,'Apply element').click();
  await expect(heading(page)).toHaveId('only-heading');
  await button(page,'Undo').click();
  await expect(heading(page)).toHaveText('A new heading');
  await button(page,'Redo').click();
  await expect(heading(page)).toHaveText('Another heading');
});
test('assistant disabled state and controlled responses support append, clear, replace and undo',async({page})=>{
  await tool(page,'AI assistant');
  await expect(button(page,'Generate')).toBeDisabled();
  await expect(dialog(page)).toContainText('AI is off');
  await page.route('**/api/ai',async route=>{
    const req=route.request();
    if(req.method()==='GET')return route.fulfill({json:{enabled:true}});
    const {prompt}=req.postDataJSON();
    return route.fulfill({json:{html:prompt==='replace'?'<h1>Final</h1>':'<span>Extra</span>'}});
  });
  await button(page,'Check again').click();
  await button(page,'Insert element content').click();
  await expect(control(page,'AI prompt')).toHaveValue(/<h1/);
  await button(page,'Generate').click();
  await button(page,'Clear history').click();
  await expect(control(page,'AI prompt')).toHaveValue('');
  await control(page,'AI prompt').fill('append');
  await button(page,'Generate').click();
  await button(page,'Append inside').click();
  await expect(heading(page)).toContainText('Extra');
  await button(page,'Undo').click();
  await tool(page,'AI assistant');
  await control(page,'AI prompt').fill('replace');
  await button(page,'Generate').click();
  await button(page,'Replace selection').click();
  await expect(heading(page)).toHaveText('Final');
  await button(page,'Undo').click();
  await expect(heading(page)).not.toHaveText('Final');
});
test('export clean HTML and run packaged Bootstrap in isolated preview',async({page})=>{
  await button(page,'View options').click();
  await button(page,'Download ZIP').click();
  await tab(page,'HTML').click();
  const downloading=page.waitForEvent('download');
  await button(page,'Download HTML').click();
  const html=readFileSync(await (await downloading).path(),'utf8');
  expect(html).toContain('<!DOCTYPE html>');
  expect(html).toContain('/runtime/bootstrap.js');
  expect(html).not.toMatch(/data-bn-policy|contenteditable|data-bn-style/);
  await tab(page,'Preview').click();
  await control(page,'Run JavaScript').check();
  const preview=page.frameLocator('iframe[title="Interactive export preview"]');
  await expect(preview.locator('html')).toHaveAttribute('data-preview-runtime','ready');
  expect(await preview.locator('body').evaluate(()=>!!window.bootstrap && window.origin==='null')).toBe(true);
  expect(await frame(page).locator('script').count()).toBe(0);
});
test('download and extract nested website with private media and use it offline',async({page},info)=>{
  test.setTimeout(60000);
  await saveCopy(page,'Archive extra');
  await insert(page,'Components','Image');
  await tab(page,'Content').click();
  await button(page,'Choose from media').click();
  await control(page,'Image files').setInputFiles(resolve('public/alpine.jpg'));
  await expect(control(page,'alpine.webp')).toBeChecked();
  await button(page,'Use image').click();
  await saveCopy(page,'Release');
  const html=await source(page);
  await set(page,html.replace(/<body[^>]*>/,'$&<button data-bs-toggle="collapse" data-bs-target="#details">Show details</button><div class="collapse" id="details">Opened</div>'));
  await button(page,'Apply HTML').click();
  await expect(button(page,'Edit HTML')).toBeVisible();
  await button(page,'Close source').click();
  await button(page,'Export website').click();
  await dialog(page).getByRole('checkbox').check();
  const downloading=page.waitForEvent('download',{timeout:20000});
  await button(page,'Download ZIP').click();
  const zip=await JSZip.loadAsync(readFileSync(await (await downloading).path()));
  const files=Object.keys(zip.files);
  const entry='Sites/Summer/release.html';
  expect(files).toContain(entry);
  expect(files.filter(k=>k.endsWith('.html')).length).toBeGreaterThan(1);
  expect(files.some(k=>k.endsWith('.woff2'))).toBe(true);
  const report=await zip.file('README.txt').async('text');
  expect(report).toContain('Linked page outside this archive');
  const output=await zip.file(entry).async('text');
  expect(output).toContain('../../assets/media/');
  expect(output).not.toContain('/api/media/');
  expect(output).toContain('../../assets/landing/css/style.bundle.css');
  for(const [name,item] of Object.entries(zip.files)){
    if(item.dir)continue;
    const path=info.outputPath(name);
    await mkdir(dirname(path),{recursive:true});
    await writeFile(path,await item.async('nodebuffer'));
  }
  const offline=await page.context().newPage();
  offline.on('pageerror',e=>errors.push(e.message));
  await offline.route(/^https?:/,route=>route.abort());
  await offline.goto(pathToFileURL(info.outputPath(entry)).href);
  const picture=offline.locator('img[src*="assets/media/"]').first();
  await picture.scrollIntoViewIfNeeded();
  await expect.poll(()=>picture.evaluate(el=>el.naturalWidth)).toBeGreaterThan(0);
  await expect(offline.locator('#details')).toBeHidden();
  await button(offline,'Show details').click();
  await expect(offline.locator('#details')).toBeVisible();
});
test('resume a session after cookie loss and keep the pending source change',async({page})=>{
  await tool(page,'Edit element code');
  await set(page,'<h1>Recovered</h1>');
  await page.context().clearCookies();
  await button(page,'Apply element').click();
  const resume=page.getByRole('dialog',{name:'Session expired'});
  await expect(resume).toBeVisible();
  await control(resume,'Password').fill(password);
  await button(resume,'Resume editing').click();
  await expect(resume).toHaveCount(0);
  await button(page,'Apply element').click();
  await expect(heading(page)).toHaveText('Recovered');
});
test('embedded Vimeo link requests metadata on demand and recovers after an outage',async({page})=>{
  let count=0;
  const url='https://vimeo.com/76979871';
  await page.route('**/api/oembed',async route=>{
    expect(route.request().postDataJSON()).toEqual({provider:'vimeo',url});
    if(!count++)return route.fulfill({status:502,json:{message:'Provider unavailable'}});
    return route.fulfill({json:{title:'A short film',provider:'Vimeo',author:'Studio'}});
  });
  await insert(page,'Components','vimeo');
  await tab(page,'Content').click();
  await input(page,'URL',url);
  expect(count).toBe(0);
  await button(page,'Check embed details').click();
  await expect(page.getByText('Provider unavailable')).toBeVisible();
  await button(page,'Check embed details').click();
  await expect(page.getByText('A short film')).toBeVisible();
  await expect(frame(page).locator('iframe')).toHaveCount(0);
});
test('source checks revision and protects drafts from being overwritten',async({page})=>{
  await source(page,'CSS');
  await set(page,'h1 { opacity: .8 }');
  await expect(button(page,'Export website')).toBeDisabled();
  await input(page,'Font size','54');
  await button(page,'Apply CSS').click();
  await expect(page.getByRole('alert')).toContainText('page changed');
  page.once('dialog',d=>d.dismiss());
  await button(page,'Close source').click();
  expect(await get(page)).toContain('.8');
  page.once('dialog',d=>d.accept());
  await button(page,'Close source').click();
  await expect(page.locator('.CodeMirror')).toHaveCount(0);
  await expect(heading(page)).toHaveCSS('font-size','54px');
});
test('packaged slideshow, animation and chart initialize only inside the interactive preview',async({page})=>{
  for (const widget of ['Slider','Chart.js','Lottie'])await insert(page,'Components',widget);
  await button(page,'Export website').click();
  await tab(dialog(page),'Preview').click();
  await control(page,'Run JavaScript').check();
  const preview=page.frameLocator('iframe[title="Interactive export preview"]');
  await expect(preview.locator('.swiper[data-slides-per-view]').first()).toHaveClass(/swiper-initialized/);
  for (const name of ['chartjs','lottie']){
    const canvas=preview.locator('[data-component-'+name+'] canvas').first();
    await expect.poll(()=>canvas.evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x!==0))).toBe(true);
  }
  await control(page,'Run JavaScript').uncheck();
  await expect(page.locator('iframe[title="Interactive export preview"]')).toHaveCount(0);
  await button(page,'Close dialog').click();
  await expect(frame(page).locator('.swiper-initialized')).toHaveCount(0);
});
