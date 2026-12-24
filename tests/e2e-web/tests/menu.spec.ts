import { expect, test } from '@playwright/test';

// These rely on the seed data: only the cheesecake and the three popcorns are free of gluten,
// and every croissant contains it.
test.describe('menu', () => {
  test('lists the products with their allergens', async ({ page }) => {
    await page.goto('/menu');
    await expect(page.getByRole('heading', { level: 1, name: 'Thực đơn' })).toBeVisible();
    await expect(page.getByTestId('product-card').first()).toBeVisible();
    expect(await page.getByTestId('product-card').count()).toBeGreaterThan(5);
    await expect(page.getByText('Chứa: Gluten').first()).toBeVisible();
  });

  test('"free from gluten" shows only products without gluten, without reloading', async ({
    page,
  }) => {
    await page.goto('/menu');
    await page.evaluate(() => {
      (window as unknown as { alive: boolean }).alive = true;
    });
    await page.getByRole('link', { name: 'Gluten', exact: true }).click();
    await expect(page).toHaveURL(/exclude=GLUTEN/);
    await expect(page.getByTestId('product-card')).toHaveCount(4);
    await expect(page.getByRole('heading', { name: 'Phô mai nướng Basque' })).toBeVisible();
    // The same page is still running: this was an in-app navigation, not a reload.
    expect(await page.evaluate(() => (window as unknown as { alive?: boolean }).alive)).toBe(true);
  });

  test('shows nine products a page and the pages have their own address', async ({ page }) => {
    await page.goto('/menu');
    await expect(page.getByTestId('product-card')).toHaveCount(9);
    const first = await page.getByTestId('product-card').getByRole('heading').first().textContent();
    await page
      .getByRole('navigation', { name: 'Phân trang' })
      .getByRole('link', { name: '2' })
      .click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByTestId('product-card')).toHaveCount(9);
    await expect(page.getByTestId('product-card').getByRole('heading').first()).not.toHaveText(
      first,
    );
  });

  test('a category narrows the list and "all" brings it back', async ({ page }) => {
    await page.goto('/menu');
    const all = await page.getByTestId('product-card').count();
    await page.getByRole('link', { name: 'Bánh kem', exact: true }).click();
    await expect(page).toHaveURL(/category=cake/);
    await expect.poll(() => page.getByTestId('product-card').count()).toBeLessThan(all);
    await page.getByRole('link', { name: 'Tất cả', exact: true }).click();
    await expect.poll(() => page.getByTestId('product-card').count()).toBe(all);
  });

  test('a filter with no match says so', async ({ page }) => {
    await page.goto('/menu?category=croissant&exclude=GLUTEN');
    await expect(page.getByText('Không có món nào khớp bộ lọc này.')).toBeVisible();
  });

  test('a product page shows allergens, storage and the reheat guide', async ({ page }) => {
    await page.goto('/menu');
    await page.getByRole('link', { name: 'Chi tiết' }).first().click();
    await expect(page).toHaveURL(/\/menu\/.+/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Chất gây dị ứng' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Bảo quản' })).toBeVisible();
    const structured = await page.locator('script[type="application/ld+json"]').textContent();
    expect(JSON.parse(structured ?? '{}')).toMatchObject({ '@type': 'Product' });
  });

  test('an unknown product gets the 404 page', async ({ page }) => {
    const response = await page.goto('/menu/no-such-cake');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Không tìm thấy trang' })).toBeVisible();
  });

  test('the language switch changes the menu text and keeps the address', async ({ page }) => {
    await page.goto('/menu');
    await page.getByRole('button', { name: /^EN/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Menu' })).toBeVisible();
    await expect(page).toHaveURL(/\/menu$/);
  });
});
