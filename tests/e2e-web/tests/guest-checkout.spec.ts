import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, type Page, test } from '@playwright/test';

// Needs `pnpm dev` (web and API) on the development database with DEMO_MODE on: the phone code is
// read from the demo inbox. It creates its own batch and removes what it made.
const apiDir = fileURLToPath(new URL('../../../apps/api', import.meta.url));
const script = (...args: string[]) =>
  execFileSync(
    process.execPath,
    ['--env-file=../../.env', '--import', 'tsx', 'scripts/e2e-batch.ts', ...args],
    { cwd: apiDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
  );

const digits = String(Date.now()).slice(-7);
const phone = `090${digits}`;
let batchId = '';
let batchTime = '';

// A dev server compiles each page on first visit, so give the flow room.
test.describe.configure({ mode: 'serial', timeout: 150_000 });

test.beforeAll(() => {
  ({ batchId, time: batchTime } = JSON.parse(script('create').trim().split('\n').at(-1) ?? '{}'));
});

test.afterAll(() => {
  if (batchId) script('clean', batchId, `+84${phone.slice(1)}`);
});

async function confirmPhone(page: Page) {
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Số điện thoại').fill(phone);
  await dialog.getByRole('button', { name: 'Gửi mã' }).click();
  await expect(dialog.getByLabel('Mã 6 số')).toBeVisible();
  const inbox = await (await page.request.get('/api/dev/otp-inbox')).json();
  const sent = (inbox.items as { phoneNumber: string; code: string; sentAt: string }[])
    .filter((item) => item.phoneNumber === `+84${phone.slice(1)}`)
    .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  await dialog.getByLabel('Mã 6 số').fill(sent[0]?.code ?? '');
  await dialog.getByRole('button', { name: 'Xác nhận' }).click();
}

let orderCode = '';

test('a guest orders with a name and a phone code, without leaving the cart', async ({ page }) => {
  // The product page may be cached for a few seconds: reload until the new batch shows.
  const row = page.getByRole('listitem').filter({ hasText: batchTime });
  await expect(async () => {
    await page.goto('/menu/matcha-croissant');
    await expect(row.getByRole('button', { name: 'Giữ suất' })).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 90_000 });
  await row.getByRole('button', { name: 'Giữ suất' }).click();
  await page.goto('/cart');
  await page.evaluate(() => {
    (window as unknown as { alive: boolean }).alive = true;
  });
  await page.getByRole('button', { name: 'Giữ suất' }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Gửi mã' })).toBeDisabled();
  await dialog.getByLabel('Tên của bạn').fill('Khách thử');
  await confirmPhone(page);

  await expect(page).toHaveURL(/\/orders\//, { timeout: 30_000 });
  // The order page arrived by in-app navigation: nothing reloaded on the way.
  expect(await page.evaluate(() => (window as unknown as { alive?: boolean }).alive)).toBe(true);
  const heading = await page.getByRole('heading', { level: 1 }).textContent();
  orderCode = heading?.match(/[A-Z0-9]{6}/)?.[0] ?? '';
  expect(orderCode).toHaveLength(6);
  // The header shows the name just typed, not the masked phone, without a reload.
  await expect(page.getByRole('link', { name: 'Xin chào, Khách thử' })).toBeVisible();
});

test('the order can be found again with its code and the same phone', async ({ page }) => {
  await page.goto('/orders/track');
  await page.getByLabel('Mã đơn').fill(orderCode.toLowerCase());
  await page.getByRole('button', { name: 'Xem đơn' }).click();
  await confirmPhone(page);
  await expect(page).toHaveURL(/\/orders\/(?!track)/, { timeout: 30_000 });
  await expect(page.getByRole('heading', { level: 1 })).toContainText(orderCode);
});
