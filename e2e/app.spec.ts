import { test, expect } from '@playwright/test';

test.describe('landing page', () => {
  test('loads with hero and navigation', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/EventFlow/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('one calm workspace');
    await expect(page.getByRole('link', { name: /get started/i }).first()).toBeVisible();
  });

  test('navigates to the app', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /open the app|get started/i }).first().click();
    await expect(page).toHaveURL(/\/app/);
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible({ timeout: 15000 });
  });
});

test.describe('app shell', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/app');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible({ timeout: 20000 });
  });

  test('dashboard shows real stats from demo data', async ({ page }) => {
    await expect(page.getByText('Total events')).toBeVisible();
    await expect(page.getByText('Upcoming events')).toBeVisible();
    await expect(page.getByText('Registration trends')).toBeVisible();
  });

  test('sidebar navigation reaches every page', async ({ page }) => {
    const routes: [string, RegExp][] = [
      ['Events', /Events/],
      ['Registrations', /Registrations/],
      ['Attendance', /Attendance/],
      ['Calendar', /Calendar/],
      ['Analytics', /Analytics/],
      ['Activity', /Activity/],
      ['Help', /Help/],
      ['Settings', /Settings/],
    ];
    const isMobile = (page.viewportSize()?.width ?? 1024) < 1024;
    for (const [label, heading] of routes) {
      if (isMobile) {
        await page.getByRole('button', { name: 'Open menu' }).click();
      }
      await page.getByRole('link', { name: label, exact: true }).first().click();
      await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible({ timeout: 10000 });
    }
  });

  test('global search opens with Cmd+K', async ({ page }) => {
    await page.keyboard.press('Control+k');
    await expect(page.getByRole('dialog', { name: 'Global search' })).toBeVisible();
    await page.keyboard.press('Escape');
  });

  test('event creation flow persists after reload', async ({ page }) => {
    await page.goto('/app/events?new=1');
    await expect(page.getByRole('heading', { name: 'Create event' })).toBeVisible({ timeout: 15000 });

    const title = `E2E Event ${Date.now()}`;
    await page.getByLabel('Title').fill(title);
    await page.getByLabel('Venue').fill('E2E Hall');
    await page.getByLabel('Description').fill('An end-to-end test event description.');
    await page.getByRole('button', { name: 'Create event' }).last().click();

    await expect(page.getByText(title)).toBeVisible({ timeout: 10000 });
    await page.reload();
    await page.getByPlaceholder(/search by title/i).fill(title);
    await expect(page.getByText(title)).toBeVisible({ timeout: 10000 });
  });
});
