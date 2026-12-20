import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

// Needs `pnpm dev` (web and API) on the development database with DEMO_MODE on.
const apiDir = fileURLToPath(new URL('../../../apps/api', import.meta.url));
const script = (...args: string[]) =>
  execFileSync(
    process.execPath,
    ['--env-file=../../.env', '--import', 'tsx', 'scripts/e2e-batch.ts', ...args],
    { cwd: apiDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
  );

const phone = `091${String(Date.now()).slice(-7)}`;
let batchId = '';

test.describe.configure({ timeout: 150_000 });

test.beforeAll(() => {
  ({ batchId } = JSON.parse(script('create').trim().split('\n').at(-1) ?? '{}'));
});

test.afterAll(() => {
  if (batchId) script('clean', batchId, `+84${phone.slice(1)}`);
});

test('one visitor holding two portions is seen by another within a second', async ({ browser }) => {
  const buyer = await (await browser.newContext()).newPage();
  const watcher = await (await browser.newContext()).newPage();
  const card = (page: typeof buyer) => page.locator(`[data-batch="${batchId}"]`);

  await watcher.goto('/oven');
  await expect(card(watcher).getByTestId('oven-left')).toHaveText('Còn 10 suất', {
    timeout: 60_000,
  });
  await buyer.goto('/oven');
  const add = card(buyer).getByRole('button', { name: 'Giữ suất' });
  await add.click();
  await add.click();
  await buyer.goto('/cart');
  await buyer.getByRole('button', { name: 'Giữ suất' }).click();

  const dialog = buyer.getByRole('dialog');
  await dialog.getByLabel('Tên của bạn').fill('Khách tủ bánh');
  await dialog.getByLabel('Số điện thoại').fill(phone);
  await dialog.getByRole('button', { name: 'Gửi mã' }).click();
  await expect(dialog.getByLabel('Mã 6 số')).toBeVisible();
  const inbox = await (await buyer.request.get('/api/dev/otp-inbox')).json();
  const sent = (inbox.items as { phoneNumber: string; code: string }[]).filter(
    (item) => item.phoneNumber === `+84${phone.slice(1)}`,
  );
  await dialog.getByLabel('Mã 6 số').fill(sent.at(-1)?.code ?? '');

  const held = buyer.waitForResponse(
    (response) => response.url().endsWith('/api/orders') && response.status() === 201,
    { timeout: 30_000 },
  );
  await dialog.getByRole('button', { name: 'Xác nhận' }).click();
  await held;

  // No reload on the other side: the socket carries the new number.
  await expect(card(watcher).getByTestId('oven-left')).toHaveText('Còn 8 suất', { timeout: 1000 });
});
