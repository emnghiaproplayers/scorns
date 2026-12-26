import { expect, test } from '@playwright/test';
import {
  addBatchToCart,
  cleanBatch,
  confirmPhone,
  createBatch,
  giveVoucher,
  newPhone,
} from './helpers';

// Needs `pnpm dev` (web and API) on the development database with DEMO_MODE on: the phone code is
// read from the demo inbox. It creates its own batch and removes what it made.
const phone = newPhone();
let batchId = '';
let batchTime = '';

// A dev server compiles each page on first visit, so give the flow room.
test.describe.configure({ mode: 'serial', timeout: 150_000 });

test.beforeAll(() => {
  ({ batchId, time: batchTime } = createBatch());
});

test.afterAll(() => {
  if (batchId) cleanBatch(batchId, phone);
});

let orderCode = '';

test('a guest orders with a name and a phone code, without leaving the cart', async ({ page }) => {
  await addBatchToCart(page, batchTime);
  await page.evaluate(() => {
    (window as unknown as { alive: boolean }).alive = true;
  });
  await page.getByRole('button', { name: 'Giữ suất' }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Gửi mã' })).toBeDisabled();
  await dialog.getByLabel('Tên của bạn').fill('Khách thử');
  await confirmPhone(page, phone);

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
  await confirmPhone(page, phone);
  await expect(page).toHaveURL(/\/orders\/(?!track)/, { timeout: 30_000 });
  await expect(page.getByRole('heading', { level: 1 })).toContainText(orderCode);
});

test('a voucher worth more than the cart pays the order, and the rest comes back', async ({
  page,
}) => {
  giveVoucher(phone, 200_000);
  await page.goto('/orders/track');
  await page.getByLabel('Mã đơn').fill(orderCode);
  await page.getByRole('button', { name: 'Xem đơn' }).click();
  await confirmPhone(page, phone);
  await expect(page).toHaveURL(/\/orders\/(?!track)/, { timeout: 30_000 });

  await addBatchToCart(page, batchTime);
  await page.getByLabel('Voucher').selectOption({ index: 1 });
  await expect(page.getByTestId('cart-discount')).toBeVisible();
  await expect(page.getByTestId('cart-total')).toHaveText(/^0/);
  await page.getByRole('button', { name: 'Giữ suất' }).click();

  await expect(page).toHaveURL(/\/orders\/(?!track)/, { timeout: 30_000 });
  await expect(page.getByText('Đã nhận thanh toán')).toBeVisible();
  await page.goto('/cart');
  await addBatchToCart(page, batchTime);
  // What was left over is offered again.
  await expect(page.getByLabel('Voucher').locator('option')).toHaveCount(2);

  // Still signed in (a fourth code within ten minutes would be refused): My orders, and ordering again.
  await page.goto('/account/orders');
  const mine = page.getByTestId('my-order').filter({ hasText: orderCode });
  await expect(mine).toBeVisible();
  await mine.getByRole('button', { name: 'Đặt lại' }).click();
  await expect(page.getByText(/Đã thêm \d+ phần vào giỏ/)).toBeVisible();
});
