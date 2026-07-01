import { test, expect } from './auth'

const uniqueName = () => `E2E Member ${Date.now()}`

test('create a member', async ({ page }) => {
  await page.goto('/members')

  await page.click('[data-tour-id="add-member-btn"]')

  const name = uniqueName()
  await page.fill('#member-name', name)
  await page.fill('#member-phone', '555-0100')
  await page.fill('#member-email', `e2e.${Date.now()}@test.local`)
  await page.click('button[type="submit"]')

  // Wait for the create API call to complete
  await page.waitForResponse(resp =>
    resp.url().includes('/api/members') && resp.request().method() === 'POST' && resp.ok(),
  )

  // Dialog closes after save
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // Search for the created member
  await page.fill('#members-search', name)
  await expect(page.locator('tbody tr').filter({ hasText: name })).toBeVisible()
})

test('search filters members', async ({ page }) => {
  await page.goto('/members')

  // Create a member to search for
  const name = uniqueName()
  await page.click('[data-tour-id="add-member-btn"]')
  await page.fill('#member-name', name)
  await page.fill('#member-phone', '555-0200')
  await page.click('button[type="submit"]')
  await page.waitForResponse(resp =>
    resp.url().includes('/api/members') && resp.request().method() === 'POST' && resp.ok(),
  )
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // Search for non-existent name
  await page.fill('#members-search', 'ZZZZNONEXISTENT12345')
  await expect(page.getByText(/No members match/)).toBeVisible()

  // Clear and search for our member
  await page.fill('#members-search', name)
  await expect(page.locator('tbody tr').filter({ hasText: name })).toBeVisible()
})

test('edit a member', async ({ page }) => {
  await page.goto('/members')

  // Create a member to edit
  const originalName = uniqueName()
  await page.click('[data-tour-id="add-member-btn"]')
  await page.fill('#member-name', originalName)
  await page.fill('#member-phone', '555-0300')
  await page.click('button[type="submit"]')
  await page.waitForResponse(resp =>
    resp.url().includes('/api/members') && resp.request().method() === 'POST' && resp.ok(),
  )
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // Search and edit
  await page.fill('#members-search', originalName)
  await expect(page.locator('tbody tr').filter({ hasText: originalName })).toBeVisible()

  const row = page.locator('tbody tr').filter({ hasText: originalName })
  await row.getByRole('button', { name: 'Edit' }).click()

  const editedName = originalName.replace('Member', 'Edited')
  await page.fill('#member-name', editedName)
  await page.click('button[type="submit"]')

  await page.waitForResponse(resp =>
    resp.url().includes('/api/members/') && resp.request().method() === 'PUT' && resp.ok(),
  )

  await expect(page.getByRole('dialog')).toHaveCount(0)

  // Search for the edited name
  await page.fill('#members-search', editedName)
  await expect(page.locator('tbody tr').filter({ hasText: editedName })).toBeVisible()
})

test('delete a member', async ({ page }) => {
  await page.goto('/members')

  // Create a member to delete
  const name = uniqueName()
  await page.click('[data-tour-id="add-member-btn"]')
  await page.fill('#member-name', name)
  await page.fill('#member-phone', '555-0400')
  await page.click('button[type="submit"]')
  await page.waitForResponse(resp =>
    resp.url().includes('/api/members') && resp.request().method() === 'POST' && resp.ok(),
  )
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // Search and delete
  await page.fill('#members-search', name)
  await expect(page.locator('tbody tr').filter({ hasText: name })).toBeVisible()

  const row = page.locator('tbody tr').filter({ hasText: name })
  await row.getByRole('button', { name: 'Delete' }).click()

  // Confirm in dialog
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()

  // Wait for the undo toast to auto-expire and trigger the DELETE API call
  await page.waitForResponse(resp =>
    resp.url().includes('/api/members/') && resp.request().method() === 'DELETE' && resp.ok(),
  )

  // Reload to verify deletion from the server
  await page.reload()

  // Search again — should show no results
  await page.fill('#members-search', name)
  await expect(page.getByText(/No members match/)).toBeVisible()
})
