import { randomBytes } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { cleanOffice, createOffice, findInList, signInStaff } from './helpers';

// Same needs as the guest checkout test. It makes its own admin and staff, and removes them.
let admin = { email: '', password: '' };
const staffName = `Thử ${Date.now() % 100_000}`;

test.describe.configure({ mode: 'serial', timeout: 150_000 });

test.beforeAll(() => {
  admin = createOffice();
});

test.afterAll(() => cleanOffice());

test('the admin sees today, adds a staff account and locks it', async ({ page }) => {
  await signInStaff(page, admin);
  await page.goto('/admin');
  await expect(page.getByTestId('figure-revenue')).toBeVisible({ timeout: 30_000 });

  await page.goto('/admin/staff');
  await page.getByRole('button', { name: 'Thêm nhân viên' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Họ tên').fill(staffName);
  await dialog.getByLabel('Email').fill(`e2e-staff-${Date.now()}@test.invalid`);
  await dialog.getByLabel('Mật khẩu tạm').fill(randomBytes(12).toString('base64url'));
  await dialog.getByLabel('Vai trò').selectOption('BAKER');
  await dialog.getByRole('button', { name: 'Tạo tài khoản' }).click();
  await expect(dialog).toBeHidden({ timeout: 30_000 });

  const row = page.getByTestId('staff-row').filter({ hasText: staffName });
  await findInList(page, row);
  await row.getByRole('button', { name: 'Khóa', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận' }).click();
  await expect(row).toContainText('Đã khóa');
});

test('the admin changes a waiting time and puts it back', async ({ page }) => {
  await signInStaff(page, admin);
  await page.goto('/admin/settings');
  const grace = page.getByLabel('Phút ân hạn đến lấy bánh');
  const before = await grace.inputValue();
  for (const value of [String(Number(before) + 5), before]) {
    await grace.fill(value);
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Đã lưu' })).toBeVisible();
    await page.reload();
    await expect(grace).toHaveValue(value);
  }
});
