// Modified for BlockNest Store — Stage 1, owner and customer access.
import { ownerLogin } from './owner-login.js';
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const tab = (page, name) => page.getByRole('tab', { name, exact: true });
const frame = page => page.frameLocator('iframe[title="Website canvas"]');
const heading = page => frame(page).locator('h1').first();
const home = 'Next generation website builder';

async function enter(page) {
  const base=process.env.BLOCKNEST_URL || 'http://127.0.0.1:8080';
  await ownerLogin(page.request,base);
  await page.goto('/admin');
  await button(page, 'Open editor').click();
  await expect(heading(page)).toHaveText(home);
  await expect(page.getByText('Loading page…')).toHaveCount(0);
}

test('isolates template styles and scripts, inspects elements and keeps the page theme stable', async ({ page }) => {
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await enter(page);
  const iframe = page.locator('iframe');
  await expect(iframe).toHaveAttribute('sandbox', 'allow-same-origin');
  await expect(frame(page).locator('script,iframe,object,embed,[onclick],[onerror]')).toHaveCount(0);
  const style = () => iframe.evaluate(el => {
    const doc = el.contentDocument;
    const heading = doc.querySelector('h1');
    return {
      family: getComputedStyle(heading).fontFamily,
      pageTheme: doc.documentElement.dataset.theme,
      shellOnPage: getComputedStyle(doc.body).getPropertyValue('--action'),
      pageOnShell: getComputedStyle(document.body).getPropertyValue('--bs-blue'),
      bootstrap: getComputedStyle(doc.body).getPropertyValue('--bs-blue'),
      shell: getComputedStyle(document.body).backgroundColor,
      color: getComputedStyle(heading).color
    };
  });
  const before = await style();
  expect(before.shellOnPage).toBe('');
  expect(before.pageOnShell).toBe('');
  expect(before.bootstrap).toBe('#0d6efd');
  await button(page, 'View options').click();
  await button(page, 'Dark').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const after = await style();
  expect(after.shell).not.toBe(before.shell);
  expect(after.color).toEqual(before.color);
  expect(after.family).toEqual(before.family);
  expect(after.pageTheme).toBeUndefined();
  await heading(page).click();
  await tab(page, 'Content').click();
  await expect(page.getByRole('tabpanel', { name: 'Content' })).toContainText(home);
  await tab(page, 'Advanced').click();
  await expect(page.getByRole('tabpanel', { name: 'Advanced' })).toContainText('display-1');
  await button(page, 'Inspect parent').click();
  await expect(page.getByRole('tabpanel', { name: 'Advanced' })).toContainText('col-lg-8');
  await page.reload();
  await expect(heading(page)).toHaveText(home);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await button(page, 'View options').click();
  await button(page, 'System').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(errors).toEqual([]);
});

test('loads each page, handles searches and ignores a stale request after a fast page switch', async ({ page }) => {
  await enter(page);
  const filter = page.getByLabel('Search pages and sections');
  await filter.fill('no-match-for-this');
  await expect(page.getByText('No pages or sections found.')).toBeVisible();
  await filter.fill('');
  await button(page, 'Contact us').click();
  await expect(heading(page)).toHaveText('Contact us');
  await expect(frame(page).locator('iframe')).toHaveCount(0);
  await button(page, 'Blank page').click();
  await expect.poll(() => page.locator('iframe').evaluate(el => el.contentDocument?.title)).toBe('Vvveb Themes - Page');
  await button(page, 'Page not found').click();
  await expect(heading(page)).toHaveText('Page not found!');
  await page.route('**/landing/contact.json', async route => {
    await new Promise(resolve => setTimeout(resolve, 350));
    await route.continue().catch(() => {});
  });
  await button(page, 'Contact us').click();
  await expect(page.getByText('Loading page…')).toBeVisible();
  await button(page, 'Home').click();
  await expect(heading(page)).toHaveText(home);
  await page.waitForTimeout(460);
  await expect(heading(page)).toHaveText(home);
  await expect(page).toHaveURL(/#editor\/index$/);
  await button(page, 'Products').click();
  await expect(frame(page).getByText('Latest Products', { exact: true }).first()).toBeInViewport();
  await tab(page, 'Library').click();
  await page.getByLabel('Library category').selectOption('Blocks');
  await page.getByLabel('Search library').fill('Product Cards');
  await expect(page.getByText('Product Cards with Transition')).toBeVisible();
});

test('keeps all five viewport widths and 10–100% zoom, resets to fluid and supports panel controls', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await enter(page);
  const iframe = page.locator('iframe');
  for (const [device, width] of [['Mobile',575.98], ['Tablet',767.98], ['Landscape',991.98], ['Laptop',1199.98], ['Desktop',1399.98]]) {
    await button(page, device + ' · ' + width + ' px').click();
    const actual = await iframe.evaluate(el => parseFloat(el.style.width));
    expect(actual).toBeCloseTo(width);
  }
  await button(page, 'Desktop · 1399.98 px').click();
  await expect(page.getByText('Fluid width')).toBeVisible();
  await button(page, 'Zoom level').click();
  await button(page, '10%').click();
  await expect(button(page, 'Zoom out')).toBeDisabled();
  await button(page, 'Zoom in').click();
  await expect(button(page, 'Zoom level')).toHaveText('20%');
  await button(page, 'Zoom level').click();
  await button(page, '100%').click();
  await expect(button(page, 'Zoom in')).toBeDisabled();
  await button(page, 'Zoom level').click();
  await button(page, 'Fit to canvas').click();
  const pane = page.getByRole('complementary', { name: 'Browser' });
  const original = (await pane.boundingBox()).width;
  await page.getByRole('separator', { name: 'Resize left panel' }).press('ArrowRight');
  expect((await pane.boundingBox()).width).toBe(original + 10);
  await button(page, 'Toggle inspector').click();
  await expect(tab(page, 'Inspect')).toHaveAttribute('aria-selected', 'true');
  await button(page, 'Toggle inspector').click();
  await button(page, 'Toggle left panel').click();
  await expect(pane).toHaveCount(0);
  await button(page, 'Toggle left panel').click();
  await expect(pane).toBeVisible();
});

test('navigator, keyboard shortcuts inside the frame and source cleanup', async ({ page }) => {
  await enter(page);
  await heading(page).click();
  await page.keyboard.press('Control+Shift+l');
  const navigator = page.getByRole('region', { name: 'Navigator' });
  await expect(navigator).toBeVisible();
  const initial = await navigator.boundingBox();
  const handle = await navigator.getByText('Navigator', { exact: true }).boundingBox();
  await page.mouse.move(handle.x + 5, handle.y + 5);
  await page.mouse.down();
  await page.mouse.move(handle.x + 60, handle.y + 50, { steps: 3 });
  await page.mouse.up();
  expect((await navigator.boundingBox()).x).toBeGreaterThan(initial.x);
  await button(page, 'Dock navigator').click();
  await expect(tab(page, 'Layers')).toHaveAttribute('aria-selected', 'true');
  await button(navigator, 'Hero').click();
  await expect(page.getByRole('navigation', { name: 'Element path' })).toContainText('Hero');
  await button(page, 'View options').click();
  await button(page, 'Show hidden elements').click();
  await page.keyboard.press('Control+e');
  const source = page.getByRole('region', { name: 'Source tray' }).locator('pre');
  await expect(source).toContainText('<!DOCTYPE html>');
  await expect(source).not.toContainText('data-bn-policy');
  await expect(source).not.toContainText('dashed currentColor');
  await tab(page, 'CSS').click();
  await expect(source).toContainText('display:');
  await page.keyboard.press('Escape');
  await expect(source).toHaveCount(0);
  await page.keyboard.press('Control+s');
  await expect(page.getByText('This template has no changes to save.')).toBeVisible();
  await button(page, 'Save options').click();
  await expect(button(page, 'Save changes')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('preview hides editor chrome, blocks external navigation and follows the local contact page', async ({ page }) => {
  await enter(page);
  await button(page, 'Preview').click();
  await expect(page.getByRole('complementary')).toHaveCount(0);
  await frame(page).getByText('Free Download', { exact: true }).first().click();
  await expect(page.getByText('External links are disabled in preview.')).toBeVisible();
  await frame(page).getByRole('link', { name: 'Contact', exact: true }).first().click();
  await expect(heading(page)).toHaveText('Contact us');
  await expect(page).toHaveURL(/#preview\/contact$/);
  await button(page, 'Exit preview').click();
  await expect(page).toHaveURL(/#editor\/contact$/);
  await page.getByRole('link', { name: 'Back to workspace' }).click();
  await expect(button(page, 'Open editor')).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('phone and tablet show one modal panel at a time and return focus on close', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enter(page);
  await expect(page.getByText('Mobile · 576 px')).toBeVisible();
  for (const width of [320, 390, 768, 1024]) {
    await page.setViewportSize({ width, height: 810 });
    await expect(page.getByRole('complementary')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await button(page, 'Toggle left panel').click();
    await expect(page.getByRole('dialog')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(button(page, 'Toggle left panel')).toBeFocused();
    await button(page, 'Toggle inspector').click();
    await expect(page.getByRole('dialog', { name: 'Properties' })).toBeVisible();
    await button(page, 'Close panel').click();
  }
});

test('a missing template and a mismatched template both fail closed and can be retried', async ({ page }) => {
  await enter(page);
  await page.route('**/landing/contact.json', route => route.fulfill({ status: 404 }), { times: 1 });
  await button(page, 'Contact us').click();
  await expect(page.getByRole('alert')).toContainText('could not be loaded');
  await page.route('**/landing/contact.json', route => route.fulfill({ json: { html: '<p>Changed copy</p>' } }), { times: 1 });
  await button(page, 'Try again').click();
  await expect(page.getByRole('alert')).toContainText('page file changed');
  await button(page, 'Try again').click();
  await expect(heading(page)).toHaveText('Contact us');
});

test('fullscreen, opening the current page in a separate preview and live layer refresh', async ({ page, context }) => {
  await enter(page);
  await button(page, 'View options').click();
  await button(page, 'Fullscreen').click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await button(page, 'View options').click();
  await button(page, 'Exit fullscreen').click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
  await button(page, 'Contact us').click();
  await expect(heading(page)).toHaveText('Contact us');
  await button(page, 'View options').click();
  const opened = context.waitForEvent('page');
  await page.getByRole('link', { name: 'Open preview in new tab' }).click();
  const preview = await opened;
  await expect(preview).toHaveURL(/#preview\/contact$/);
  await expect(heading(preview)).toHaveText('Contact us');
  await expect(button(preview, 'Exit preview')).toBeVisible();
  await preview.close();
  await page.locator('iframe').evaluate(frame => {
    const doc = frame.contentDocument;
    const section = doc.createElement('section');
    section.setAttribute('aria-label', 'verification');
    section.textContent = 'Test fixture';
    doc.body.append(section);
  });
  await expect(button(page, 'Verification')).toBeVisible();
  await button(page, 'View options').click();
  await button(page, 'Reload page').click();
  await expect(heading(page)).toHaveText('Contact us');
  await expect(button(page, 'Verification')).toHaveCount(0);
});
