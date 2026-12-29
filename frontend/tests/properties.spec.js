// Modified for BlockNest Store — Stage 1, owner and customer access.
import { ownerLogin } from './owner-login.js';
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const tab = (page, name) => page.getByRole('tab', { name, exact: true });
const frame = page => page.frameLocator('iframe[title="Website canvas"]');
const heading = page => frame(page).locator('h1').first();
const images = page => frame(page).locator('img[src="/alpine.jpg"]');
const home = 'Next generation website builder';
let cookies;
let errors;

test.beforeAll(async ({ request, baseURL }) => {
  await ownerLogin(request,baseURL);
  cookies = (await request.storageState()).cookies;
});

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(6500);
  errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.context().addCookies(cookies);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#editor/index');
  await expect(heading(page)).toHaveText(home);
  await expect(button(page, 'Drag element')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
});

test.afterEach(() => { expect(errors).toEqual([]); });

const control = (page,label) => page.getByLabel(label,{exact:true});
async function set(page,label,value) {
  const input = control(page,label);
  await input.fill(value);
  await input.blur();
}
async function insert(page,name) {
  await tab(page,'Library').click();
  await control(page,'Search library').fill(name);
  await button(page.getByRole('complementary',{name:'Browser'}),name).click();
  await tab(page,'Content').click();
}

test('typography, breakpoint overrides, CSS source and history', async ({page}) => {
  const h = heading(page);
  await set(page,'Font size','51');
  await expect(h).toHaveCSS('font-size','51px');
  await button(page,'Text align Left').click();
  await expect(h).toHaveCSS('text-align','left');
  await set(page,'Text Color','#ff9933');
  await expect(h).toHaveCSS('color','rgb(255, 153, 51)');
  await control(page,'Style breakpoint').selectOption('767.98');
  await set(page,'Font size','32');
  await expect(h).toHaveCSS('font-size','51px');
  await button(page,'Mobile · 575.98 px').click();
  await expect(h).toHaveCSS('font-size','32px');
  await button(page,'Undo').click();
  await expect(h).toHaveCSS('font-size','51px');
  await button(page,'Redo').click();
  await expect(h).toHaveCSS('font-size','32px');
  await button(page,'View source (Ctrl+E)').click();
  const pre = page.getByRole('region',{name:'Source tray'}).locator('pre');
  await expect(pre).toContainText('vvvebjs-styles');
  await expect(pre).toContainText('max-width: 767.98px');
  await expect(pre).not.toContainText('contenteditable');
});

test('inline CSS, shared hover, declaration validation and Bootstrap theme variables', async ({page}) => {
  const h = heading(page);
  await control(page,'Style target').selectOption('inline');
  await tab(page,'Rules').click();
  await control(page,'CSS declarations').fill('color: #ff00aa; font-size: 44px;');
  await button(page,'Apply CSS').click();
  await expect(h).toHaveCSS('font-size','44px');
  await expect(h).toHaveAttribute('style',/font-size: 44px/);
  await control(page,'CSS declarations').fill('font-size: 12px; display: incorrect;');
  await button(page,'Apply CSS').click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(h).toHaveCSS('font-size','44px');
  await control(page,'Style target').selectOption('.heading');
  await control(page,'Style state').selectOption('hover');
  await control(page,'CSS declarations').fill('color: #00ffaa;');
  await button(page,'Apply CSS').click();
  await h.hover();
  await expect(h).toHaveCSS('color','rgb(0, 255, 170)');
  await tab(page,'Theme').click();
  await control(page,'Filter variables').fill('primary');
  await set(page,'primary','#cc0000');
  const root = frame(page).locator('html');
  await expect.poll(() => root.evaluate(el => getComputedStyle(el).getPropertyValue('--bs-primary').trim())).toBe('#cc0000');
  await button(page,'Undo').click();
  await expect.poll(() => root.evaluate(el => getComputedStyle(el).getPropertyValue('--bs-primary').trim())).not.toBe('#cc0000');
});

test('heading replacement keeps children and supports edits, classes, metadata and undo', async ({page}) => {
  const h = heading(page);
  await tab(page,'Content').click();
  await set(page,'Element ID','custom-heading');
  await control(page,'Heading level').selectOption('3');
  const changed = frame(page).locator('h3#custom-heading');
  await expect(changed).toHaveText(home);
  await set(page,'Text','Build something new');
  await expect(changed).toHaveText('Build something new');
  await button(page,'Undo').click();
  await button(page,'Undo').click();
  await expect(h).toHaveText(home);
  await button(page,'Redo').click();
  await expect(changed).toHaveText(home);
  await tab(page,'Advanced').click();
  await control(page,'Add class').fill('rounded-pill');
  await control(page,'Add class').press('Enter');
  await expect(changed).toHaveClass(/rounded-pill/);
  await control(page,'Animation type').selectOption('zoom-in');
  await button(page,'Replay animation').click();
  await expect(changed).toHaveAttribute('data-aos','zoom-in');
  await button(page,'Page settings').click();
  await set(page,'Page title','New title');
  await set(page,'Description','A page description');
  await expect.poll(() => page.locator('iframe').evaluate(el => el.contentDocument.title)).toBe('New title');
  await expect(frame(page).locator('head meta[name="description"]')).toHaveAttribute('content','A page description');
  await button(page,'Undo').click();
  await expect(frame(page).locator('head meta[name="description"]')).not.toHaveAttribute('content','A page description');
});

test('image wrapper, link validation, sizing and original sibling restoration', async ({page}) => {
  await insert(page,'Image');
  await set(page,'Alt text','A lake');
  await set(page,'Width','260');
  await expect(images(page)).toHaveAttribute('width','260');
  await control(page,'Enable link').check();
  await set(page,'URL','//bad.example/');
  await expect(page.getByRole('alert')).toContainText('anchor');
  await set(page,'URL','https://example.org/');
  const link = frame(page).locator('h1 + a:has(img[alt="A lake"])');
  await expect(link).toHaveAttribute('href','https://example.org/');
  await control(page,'Enable link').uncheck();
  await expect(link).toHaveCount(0);
  await button(page,'Undo').click();
  await expect(link).toHaveCount(1);
});

test('dynamic select options, column breakpoints and tab pairs', async ({page}) => {
  await insert(page,'Select Input');
  await button(page,'Add option').click();
  await set(page,'Option 1 Text','New option');
  await set(page,'Option 1 Value','first');
  const select = frame(page).locator('h1 + select');
  await expect(select.locator('option')).toHaveCount(4);
  await expect(select.locator('option[value="first"]')).toHaveText('New option');
  await button(page,'Remove Option 1').click();
  await button(page,'Remove').click();
  await expect(select.locator('option')).toHaveCount(3);
  await button(page,'Undo').click();
  await expect(select.locator('option')).toHaveCount(4);
  await insert(page,'Grid Row');
  await control(page,'Column 1 md').selectOption('6');
  const row = frame(page).locator('h1 + select + .row');
  await expect(row.locator(':scope > .col-md-6')).toHaveCount(1);
  await button(page,'Add column').click();
  await expect(row.locator(':scope > div')).toHaveCount(4);
  await insert(page,'Tabs');
  await button(page,'Add tab').click();
  const tabs = frame(page).locator('[data-component-tabs]');
  await expect(tabs.locator('.tab-pane')).toHaveCount(4);
  await expect(tabs.locator('.nav-link.active')).toHaveText('Tab 4');
  await expect(tabs.locator('.tab-pane.active')).toHaveCount(1);
  await button(page,'Undo').click();
  await expect(tabs.locator('.tab-pane')).toHaveCount(3);
});

test('background, overlay and divider belong to the selected section',async ({page}) => {
  await page.keyboard.press('Control+Shift+s');
  await button(page,'Blank section').click();
  await tab(page,'Content').click();
  await set(page,'Label','Highlights');
  const section = frame(page).locator('section[aria-label="Highlights"]');
  await button(page,'Source Image').click();
  await expect(section.locator('.background-container img')).toHaveCount(1);
  await control(page,'Enable overlay').check();
  await set(page,'Opacity','0.7');
  await expect(section.locator('.overlay')).toHaveCSS('opacity','0.7');
  await page.getByText('Top Separator',{exact:true}).click();
  await control(page,'Top divider').check();
  await control(page,'Shape').selectOption('Peak');
  await expect(section.locator('.separator.top svg path')).toHaveAttribute('d',/L50 5/);
  await button(page,'Undo').click();
  await expect(section.locator('.separator.top svg path')).not.toHaveAttribute('d',/L50 5/);
});

test('chart and animation dependencies draw real local canvas pixels',async ({page}) => {
  async function drawn(selector) {
    await expect.poll(() => frame(page).locator(selector).evaluate(el =>
      el.getContext('2d').getImageData(0,0,el.width,el.height).data.some(c => c > 0)), {timeout:8000}).toBe(true);
  }
  await insert(page,'Chart.js');
  await drawn('[data-component-chartjs] canvas');
  await control(page,'Type').selectOption('bar');
  await set(page,'Series 1','15, 6, 4');
  await drawn('[data-component-chartjs] canvas');
  await expect(frame(page).locator('[data-component-chartjs]')).toHaveAttribute('data-chart',/"type":"bar"/);
  await insert(page,'Lottie');
  await drawn('[data-component-lottie] canvas');
  await control(page,'Loop').uncheck();
  await expect(frame(page).locator('[data-component-lottie]')).toHaveAttribute('data-loop','false');
});

test('font search and cleanup, vector selection and safe SVG rejection',async ({page}) => {
  await page.route('https://fonts.googleapis.com/**',route => route.fulfill({contentType:'text/css',body:'/* font fixture */'}));
  await button(page,'Font family').click();
  await control(page,'Filter choices').fill('Poppins');
  await button(page,'Poppins').click();
  const link = frame(page).locator('link[data-font-family="Poppins"]');
  await expect(link).toHaveCount(1);
  await button(page,'Undo').click();
  await expect(link).toHaveCount(0);
  await insert(page,'Svg Image');
  await button(page,'Icon').click();
  await button(page,'bell').click();
  const svg = frame(page).locator('h1 + svg');
  await expect(svg.locator('path').first()).toHaveAttribute('d',/^M 16 3/);
  await set(page,'SVG markup','<svg><foreignObject></foreignObject></svg>');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(svg.locator('foreignObject')).toHaveCount(0);
});

test('shadow rules, opacity reset and atomic style history', async ({page}) => {
  const h = heading(page);
  await set(page,'Opacity','0.5');
  await expect(h).toHaveCSS('opacity','0.5');
  await button(page,'Reset Opacity').click();
  await expect(h).toHaveCSS('opacity','1');
  await tab(page,'Rules').click();
  await control(page,'CSS declarations').fill('opacity: 0.4; text-shadow: 1px 2px 3px red; box-shadow: 2px 4px 6px blue;');
  await button(page,'Apply CSS').click();
  await expect(h).toHaveCSS('box-shadow',/2px 4px 6px/);
  await expect(h).toHaveCSS('text-shadow',/1px 2px 3px/);
  await control(page,'CSS declarations').fill('');
  await button(page,'Apply CSS').click();
  await expect(h).toHaveCSS('opacity','1');
  await expect(h).toHaveCSS('text-shadow','none');
  await button(page,'Undo').click();
  await expect(h).toHaveCSS('opacity','0.4');
  await expect(h).toHaveCSS('box-shadow',/2px 4px 6px/);
});

test('search through the full SVG catalog and replace a font icon', async ({page}) => {
  await insert(page,'Svg Image');
  await button(page,'Icon').click();
  await control(page,'Filter choices').fill('air freshener');
  await button(page,'air freshener solid').click();
  await expect(frame(page).locator('h1 + svg path').first()).toHaveAttribute('d',/^M/);
  await insert(page,'Font Icon');
  const icon = frame(page).locator('h1 + svg + i');
  await button(page,'Icon').click();
  await control(page,'Filter choices').fill('coffee');
  await button(page,'coffee').click();
  await expect(icon).toHaveClass(/la-coffee/);
  await expect(icon).toHaveClass(/la-2x/);
  await button(page,'Undo').click();
  await expect(icon).toHaveClass(/la-star/);
});

test('slider preview navigates without writing runtime changes to page history', async ({page}) => {
  await insert(page,'Slider');
  const slider = frame(page).locator('h1 + .swiper');
  await set(page,'Slides per view','2');
  await set(page,'Space between','12');
  await set(page,'Current slide','2');
  await expect(slider.locator('.swiper-wrapper')).toHaveCSS('gap','12px');
  await expect(slider.locator('.swiper-slide-active p')).toHaveText('Slider 2');
  const content = await slider.evaluate(el => el.outerHTML);
  await button(page,'Preview').click();
  await expect(slider).toHaveClass(/swiper-initialized/);
  await expect(slider.locator('.swiper-slide-active p')).toHaveText('Slider 2');
  await slider.locator('.swiper-button-next').click();
  await expect(slider.locator('.swiper-slide-active p')).toHaveText('Slider 3');
  await button(page,'Exit preview').click();
  await expect.poll(() => slider.evaluate(el => el.outerHTML)).toBe(content);
  await button(page,'Undo').click();
  await expect(slider).not.toHaveAttribute('data-active-slide');
  await expect(slider).toHaveAttribute('data-slides-per-view','2');
});

test('provider preview requires a click, encodes map queries and uses an isolated frame',async ({page}) => {
  const requests = [];
  await page.route('https://maps.google.com/**',route => {
    requests.push(route.request().url());
    return route.fulfill({contentType:'text/html',body:'<p>Test map</p>'});
  });
  await insert(page,'Google Maps');
  await set(page,'Address','Anand, India & Gujarat');
  await control(page,'Map type').selectOption('w');
  await expect(button(page,'Load external preview')).toBeVisible();
  expect(requests).toHaveLength(0);
  await button(page,'Load external preview').click();
  const provider = page.locator('iframe[title="Provider preview"]');
  await expect(provider).toHaveAttribute('sandbox','allow-scripts allow-presentation');
  await expect(page.frameLocator('iframe[title="Provider preview"]').locator('p')).toHaveText('Test map');
  expect(requests).toHaveLength(1);
  const url = new URL(requests[0]);
  expect(url.searchParams.get('q')).toBe('Anand, India & Gujarat');
  expect(url.searchParams.get('t')).toBe('k');
  await page.keyboard.press('Escape');
  await expect(provider).toHaveCount(0);
});

test('phone inspector edits, closes and preserves its undo state', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await button(page,'Toggle inspector').click();
  const drawer = page.getByRole('dialog',{name:'Properties'});
  await expect(drawer).toBeVisible();
  await set(page,'Font size','38');
  await expect(heading(page)).toHaveCSS('font-size','38px');
  await tab(page,'Content').click();
  await set(page,'Element ID','mobile-title');
  await button(page,'Close panel').click();
  await expect(heading(page)).toHaveAttribute('id','mobile-title');
  await page.keyboard.press('Control+z');
  await expect(heading(page)).not.toHaveAttribute('id','mobile-title');
  await expect(heading(page)).toHaveCSS('font-size','38px');
  await page.keyboard.press('Control+z');
  await expect(heading(page)).not.toHaveCSS('font-size','38px');
});
