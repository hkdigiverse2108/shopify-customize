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

async function drag(page, source, destination, cancel = false) {
  const box = await source.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(destination.x, destination.y, { steps: 14 });
  if (cancel) {
    await page.keyboard.press('Escape');
    // Release on a later frame so delayed synthetic clicks cannot become an insertion.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  }
  await page.mouse.up();
}

async function insertImage(page) {
  await tab(page, 'Library').click();
  const rect = await heading(page).boundingBox();
  await drag(page, button(page, 'Image'), { x: rect.x + 16, y: rect.y + rect.height * .88 });
  await expect(frame(page).locator('h1 + img[src="/alpine.jpg"]')).toHaveCount(1);
  await expect(images(page)).toHaveCount(1);
}

test('drag onto scaled page, resize once, undo to clean, redo and cancel resize', async ({page}) => {
  await insertImage(page);
  await expect(page.locator('button[data-handle]')).toHaveCount(8);
  const handle = button(page, 'Resize se');
  const corner = await handle.boundingBox();
  await drag(page, handle, { x: corner.x + 56, y: corner.y + 29 });
  const size = await images(page).getAttribute('width');
  expect(Number(size)).toBeGreaterThan(250);
  await button(page, 'Undo').click();
  await expect(images(page)).toHaveAttribute('width', '200');
  await button(page, 'Undo').click();
  await expect(images(page)).toHaveCount(0);
  await expect(button(page, 'Undo')).toBeDisabled();
  await page.keyboard.press('Control+Shift+z');
  await page.keyboard.press('Control+y');
  await expect(images(page)).toHaveAttribute('width', size);
  await drag(page, handle, {x:corner.x + 90, y:corner.y + 60}, true);
  await expect(images(page)).toHaveAttribute('width', size);
});

test('cancel a library drag, reorder in the page and restore original sibling order', async ({page}) => {
  await tab(page, 'Library').click();
  await drag(page, button(page, 'Image'), {x: 102, y: 155});
  await drag(page, button(page, 'Image'), {x: 662, y: 410}, true);
  await expect(images(page)).toHaveCount(0);
  await expect(button(page, 'Undo')).toBeDisabled();
  await button(page, 'Image').click();
  const h = await heading(page).boundingBox();
  await drag(page, button(page, 'Drag element'), {x:h.x + 7, y:h.y + 8});
  await expect(frame(page).locator('img + h1')).toHaveText(home);
  await page.keyboard.press('Control+z');
  await expect(frame(page).locator('h1 + img')).toHaveCount(1);
  await button(page, 'Move up').click();
  await expect(button(page, 'Redo')).toBeDisabled();
  await button(page, 'Move down').click();
  await expect(frame(page).locator('h1 + img')).toHaveCount(1);
  await button(page, 'Duplicate element').click();
  await expect(images(page)).toHaveCount(2);
  await button(page, 'Delete element').click();
  await button(page, 'Cancel').click();
  await expect(images(page)).toHaveCount(2);
  await page.keyboard.press('Delete');
  await button(page, 'Delete').click();
  await expect(images(page)).toHaveCount(1);
  await button(page, 'Undo').click();
  await expect(images(page)).toHaveCount(2);
});

test('inline editing, formatting, links, preview, discard warning and grouped undo', async ({page}) => {
  const h = heading(page);
  await h.dblclick();
  await expect(h).toHaveAttribute('contenteditable','true');
  await page.keyboard.type('BlockNest');
  await page.keyboard.press('Control+a');
  await button(page, 'Bold').click();
  await expect(button(page, 'Bold')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Insert link').click();
  await page.getByLabel('Link URL').fill('//invalid.example');
  await button(page, 'Apply').click();
  await expect(page.getByRole('alert')).toContainText('safe URL');
  await page.getByLabel('Link URL').fill('#contact');
  await button(page, 'Apply').click();
  await button(page, 'Finish editing').click();
  await expect(h.locator('a')).toHaveAttribute('href','#contact');
  await expect(h).not.toHaveAttribute('contenteditable');
  await button(page, 'Preview').click();
  await expect(h).toHaveText('BlockNest');
  await expect(button(page, 'Drag element')).toHaveCount(0);
  await button(page, 'Exit preview').click();
  await expect(button(page, 'Undo')).toBeEnabled();
  await expect(page.getByLabel('Unsaved changes')).toHaveCount(1);
  await page.getByRole('link', { name:'Back to workspace' }).click();
  await button(page, 'Keep editing').click();
  await expect(page).toHaveURL(/#editor\/index$/);
  await expect(h).toHaveText('BlockNest');
  await button(page, 'Undo').click();
  await expect(h).toHaveText(home);
  await expect(button(page, 'Undo')).toBeDisabled();
  await button(page, 'Redo').click();
  await expect(h.locator('a')).toHaveText('BlockNest');
  await page.getByRole('link', { name:'Back to workspace' }).click();
  await button(page,'Discard changes').click();
  await expect(button(page, 'Open editor')).toBeVisible();
});

test('paste as plain text, line break, cancel, validate HTML and manually translate', async ({page}) => {
  const h = heading(page);
  await button(page, 'Edit text').click();
  await h.evaluate(el => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', 'Plain');
    clipboardData.setData('text/html', '<b>Rich</b>');
    el.dispatchEvent(new ClipboardEvent('paste', {clipboardData, bubbles:true, cancelable:true}));
  });
  await expect(h).toHaveText('Plain');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Text');
  await expect(h.locator('br').first()).toBeAttached();
  await page.keyboard.press('Escape');
  await expect(h).toHaveText(home);
  await expect(button(page, 'Undo')).toBeDisabled();
  await button(page, 'More element actions').click();
  await button(page, 'Edit inner HTML').click();
  await page.getByRole('textbox', { name: 'Inner HTML' }).fill('<iframe></iframe>');
  await button(page, 'Apply').click();
  await expect(page.getByRole('alert')).toContainText('basic formatting');
  await page.getByRole('textbox', { name: 'Inner HTML' }).fill('<em>Hello</em> there');
  await button(page, 'Apply').click();
  await expect(h.locator('em')).toHaveText('Hello');
  await button(page, 'More element actions').click();
  await button(page, 'Translate text').click();
  await page.getByRole('textbox', { name: 'Inner HTML' }).fill('નમસ્તે');
  await button(page, 'Apply').click();
  await expect(h).toHaveText('નમસ્તે');
  await page.keyboard.press('Control+z');
  await expect(h.locator('em')).toHaveText('Hello');
});

test('reject invalid children, allow inline inserts and append sections before the footer', async ({page}) => {
  const dialog = page.getByRole('dialog');
  await button(page, 'Insert element').click();
  await tab(dialog, 'Inside').click();
  await button(dialog, 'Heading').click();
  await expect(dialog.getByRole('alert')).toContainText('does not fit');
  await button(dialog, 'Image').click();
  await expect(heading(page).locator('img')).toHaveCount(1);
  await button(page, 'Select parent').click();
  await expect(button(page,'Resize se')).toHaveCount(0);
  await page.keyboard.press('Control+Shift+s');
  await button(dialog, 'Blank section').click();
  await expect(frame(page).locator('section[aria-label="New section"] + footer')).toHaveCount(1);
  await page.keyboard.press('Control+Shift+s');
  await button(dialog, 'Hero 1').click();
  await expect(frame(page).locator('header.hero-1 + footer')).toHaveCount(1);
  await button(page, 'Undo').click();
  await expect(frame(page).locator('section[aria-label="New section"] + footer')).toHaveCount(1);
});

test('designer mode supports direct iframe drag and reversible absolute placement', async ({page}) => {
  const h = heading(page);
  await button(page,'More element actions').click();
  await button(page,'Turn on designer mode').click();
  const box = await h.boundingBox();
  await drag(page,h, {x:box.x + box.width / 2 + 45, y:box.y + 20});
  await expect(h).toHaveCSS('position','absolute');
  await button(page,'Undo').click();
  await expect(h).not.toHaveCSS('position','absolute');
});

test('phone drawer inserts a component by tap and closes', async ({page}) => {
  await page.setViewportSize({width:390, height:844});
  await button(page,'Toggle left panel').click();
  await tab(page,'Library').click();
  await button(page, 'Image').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(images(page)).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('50% zoom and a scrolled page keep a widget resize in CSS pixels', async ({page}) => {
  await button(page, 'Zoom level').click();
  await button(page, '50%').click();
  await expect(button(page, 'Zoom level')).toHaveText('50%');
  await frame(page).locator('body').evaluate(el => el.ownerDocument.defaultView.scrollTo({top: 280, behavior:'instant'}));
  await tab(page,'Library').click();
  await page.getByLabel('Search library').fill('Google Maps');
  const h = await heading(page).boundingBox();
  await drag(page, button(page,'Google Maps'), { x:h.x + 10, y:h.y + h.height * .9 });
  const map = frame(page).locator('h1 + [data-component-maps]');
  await expect(map).toHaveCSS('width','360px');
  await map.click();
  const handle = button(page,'Resize e');
  await expect(handle).toBeVisible();
  const box = await handle.boundingBox();
  await drag(page, handle, { x: box.x + box.width / 2 + 25, y: box.y + box.height / 2 });
  await expect(map).toHaveCSS('width','410px');
  await expect(map).not.toHaveAttribute('width');
  await button(page, 'Undo').click();
  await expect(map).toHaveCSS('width','360px');
  await button(page, 'Undo').click();
  await expect(map).toHaveCount(0);
});

test('block drag, form cloning, label targets and clean serialized page source', async ({page}) => {
  await tab(page, 'Library').click();
  const category = page.getByLabel('Library category');
  await category.selectOption('Blocks');
  await page.getByLabel('Search library').fill('Block quote');
  const h = await heading(page).boundingBox();
  await drag(page, button(page,'Block quote'), {x:h.x + 10, y:h.y + h.height - 7});
  await expect(frame(page).locator('h1 + div blockquote.quote-box')).toHaveCount(1);
  await button(page,'Undo').click();
  await category.selectOption('Components');
  await page.getByLabel('Search library').fill('Form');
  await button(page,'Form').click();
  await button(page,'Duplicate element').click();
  const forms = frame(page).locator('h1 + form, h1 + form + form');
  await expect(forms).toHaveCount(2);
  const ids = await forms.evaluateAll(nodes => nodes.map(form => {
    const label = form.querySelector('label[for]');
    return form.contains(label.control) ? label.htmlFor : null;
  }));
  expect(ids.every(Boolean)).toBe(true);
  expect(new Set(ids).size).toBe(2);
  await button(page,'View source (Ctrl+E)').click();
  const html = await page.getByRole('region',{name:'Source tray'}).locator('pre').textContent();
  expect(html).toContain(ids[1]);
  expect(html).not.toMatch(/data-bn-policy|contenteditable|data-handle=|<script|Element actions/i);
});

test('drag a section to a page boundary and cancel or accept a reload', async ({page}) => {
  const body = frame(page).locator('body');
  const count = await body.locator(':scope > header').count();
  await tab(page, 'Library').click();
  await page.getByLabel('Library category').selectOption('Sections');
  const h = await heading(page).boundingBox();
  await drag(page,button(page,'Hero 1'), {x:h.x + 20, y:h.y + 28});
  await expect(body.locator(':scope > header')).toHaveCount(count + 1);
  await button(page,'View options').click();
  await button(page,'Reload page').click();
  await button(page,'Keep editing').click();
  await expect(body.locator(':scope > header')).toHaveCount(count + 1);
  await button(page,'View options').click();
  await button(page,'Reload page').click();
  await button(page,'Discard changes').click();
  await expect(body.locator(':scope > header')).toHaveCount(count);
  await expect(button(page,'Undo')).toBeDisabled();
});
