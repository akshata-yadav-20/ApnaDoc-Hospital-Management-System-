import 'dotenv/config';
import mysql from 'mysql2/promise';
import { expect, test } from '@playwright/test';

const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || '123456';

// The auth page now uses Firebase for patients, so browser tests sign in
// through the API and reuse the session cookie in the browser context.
async function loginPatient(page) {
  const response = await page.context().request.post('/api/auth/login', {
    data: { email: 'demo@apnadoc.com', password: '123456' },
  });
  if (!response.ok()) throw new Error(`Patient API login failed: ${response.status()}`);
  await page.goto('/dashboard');
}

async function loginAdmin(page) {
  const response = await page.context().request.post('/api/auth/admin-login', {
    data: { passcode: ADMIN_PASSCODE },
  });
  if (!response.ok()) throw new Error(`Admin API login failed: ${response.status()}`);
  await page.goto('/dashboard');
}

async function cleanupTestPatient(email) {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'apnadoc',
    charset: 'utf8mb4',
  });
  try {
    await connection.execute('DELETE FROM appointments WHERE patient_email = ?', [email]);
    await connection.execute('DELETE FROM bed_bookings WHERE patient_email = ?', [email]);
    await connection.execute('DELETE FROM users WHERE email = ?', [email]);
  } finally {
    await connection.end();
  }
}

test('patient login and language choice persist across reloads', async ({ page }) => {
  await loginPatient(page);
  await expect(page.locator('.site-nav__brand-name')).toHaveText('ApnaDoc');
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.locator('.site-nav__desktop [data-dropdown-trigger]').first().click();
  await page.locator('[data-language-option="hi"]:visible').click();

  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await expect(page.locator('[data-language-name]').first()).toHaveText('हिंदी');
  expect(
    await page.evaluate(() => window.localStorage.getItem('apnadoc.language'))
  ).toBe('hi');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await expect(page.locator('[data-language-name]').first()).toHaveText('हिंदी');
});

test('all page content and AI chat follow the selected language', async ({ page }) => {
  await loginPatient(page);

  await page.evaluate(() => localStorage.setItem('apnadoc.language', 'hi'));
  await page.goto('/dashboard');

  await expect(page.locator('.dashboard__title')).toHaveText('रोगी डैशबोर्ड');
  await expect(page.locator('.service-tile__title').first()).toContainText(
    'अपॉइंटमेंट बुक करें'
  );
  await expect(page.locator('.welcome-banner__title')).toHaveText(
    'अपनाडॉक में आपका स्वागत है!'
  );

  await page.goto('/ai-assistant');
  const greeting = page.locator('.ai-message--assistant .ai-bubble__text').first();
  await expect(greeting).toContainText('नमस्ते');
  expect(await greeting.textContent()).not.toContain('Hello');
  await expect(page.locator('.ai-bubble__time').first()).not.toContainText(/[A-Za-z]/);

  let chatRequest = null;
  await page.route('**/api/chat', async (route) => {
    chatRequest = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ response: 'यह हिंदी में उत्तर है।' }),
    });
  });

  await page.fill('[data-chat-input]', 'सिरदर्द हो रहा है');
  await page.click('[data-chat-send]');
  await expect.poll(() => chatRequest?.language).toBe('hi');
  await expect(page.locator('.ai-message--assistant .ai-bubble__text')).toHaveCount(2);
  await expect(
    page.locator('.ai-message--assistant .ai-bubble__text').last()
  ).toHaveText('यह हिंदी में उत्तर है।');

  await page.locator('.site-nav__desktop [data-dropdown-trigger]').first().click();
  await page.locator('[data-language-option="en"]:visible').click();

  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('.ai-message--assistant .ai-bubble__text')).toHaveCount(1);
  await expect(page.locator('.ai-message--assistant .ai-bubble__text').first()).toContainText(
    'Hello'
  );
  expect(
    await page.locator('.ai-message--assistant .ai-bubble__text').first().textContent()
  ).not.toMatch(/[\u0900-\u097F]/);
});

test('admin pages and filters follow the selected language', async ({ page }) => {
  await loginAdmin(page);
  await page.evaluate(() => localStorage.setItem('apnadoc.language', 'hi'));
  await page.goto('/admin/patients');
  await page.waitForSelector('.admin-card');

  await expect(page.locator('.admin-patient-heading__title')).toHaveText('रोगी प्रबंधन');
  await expect(page.locator('[data-admin-search]')).toHaveAttribute(
    'placeholder',
    'नाम, ईमेल या फोन नंबर से खोजें...'
  );
  await expect(page.locator('.admin-card').first()).toContainText('वर्ष');
  await expect(page.locator('.admin-card').first()).toContainText('अंतिम यात्रा');

  await page.locator('.site-nav__desktop [data-dropdown-trigger]').first().click();
  await page.locator('[data-language-option="en"]:visible').click();
  await expect(page.locator('.admin-patient-heading__title')).toHaveText('Patient Management');
  await expect(page.locator('[data-admin-search]')).toHaveAttribute(
    'placeholder',
    'Search by name, email, or phone number...'
  );
});

test('forms, validation, and the date picker follow the selected language', async ({ page }) => {
  await loginPatient(page);
  await page.evaluate(() => localStorage.setItem('apnadoc.language', 'hi'));
  await page.goto('/appointments/book');

  await expect(page.locator('[data-submit-label]')).toHaveText('अपॉइंटमेंट बुक करें');
  await page.click('[data-datepicker-trigger]');
  await expect(page.locator('.calendar__caption')).toContainText(/[\u0900-\u097F]/);
  await expect(page.locator('.calendar__head-cell').first()).toHaveAttribute(
    'aria-label',
    'रविवार'
  );
  await page.keyboard.press('Escape');

  await page.click('[data-submit]');
  await expect(page.locator('[data-error-for="department"]')).toHaveText('आवश्यक');
  await expect(page.locator('[data-error-for="date"]')).toHaveText('कृपया तारीख चुनें');
  await expect(page.locator('[data-error-for="reason"]')).toHaveText(
    'कृपया विस्तृत कारण बताएं (कम से कम 10 अक्षर)'
  );
});

test('AI chat shows the typing indicator and renders HTML input as text', async ({ page }) => {
  await loginPatient(page);
  await page.goto('/ai-assistant');
  await page.waitForSelector('[data-chat-messages] .ai-bubble__text');

  const dialogs = [];
  page.on('dialog', async (dialog) => {
    dialogs.push(dialog.message());
    await dialog.dismiss();
  });

  await page.route('**/api/chat', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.continue();
  });

  const payload = '<img src=x onerror="window.__xss=1"> सीने में दर्द';
  await page.fill('[data-chat-input]', payload);
  await page.click('[data-chat-send]');

  await expect(page.locator('[data-typing="true"]')).toBeVisible();
  await expect(page.locator('.ai-message--user .ai-bubble__text')).toHaveText(payload);
  await expect(page.locator('[data-typing="true"]')).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator('.ai-message--assistant .ai-bubble__text')).toHaveCount(2);

  expect(dialogs).toEqual([]);
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  expect(await page.locator('.ai-bubble__text img').count()).toBe(0);
});

test('admin can confirm a pending appointment and the change survives reload', async ({
  page,
  request,
}) => {
  const email = `test-e2e-${Date.now()}@example.com`;
  const name = 'E2E XSS Patient';
  const reason = '<img src=x onerror="window.__xss=1"> Follow-up visit';

  const registration = await request.post('/api/auth/register', {
    data: {
      name,
      email,
      phone: '9876543210',
      password: 'secret123',
      confirmPassword: 'secret123',
    },
  });
  expect(registration.status()).toBe(201);

  const appointmentResponse = await request.post('/api/appointments', {
    data: {
      department: 'cardiology',
      doctor: 'dr-smith',
      date: '2099-01-15',
      time: '09:00',
      reason,
    },
  });
  expect(appointmentResponse.status()).toBe(201);

  try {
    await loginAdmin(page);
    await page.goto('/admin/appointments');
    await page.waitForSelector('.admin-card');

    await page.fill('[data-admin-search]', name);
    const card = page.locator('.admin-card').first();
    await expect(card).toHaveCount(1);
    await expect(card.locator('.admin-reason__text')).toContainText(reason);
    await expect(card.locator('.admin-reason__text img')).toHaveCount(0);
    await expect(card.locator('.badge')).toHaveText('Pending');

    await card.locator('.admin-action--confirm').click();
    await expect(page.locator('.admin-card').first().locator('.badge')).toHaveText('Confirmed');

    await page.reload();
    await page.waitForSelector('.admin-card');
    await page.fill('[data-admin-search]', name);
    await expect(
      page.locator('.admin-card').first().locator('.admin-action--complete')
    ).toBeVisible();
    await expect(page.locator('.admin-card').first().locator('.badge')).toHaveText('Confirmed');
  } finally {
    await cleanupTestPatient(email);
  }
});

test.describe('emergency geolocation', () => {
  test.use({
    geolocation: { latitude: 40.7128, longitude: -74.006 },
    permissions: ['geolocation'],
  });

  test('shows distances and sorts the nearest service first', async ({ page }) => {
    await page.goto('/emergency');

    const firstCard = page.locator('[data-service]').first();
    await expect(firstCard).toHaveAttribute('data-service', 'hospital-main');
    await expect(firstCard.locator('[data-distance-badge]')).toHaveText('0.0 km away');
    await expect(firstCard.locator('[data-distance-time]')).toBeVisible();
    await expect(page.locator('[data-distance-badge]:visible')).toHaveCount(3);
  });
});
