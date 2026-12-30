import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, type Locator, type Page } from '@playwright/test';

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

export const giveVoucher = (phone: string, valueVnd: number) =>
  script('voucher', `+84${phone.slice(1)}`, String(valueVnd));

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

const lastJson = (text: string) => JSON.parse(text.trim().split('\n').at(-1) ?? '{}');

export const SHIPPER_EMAIL = 'e2e-shipper@test.invalid';
export const createAdmin = (): { email: string; password: string } => lastJson(script('admin'));
export const cleanAdmin = () => script('clean-admin');

export const createOffice = (): { email: string; password: string } => lastJson(script('office'));
export const cleanOffice = () => script('clean-office');

export const createBaker = (): { email: string; password: string } => lastJson(script('baker'));
export const cleanBaker = () => script('clean-baker');

/**
 * Turns pages until the row is on screen. The development database keeps older rows, so a new one
 * may not be on the first page.
 */
export async function findInList(page: Page, row: Locator) {
  await expect
    .poll(
      async () => {
        if (await row.first().isVisible()) return true;
        const next = page.getByRole('button', { name: 'Trang sau' });
        for (const button of await next.all()) {
          if (await button.isEnabled()) {
            await button.click();
            return row.first().isVisible();
          }
        }
        // Past the end of every list: start over, the row may still be loading.
        const first = page.getByRole('button', { name: '1', exact: true });
        for (const button of await first.all()) await button.click();
        return false;
      },
      { timeout: 60_000, intervals: [500] },
    )
    .toBe(true);
}

/** Pays an order the way SePay would: a signed delivery to the local API. */
export function payOrder(code: string, amountVnd: number) {
  execFileSync(
    process.execPath,
    [
      '--env-file=../../.env',
      '--import',
      'tsx',
      'scripts/webhook-simulate.ts',
      code,
      String(amountVnd),
    ],
    { cwd: apiDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
  );
}

export async function signInStaff(page: Page, account: { email: string; password: string }) {
  await page.goto('/login');
  await page.getByRole('tab', { name: 'Tôi là nhân viên' }).click();
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Mật khẩu').fill(account.password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).not.toHaveURL(/\/(login|after-login)/, { timeout: 60_000 });
}
