import { test, expect } from './auth'

test('dashboard loads with heading', async ({ page }) => {
  await page.goto('/dashboard')

  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
})

test('sidebar navigation to Members', async ({ page }) => {
  await page.goto('/dashboard')

  await page.getByRole('link', { name: 'Members' }).first().click()
  await expect(page).toHaveURL(/\/members/)
  await expect(page.getByRole('heading', { name: 'Members' })).toBeVisible()
})

test('sidebar navigation to Groups', async ({ page }) => {
  await page.goto('/dashboard')

  await page.getByRole('link', { name: 'Groups' }).first().click()
  await expect(page).toHaveURL(/\/groups/)
  await expect(page.getByRole('heading', { name: 'Small Groups' })).toBeVisible()
})
