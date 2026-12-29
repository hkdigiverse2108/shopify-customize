// Modified for BlockNest Store — Stage 1, owner and customer access.
import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const credentials = () => ({ email: randomUUID() + '@example.com', password: randomUUID() });

async function createAccount(page, { email, password }) {
  await page.goto('/#register');
  await page.getByLabel('Full name').fill('Casey Hill');
  await page.getByLabel('Email address').fill(email);
  await page.getByPlaceholder('Create a password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByText('Customer account',{exact:true})).toBeVisible();
}

test('register, rotate a missing access cookie, sign out, reject bad credentials and return', async ({ page, context }) => {
  const user = credentials();
  await createAccount(page, user);
  const [access, refresh] = await Promise.all(['bn_site_access', 'bn_refresh'].map(async name =>
    (await context.cookies()).find(cookie => cookie.name === name)));
  for (const cookie of [access, refresh]) {
    expect(cookie.httpOnly).toBeTruthy();
    expect(cookie.sameSite).toBe('Strict');
  }
  expect(await page.evaluate(() => document.cookie)).toBe('');
  await context.clearCookies({ name: 'bn_site_access' });
  await page.reload();
  await expect(page.getByText(user.email)).toBeVisible();
  const rotated = (await context.cookies()).find(c => c.name === 'bn_refresh');
  expect(rotated.value).not.toBe(refresh.value);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Email address')).toBeVisible();
  expect((await context.cookies()).length).toBe(0);
  await page.getByLabel('Email address').fill(user.email);
  await page.getByPlaceholder('Enter your password').fill('incorrect');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toContainText('Incorrect email or password');
  await page.getByPlaceholder('Enter your password').fill(user.password);
  await page.getByPlaceholder('Enter your password').press('Enter');
  await expect(page.getByText(user.email)).toBeVisible();
});

test('mobile errors, keyboard focus, password reveal and theme persistence', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await page.goto('/');
  await page.getByRole('link', { name: 'Create an account' }).click();
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByLabel('Full name')).toBeFocused();
  await expect(page.getByText('Enter a valid email address.')).toBeVisible();
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(page.getByPlaceholder('Create a password')).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Hide password' }).click();
  await expect(page.getByPlaceholder('Create a password')).toHaveAttribute('type', 'password');
  await expect(page.locator('aside')).toBeHidden();
  for (const width of [320, 390, 768, 861, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('two tabs reflect sign-out and clear private profile details', async ({ page, context }) => {
  const user = credentials();
  await createAccount(page, user);
  const second = await context.newPage();
  await second.goto('/');
  await expect(second.getByText(user.email)).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(second.getByText('Welcome back')).toBeVisible();
  await expect(second.getByText(user.email)).toHaveCount(0);
});

test('unavailable API offers retry, then loads sign-in', async ({ page }) => {
  await page.route('**/api/auth/session', route => route.abort(), { times: 1 });
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Could not reach BlockNest');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('Welcome back')).toBeVisible();
});
