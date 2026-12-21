import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

// Needs `pnpm dev` (web and API) on the development database. It makes its own baker and batch.
const apiDir = fileURLToPath(new URL('../../../apps/api', import.meta.url));
const script = (...args: string[]) =>
  execFileSync(
    process.execPath,
    ['--env-file=../../.env', '--import', 'tsx', 'scripts/e2e-batch.ts', ...args],
    { cwd: apiDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
  );
const lastJson = (text: string) => JSON.parse(text.trim().split('\n').at(-1) ?? '{}');

let batchId = '';
let baker = { email: '', password: '' };

test.describe.configure({ mode: 'serial', timeout: 180_000 });

test.beforeAll(() => {
  ({ batchId } = lastJson(script('create', 'PLANNED')));
  baker = lastJson(script('baker'));
});

test.afterAll(() => {
  if (batchId) script('clean', batchId);
  script('clean-baker');
});

test('the baker starts and takes out a batch, and the shop shows "just out" without a reload', async ({
  browser,
}) => {
  const shop = await (await browser.newContext()).newPage();
  const kitchen = await (await browser.newContext()).newPage();
  const shopCard = shop.locator(`[data-batch="${batchId}"]`);

  await shop.goto('/oven');
  await expect(shopCard.getByTestId('oven-left')).toBeVisible({ timeout: 90_000 });
  await expect(shopCard.getByText('Sắp nướng')).toBeVisible();

  await kitchen.goto('/login');
  await kitchen.getByRole('button', { name: 'Tôi là nhân viên' }).click();
  await kitchen.getByLabel('Email').fill(baker.email);
  await kitchen.getByLabel('Mật khẩu').fill(baker.password);
  await kitchen.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(kitchen).toHaveURL(/\/admin/, { timeout: 60_000 });
  await kitchen.goto('/admin/kitchen');
  const card = kitchen.locator(`[data-batch="${batchId}"]`);
  await expect(card.getByRole('timer')).toBeVisible({ timeout: 90_000 });

  await card.getByRole('button', { name: 'Bắt đầu nướng' }).click();
  await expect(card.getByRole('button', { name: 'Ra lò' })).toBeVisible();
  await expect(shopCard.getByText('Đang nướng')).toBeVisible({ timeout: 3000 });

  await card.getByRole('button', { name: 'Ra lò' }).click();
  // The customer board changes within seconds, with no reload on that page.
  await expect(shopCard.getByText('Mới ra lò')).toBeVisible({ timeout: 3000 });
  await expect(card.getByRole('button', { name: 'Ra lò' })).toHaveCount(0);
});

test('a customer cannot open the kitchen screen', async ({ page }) => {
  await page.goto('/admin/kitchen');
  await expect(page).toHaveURL(/\/login|\/$/);
});
