import { test, expect } from '@playwright/test';

const EMAIL = 'admin@example.com';
const PASSWORD = 'local-test-admin';

async function pickApp(page, name) {
  // the select draws its value over the input, so click the box itself
  await page.locator('.ant-select').filter({ has: page.getByRole('combobox', { name: 'App' }) }).click();
  const option = page.locator(`.ant-select-item-option[title="${name}"]`);
  if (!(await option.isVisible())) { // the list draws only the rows in view
    await page.locator('.rc-virtual-list-holder').hover();
    await page.mouse.wheel(0, 1000);
  }
  await option.click();
}

async function login(page) {
  await page.getByPlaceholder('Enter your email').fill(EMAIL);
  await page.getByPlaceholder('Enter your password').fill(PASSWORD);
  await page.getByRole('button', { name: /sign in|log ?in/i }).click();
}

test('each app has its own login, and switching keeps both', async ({ page }) => {
  await page.goto('/login');
  await pickApp(page, 'MPSC');
  await login(page);
  await expect(page.getByText('Test Admin mpsc-gs').first()).toBeVisible();

  await pickApp(page, 'NEET'); // never signed in here
  await expect(page.getByPlaceholder('Enter your email')).toBeVisible();
  await login(page);
  await expect(page.getByText('Test Admin neet').first()).toBeVisible();

  await pickApp(page, 'MPSC'); // still signed in
  await expect(page.getByText('Test Admin mpsc-gs').first()).toBeVisible();
});

test('the App screens page saves for that app only', async ({ page }) => {
  await page.goto('/login');
  await pickApp(page, 'JEE Advanced');
  await login(page);
  await expect(page.getByText('Test Admin jee-advanced').first()).toBeVisible();
  await page.getByRole('menuitem', { name: 'App screens' }).click();
  await expect(page.getByText('Version 0')).toBeVisible();

  await page.getByLabel('Android', { exact: true }).fill('1.0.0');
  await page.getByRole('switch', { name: 'Use a custom home screen' }).click();
  const editor = page.getByLabel('Home screen JSON');
  await editor.fill('{ "blocks": [ { "type": "hologram" } ] }');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('pre')).toContainText('blocks'); // the server's reason

  await editor.fill('{ not json');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('pre')).toContainText('not valid JSON');

  await page.getByRole('button', { name: 'Start from the built-in screen' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Version 1')).toBeVisible();
  await page.screenshot({ path: '../../tmp/admin-screens.png', fullPage: true });

  const saved = await (await page.request.get('http://127.0.0.1:8100/api/public/ui-config', { headers: { 'X-App-Key': 'jeeadvanced' } })).json();
  expect(saved.data.app.min_version).toEqual({ android: '1.0.0' });
  expect(saved.data.home.blocks.map((b) => b.type)).toEqual(['notices', 'practice', 'recent_activities']);
  const other = await (await page.request.get('http://127.0.0.1:8100/api/public/ui-config', { headers: { 'X-App-Key': 'neet' } })).json();
  expect(other.data.version).toBe(0);
});
