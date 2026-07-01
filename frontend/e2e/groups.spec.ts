import { test, expect } from './auth'

const uniqueName = () => `E2E Group ${Date.now()}`

test('create a group', async ({ page }) => {
  await page.goto('/groups')

  await page.getByRole('button', { name: 'Add Group' }).click()

  const name = uniqueName()
  await page.fill('#group-name', name)
  await page.fill('#group-desc', 'Created by E2E test')
  await page.click('button[type="submit"]')

  await page.waitForResponse(resp =>
    resp.url().includes('/api/groups') && resp.request().method() === 'POST' && resp.ok(),
  )

  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('tbody tr').filter({ hasText: name })).toBeVisible()
})

test('edit a group', async ({ page }) => {
  await page.goto('/groups')

  // Create a group to edit
  const originalName = uniqueName()
  await page.getByRole('button', { name: 'Add Group' }).click()
  await page.fill('#group-name', originalName)
  await page.click('button[type="submit"]')
  await page.waitForResponse(resp =>
    resp.url().includes('/api/groups') && resp.request().method() === 'POST' && resp.ok(),
  )
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // Edit the group
  const row = page.locator('tbody tr').filter({ hasText: originalName })
  await row.getByRole('button', { name: 'Edit' }).click()

  const editedName = originalName.replace('Group', 'Edited')
  await page.fill('#group-name', editedName)
  await page.click('button[type="submit"]')

  await page.waitForResponse(resp =>
    resp.url().includes('/api/groups/') && resp.request().method() === 'PUT' && resp.ok(),
  )

  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('tbody tr').filter({ hasText: editedName })).toBeVisible()
})

test('delete a group', async ({ page }) => {
  await page.goto('/groups')

  // Create a group to delete
  const name = uniqueName()
  await page.getByRole('button', { name: 'Add Group' }).click()
  await page.fill('#group-name', name)
  await page.click('button[type="submit"]')
  await page.waitForResponse(resp =>
    resp.url().includes('/api/groups') && resp.request().method() === 'POST' && resp.ok(),
  )
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // Delete the group
  const row = page.locator('tbody tr').filter({ hasText: name })
  await row.getByRole('button', { name: 'Delete' }).click()

  // Confirm in dialog
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()

  // Wait for the undo toast to auto-expire and trigger the DELETE API call
  await page.waitForResponse(resp =>
    resp.url().includes('/api/groups/') && resp.request().method() === 'DELETE' && resp.ok(),
  )

  // Reload to verify deletion from the server
  await page.reload()
  await expect(page.locator('tbody tr').filter({ hasText: name })).toHaveCount(0)
})
