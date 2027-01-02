import { randomBytes } from 'node:crypto';
import { expect, test } from '@playwright/test';
import {
  cleanBaker,
  cleanOffice,
  createBaker,
  createOffice,
  findInList,
  signInStaff,
} from './helpers';

// Same needs as the guest checkout test. It makes its own admin and staff, and removes them.
let admin = { email: '', password: '' };
const staffName = `Thử ${Date.now() % 100_000}`;

test.describe.configure({ mode: 'serial', timeout: 150_000 });

test.beforeAll(() => {
  admin = createOffice();
});

test.afterAll(() => {
  cleanOffice();
  cleanBaker();
});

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

test('the admin prices a new ingredient and then re-prices it', async ({ page }) => {
  await signInStaff(page, admin);
  await page.goto('/admin/ingredients');
  const name = `Thử nguyên liệu ${Date.now() % 100_000}`;
  await page.getByRole('button', { name: 'Thêm nguyên liệu' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Tên tiếng Việt').fill(name);
  await dialog.getByLabel('Tên tiếng Anh').fill(`Test ${name}`);
  await dialog.getByLabel('Giá cả gói').fill('250000');
  await dialog.getByLabel('Gói chứa').fill('1000');
  await dialog.getByRole('button', { name: 'Tạo nguyên liệu' }).click();
  await expect(dialog).toBeHidden({ timeout: 30_000 });

  await page.getByRole('searchbox', { name: 'Tìm nguyên liệu' }).fill(name);
  const row = page.getByTestId('ingredient-row').filter({ hasText: name });
  await expect(row).toContainText('250 ₫/g');
  await row.getByRole('button', { name: 'Nhập giá mới' }).click();
  await dialog.getByLabel('Giá cả gói').fill('265000');
  await dialog.getByRole('button', { name: 'Lưu giá' }).click();
  await expect(dialog).toBeHidden({ timeout: 30_000 });
  await expect(row).toContainText('265 ₫/g');
  await expect(row).toContainText('6%');

  await row.getByRole('button', { name: 'Lịch sử giá' }).click();
  await expect(dialog.getByTestId('price-row')).toHaveCount(2);
});

test('the admin writes a recipe and a baker reads it without prices', async ({ page, browser }) => {
  await signInStaff(page, admin);
  await page.goto('/admin/ingredients');
  const ingredient = `Thử nguyên liệu công thức ${Date.now() % 100_000}`;
  await page.getByRole('button', { name: 'Thêm nguyên liệu' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Tên tiếng Việt').fill(ingredient);
  await dialog.getByLabel('Tên tiếng Anh').fill(`Test ${ingredient}`);
  await dialog.getByLabel('Giá cả gói').fill('250000');
  await dialog.getByLabel('Gói chứa').fill('1000');
  await dialog.getByRole('button', { name: 'Tạo nguyên liệu' }).click();
  await expect(dialog).toBeHidden({ timeout: 30_000 });

  // A product nobody has written a recipe for, so nothing real is overwritten.
  await page.goto('/admin/recipes');
  const write = page.getByRole('link', { name: 'Tạo công thức' }).first();
  await write.click();
  await expect(page).toHaveURL(/\/admin\/recipes\/./);
  const address = new URL(page.url()).pathname;
  await page.getByLabel('Sản lượng mỗi mẻ').fill('24');
  await page.getByLabel('Chọn nguyên liệu để thêm').selectOption({ label: `${ingredient} (g)` });
  await page.getByRole('button', { name: 'Thêm dòng' }).click();
  await page.getByLabel(`Lượng ${ingredient}`).fill('500');
  await page.getByRole('button', { name: 'Lưu công thức' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã lưu' })).toBeVisible();
  await expect(page.getByTestId('recipe-line')).toContainText('250 ₫/g');

  // The margin report picks the new recipe up, and a what-if changes nothing but the screen.
  await page.goto('/admin/costing');
  await expect(page.getByTestId('costing-row').first()).toBeVisible();
  await page.getByLabel('Nguyên liệu').selectOption({ label: `${ingredient} (250 ₫/g)` });
  await page.getByRole('slider').fill('40');
  await expect(page.getByRole('columnheader', { name: 'Lãi nếu đổi giá' })).toBeVisible();

  const context = await browser.newContext();
  const kitchen = await context.newPage();
  await signInStaff(kitchen, createBaker());
  await kitchen.goto(address);
  await expect(kitchen.getByTestId('recipe-line')).toContainText('500 g');
  await expect(kitchen.getByRole('main')).not.toContainText('₫');

  // 60 pieces of a 24-piece batch is two and a half times each amount.
  await kitchen.getByRole('link', { name: 'Nhân mẻ' }).click();
  await kitchen.getByLabel('Số bánh muốn nướng').fill('60');
  await expect(kitchen.getByTestId('scale-line')).toContainText('1.250 g');
  await expect(kitchen.getByRole('main')).not.toContainText('₫');
  await context.close();
});
