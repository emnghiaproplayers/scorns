import { expect, test } from '@playwright/test';
import { addBatchToCart, cleanBatch, confirmPhone, createBatch, newPhone } from './helpers';

// Same needs as the guest checkout test, plus internet access for the map and the ward list.
// Another phone than the other spec, which may start in the same millisecond.
const phone = `091${newPhone().slice(3)}`;
let batchId = '';
let batchTime = '';

test.describe.configure({ timeout: 150_000 });

test.beforeAll(() => {
  ({ batchId, time: batchTime } = createBatch());
});

test.afterAll(() => {
  if (batchId) cleanBatch(batchId, phone);
});

test('a guest has an order delivered to a pin on the map', async ({ page }) => {
  await addBatchToCart(page, batchTime);
  await page.getByLabel('Giao tận nơi').check();
  await page.getByLabel('Phường / xã (Đà Nẵng)').selectOption({ index: 1 });
  await page.getByLabel('Số nhà, tên đường').fill('12 Bạch Đằng');
  await page.getByLabel('Người nhận', { exact: true }).fill('Khách thử');
  await page.getByLabel('Số điện thoại người nhận').fill(phone);

  // A tap beside the shop marker is inside the first ring at this zoom.
  const map = page.getByTestId('delivery-map');
  await map.scrollIntoViewIfNeeded();
  await expect(map.locator('canvas')).toBeVisible();
  const box = await map.boundingBox();
  if (!box) throw new Error('The map has no size');
  await map.click({ position: { x: box.width / 2 + 30, y: box.height / 2 } });
  await expect(page.getByTestId('delivery-quote')).toContainText('phí giao 15.000');
  await expect(page.getByTestId('cart-total')).toContainText('73.000');

  await page.getByRole('button', { name: 'Giữ suất' }).click();
  await confirmPhone(page, phone);

  await expect(page).toHaveURL(/\/orders\//, { timeout: 30_000 });
  await expect(page.getByTestId('delivery-info')).toContainText('12 Bạch Đằng');
  await expect(page.getByText('73.000').first()).toBeVisible();
});
