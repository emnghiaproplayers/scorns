import { randomBytes } from 'node:crypto';
import { expect, test } from '@playwright/test';
import {
  addBatchToCart,
  cleanAdmin,
  cleanBatch,
  confirmPhone,
  createAdmin,
  createBatch,
  findInList,
  newPhone,
  payOrder,
  SHIPPER_EMAIL,
  signInStaff,
} from './helpers';

// Same needs as the guest checkout test, plus internet access for the map and the ward list.
// Another phone than the other spec, which may start in the same millisecond.
const phone = `091${newPhone().slice(3)}`;
let batchId = '';
let batchTime = '';
let admin = { email: '', password: '' };
const shipper = { email: SHIPPER_EMAIL, password: randomBytes(12).toString('base64url') };
// A name of its own, so the select cannot pick an older account.
const shipperName = `Shipper thử ${Date.now() % 100_000}`;

test.describe.configure({ timeout: 300_000 });

test.beforeAll(() => {
  ({ batchId, time: batchTime } = createBatch());
  admin = createAdmin();
});

test.afterAll(() => {
  if (batchId) cleanBatch(batchId, phone);
  cleanAdmin();
});

test('a guest orders a delivery and follows it until it arrives', async ({
  browser,
  page,
}, info) => {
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

  const heading = await page.getByRole('heading', { level: 1 }).textContent();
  const code = heading?.match(/[A-Z0-9]{6}/)?.[0] ?? '';
  expect(code).toHaveLength(6);
  payOrder(code, 73_000);
  await expect(page.getByText('Tiệm sẽ giao khi bánh ra lò')).toBeVisible({ timeout: 15_000 });

  // The admin adds a shipper, saves the fees as they are, and works the order at the counter.
  const office = await (await browser.newContext()).newPage();
  await signInStaff(office, admin);
  await office.goto('/admin/delivery');
  await office.getByRole('button', { name: 'Thêm shipper' }).click();
  await office.getByLabel('Tên', { exact: true }).fill(shipperName);
  await office.getByLabel('Email đăng nhập').fill(shipper.email);
  await office.getByLabel('Mật khẩu (ít nhất 10 ký tự)').fill(shipper.password);
  await office.getByRole('button', { name: 'Tạo tài khoản' }).click();
  await expect(office.getByText('Đã tạo tài khoản.')).toBeVisible({ timeout: 30_000 });
  await office.getByRole('dialog').getByRole('button', { name: 'Đóng' }).click();
  await office.getByRole('button', { name: 'Lưu phí' }).click();
  await expect(office.getByText('Đã lưu phí giao.')).toBeVisible();

  await office.goto('/admin/orders');
  const card = office.getByTestId('order-card').filter({ hasText: code });
  await findInList(office, card);
  await expect(card.getByTestId('delivery-info')).toContainText('12 Bạch Đằng');
  await expect(card.getByRole('button', { name: 'Giao cho khách' })).toHaveCount(0);
  await card.getByRole('button', { name: 'Bắt đầu chuẩn bị' }).click();
  await findInList(office, card.getByRole('button', { name: 'Báo sẵn sàng' }));
  await card.getByRole('button', { name: 'Báo sẵn sàng' }).click();
  await expect(card.getByRole('button', { name: 'Báo sẵn sàng' })).toHaveCount(0);

  await office.goto('/admin/delivery');
  const job = office.getByTestId('delivery-card').filter({ hasText: code });
  await findInList(office, job);
  await job.getByLabel('Shipper').selectOption({ label: shipperName });
  await expect(job.getByText('Đã phân')).toBeVisible();
  await office.screenshot({ path: info.outputPath('admin-delivery.png'), fullPage: true });

  // The shipper, on a phone.
  const road = await (
    await browser.newContext({ viewport: { width: 390, height: 844 } })
  ).newPage();
  await signInStaff(road, shipper);
  await expect(road).toHaveURL(/\/shipper/, { timeout: 60_000 });
  const myJob = road.getByRole('link', { name: new RegExp(code) });
  await findInList(road, myJob);
  await myJob.click();
  await expect(road.getByRole('link', { name: 'Gọi khách' })).toHaveAttribute(
    'href',
    `tel:+84${phone.slice(1)}`,
    { timeout: 60_000 },
  );
  await road.getByRole('button', { name: 'Đã lấy hàng' }).click();
  await expect(page.getByText('Shipper đang trên đường')).toBeVisible({ timeout: 8000 });
  await road.screenshot({ path: info.outputPath('shipper.png'), fullPage: true });
  await road.getByLabel('Ghi chú (không bắt buộc)').fill('Gửi tận tay');
  await road.getByRole('button', { name: 'Đã giao', exact: true }).click();
  await expect(road.getByText('Ghi chú khi giao: Gửi tận tay')).toBeVisible();
  // The customer's page followed along, with no reload.
  await expect(page.getByText('Đơn đã được giao.')).toBeVisible({ timeout: 8000 });
  await page.screenshot({ path: info.outputPath('customer.png'), fullPage: true });
});
