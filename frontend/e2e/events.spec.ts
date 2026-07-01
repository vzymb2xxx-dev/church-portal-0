import { test, expect } from './auth'

const uniqueName = () => `E2E Event ${Date.now()}`
const today = () => new Date().toISOString().slice(0, 10)

test('create an event', async ({ page }) => {
  await page.goto('/events')

  await page.getByRole('button', { name: 'Add Event' }).click()

  const name = uniqueName()
  await page.fill('#event-name', name)
  await page.fill('#event-date', today())
  await page.click('button[type="submit"]')

  await page.waitForResponse(resp =>
    resp.url().includes('/api/events') && resp.request().method() === 'POST' && resp.ok(),
  )

  // Events page auto-opens a detail modal after create — close it
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).first().click()
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // Verify event appears in the list
  await expect(page.locator('tbody tr').filter({ hasText: name })).toBeVisible()
})

test('edit an event', async ({ page }) => {
  await page.goto('/events')

  // Create an event to edit
  const originalName = uniqueName()
  await page.getByRole('button', { name: 'Add Event' }).click()
  await page.fill('#event-name', originalName)
  await page.fill('#event-date', today())
  await page.click('button[type="submit"]')
  await page.waitForResponse(resp =>
    resp.url().includes('/api/events') && resp.request().method() === 'POST' && resp.ok(),
  )

  // Close auto-opened detail modal
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).first().click()
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // Edit the event
  const row = page.locator('tbody tr').filter({ hasText: originalName })
  await row.getByRole('button', { name: 'Edit' }).click()

  const editedName = originalName.replace('Event', 'Edited')
  await page.fill('#event-name', editedName)
  await page.click('button[type="submit"]')

  await page.waitForResponse(resp =>
    resp.url().includes('/api/events/') && resp.request().method() === 'PUT' && resp.ok(),
  )

  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('tbody tr').filter({ hasText: editedName })).toBeVisible()
})

test('delete an event', async ({ page }) => {
  await page.goto('/events')

  // Create an event to delete
  const name = uniqueName()
  await page.getByRole('button', { name: 'Add Event' }).click()
  await page.fill('#event-name', name)
  await page.fill('#event-date', today())
  await page.click('button[type="submit"]')
  await page.waitForResponse(resp =>
    resp.url().includes('/api/events') && resp.request().method() === 'POST' && resp.ok(),
  )

  // Close auto-opened detail modal
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).first().click()
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // Delete the event
  const row = page.locator('tbody tr').filter({ hasText: name })
  await row.getByRole('button', { name: 'Delete' }).click()

  // Confirm in dialog
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()

  // Wait for the undo toast to auto-expire and trigger the DELETE API call
  await page.waitForResponse(resp =>
    resp.url().includes('/api/events/') && resp.request().method() === 'DELETE' && resp.ok(),
  )

  // Reload to verify deletion from the server
  await page.reload()
  await expect(page.locator('tbody tr').filter({ hasText: name })).toHaveCount(0)
})
