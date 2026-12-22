import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, type Page } from '@playwright/test';

const apiDir = fileURLToPath(new URL('../../../apps/api', import.meta.url));
const script = (...args: string[]) =>
  execFileSync(
    process.execPath,
    ['--env-file=../../.env', '--import', 'tsx', 'scripts/e2e-batch.ts', ...args],
    { cwd: apiDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
  );

export const newPhone = () => `090${String(Date.now()).slice(-7)}`;

/** One open batch for a test; `time` is its out time as the shop shows it. */
export const createBatch = (): { batchId: string; time: string } =>
  JSON.parse(script('create').trim().split('\n').at(-1) ?? '{}');

/** Removes the batch, its orders and the phone account the test made. */
export const cleanBatch = (batchId: string, phone: string) =>
  script('clean', batchId, `+84${phone.slice(1)}`);

/** Puts one portion of the batch in the cart and opens the cart. */
export async function addBatchToCart(page: Page, batchTime: string) {
  // The product page may be cached for a few seconds: reload until the new batch shows.
  const row = page.getByRole('listitem').filter({ hasText: batchTime });
  await expect(async () => {
    await page.goto('/menu/matcha-croissant');
    await expect(row.getByRole('button', { name: 'Giữ suất' })).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 90_000 });
  await row.getByRole('button', { name: 'Giữ suất' }).click();
  await page.goto('/cart');
}

/** Confirms the phone in the open dialog, reading the code from the demo inbox. */
export async function confirmPhone(page: Page, phone: string) {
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
