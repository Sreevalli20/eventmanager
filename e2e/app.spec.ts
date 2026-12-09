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

  test('registration can be created and cancelled', async ({ page }) => {
    // Open a known published, future demo event that accepts registrations
    await page.goto('/app/events');
    await page.getByPlaceholder(/search by title/i).fill('React Summit');
    const eventLink = page.getByRole('link', { name: 'React Summit 2026' }).first();
    await expect(eventLink).toBeVisible({ timeout: 15000 });
    await eventLink.click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 15000 });

    const name = `E2E Person ${Date.now()}`;
    const email = `e2e-${Date.now()}@example.com`;

    await page.getByRole('button', { name: 'Register', exact: true }).first().click();
    await page.getByRole('button', { name: 'New participant' }).click();
    await page.getByLabel('Full name').fill(name);
    await page.getByLabel('Email').fill(email);
    await page.locator('button[form="register-form"]').click();

    // Participant appears in the roster
    await expect(page.getByText(name).first()).toBeVisible({ timeout: 10000 });

    // Cancel the registration from the Registrations page
    await page.goto('/app/registrations');
    await page.getByRole('tab', { name: /All registrations/ }).click();
    await page.getByPlaceholder(/search name, email, event/i).fill(email);
    const row = page.locator('tr', { hasText: email }).first();
    await expect(row).toBeVisible({ timeout: 10000 });
    const cancelBtn = row.getByRole('button', { name: 'Cancel' });
    // The actions column sits inside a horizontally scrolling table on small
    // screens; activate via keyboard (same code path as a click).
    await cancelBtn.press('Enter');
    await page.getByRole('button', { name: 'Cancel registration', exact: true }).last().click();
    await expect(row.getByText('cancelled')).toBeVisible({ timeout: 10000 });
  });

  test('attendance marking persists after reload', async ({ page }) => {
    await page.goto('/app/attendance');
    await page.waitForTimeout(1500);
    // Prefer an unmarked row so the test proves a real state transition
    const unmarkedRow = page.locator('tr', { hasText: 'unmarked' }).first();
    const markBtn = (await unmarkedRow.count())
      ? unmarkedRow.getByRole('button', { name: /Mark .+ present/ }).first()
      : page.getByRole('button', { name: /Mark .+ present/ }).first();
    test.skip((await markBtn.count()) === 0, 'no registrants to mark');
    const label = (await markBtn.getAttribute('aria-label')) ?? '';
    const personName = label.replace(/^Mark /, '').replace(/ present$/, '');
    await markBtn.click();
    await page.waitForTimeout(800);

    await page.reload();
    await page.waitForTimeout(1500);
    const row = page.locator('tr', { hasText: personName }).first();
    await expect(row.getByText('present', { exact: true })).toBeVisible({ timeout: 10000 });
  });

  test('CSV import reports invalid rows', async ({ page }) => {
    await page.goto('/app/registrations');
    await page.getByRole('button', { name: 'Import CSV' }).click();
    await expect(page.getByRole('dialog', { name: /Import participants/ })).toBeVisible({ timeout: 10000 });

    const stamp = Date.now();
    const dupEmail = `csv-dup-${stamp}@example.com`;
    const csv = [
      'name,email,organization',
      `CSV Valid A ${stamp},csv-a-${stamp}@example.com,Acme`,
      ',missing-name@example.com,Skipped',
      'Bad Email,not-an-email,Skipped',
      `CSV Valid B ${stamp},csv-b-${stamp}@example.com,`,
      `CSV Dup ${stamp},${dupEmail},`,
      `CSV Dup Again ${stamp},${dupEmail.toUpperCase()},`,
    ].join('\n');

    await page.locator('#csv-file').setInputFiles({
      name: 'participants.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(csv),
    });
    await page.getByRole('button', { name: 'Import', exact: true }).click();

    await expect(page.getByText(/\d+ participants imported/)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Skipped rows:/)).toBeVisible();
    await expect(page.getByText(/Row 3:/)).toBeVisible();
    await expect(page.getByText(/Row 4:/)).toBeVisible();
    await expect(page.getByText(/Row 7:/)).toBeVisible();
  });

  test('settings preferences actually apply', async ({ page }) => {
    await page.goto('/app/settings');
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible({ timeout: 15000 });

    // Week start -> Monday should reorder the calendar weekday header
    await page.locator('#week-start').selectOption('mon');
    await page.goto('/app/calendar');
    await expect(page.locator('.grid.grid-cols-7').first().getByText('Mon', { exact: true }).first()).toBeVisible({ timeout: 15000 });
    const firstHeader = await page.locator('.grid.grid-cols-7 > div').first().innerText();
    expect(firstHeader.trim().toUpperCase()).toBe('MON');

    // Date format -> short should change rendered dates
    await page.goto('/app/settings');
    await page.locator('#date-format').selectOption('short');
    await page.goto('/app/events');
    await page.waitForTimeout(1200);
    const body = await page.locator('body').innerText();
    expect(body).toMatch(/\d{1,2}\/\d{1,2}\/\d{2,4}/);
  });
});
