import { test, expect } from '@playwright/test';

// Every admin page, in every app, against the new backend: it opens and no request fails.
const APPS = ['JEE Main', 'NEET', 'JEE Advanced', 'MPSC', 'MHT-CET Engineering', 'MHT-CET Medical', 'पोलीस भरती'];
const PAGES = ['dashboard', 'set-test', 'predefined-tests', 'users', 'activity-logs', 'support', 'offer-banner', 'screens', 'settings'];

async function pickApp(page, name) {
  await page.locator('.ant-select').filter({ has: page.getByRole('combobox', { name: 'App' }) }).click();
  const option = page.locator(`.ant-select-item-option[title="${name}"]`);
  if (!(await option.isVisible())) { // the list draws only the rows in view
    await page.locator('.rc-virtual-list-holder').hover();
    await page.mouse.wheel(0, 1000);
  }
  await option.click();
}

for (const app of APPS) {
  test(`${app}: every page loads`, async ({ page }) => {
    const failed = [];
    page.on('response', (r) => { if (r.url().includes(':8100') && r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
    page.on('pageerror', (e) => failed.push(e.message));
    await page.goto('/login');
    await pickApp(page, app);
    await page.getByPlaceholder('Enter your email').fill('admin@example.com');
    await page.getByPlaceholder('Enter your password').fill('local-test-admin');
    await page.getByRole('button', { name: /sign in|log ?in/i }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.locator('.ant-menu-item').first()).toBeVisible();
    const links = await page.locator('.ant-menu-item').allInnerTexts();
    for (const label of links) {
      await page.locator('.ant-menu-item', { hasText: label }).click();
      await page.waitForLoadState('networkidle');
      await page.screenshot({ path: `../../tmp/admin-pages/${app}-${label}.png` });
    }
    expect(links.length).toBeGreaterThanOrEqual(PAGES.length - 1);
    expect(failed).toEqual([]);
  });
}
