import { test, expect } from '@playwright/test'

test('successful login redirects to dashboard', async ({ page }) => {
  await page.goto('/')

  await page.fill('#login-email', 'admin@church.local')
  await page.fill('#login-password', 'password')
  await page.click('button[type="submit"]')

  await expect(page).toHaveURL(/\/dashboard/)
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
})

test('invalid credentials show error', async ({ page }) => {
  await page.goto('/')

  await page.fill('#login-email', 'admin@church.local')
  await page.fill('#login-password', 'wrongpassword')
  await page.click('button[type="submit"]')

  await expect(page.getByText('Invalid email or password.')).toBeVisible()
  await expect(page).toHaveURL('/')
})
