# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard.spec.ts >> dashboard loads with heading
- Location: e2e\dashboard.spec.ts:3:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('heading', { name: 'Dashboard' })
Expected: visible
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 90000ms
  - waiting for getByRole('heading', { name: 'Dashboard' })

```

```yaml
- complementary:
  - link "Grace Fellowship":
    - /url: /dashboard
  - paragraph: Admin · super admin
  - navigation "Main navigation":
    - link "Dashboard":
      - /url: /dashboard
    - link "Members":
      - /url: /members
    - link "Tree":
      - /url: /hierarchy
    - link "Households":
      - /url: /households
    - link "Groups":
      - /url: /groups
    - link "Prayer":
      - /url: /prayer-requests
    - link "Ministries":
      - /url: /ministries
    - link "Discipleship":
      - /url: /discipleship
    - link "Giving":
      - /url: /giving
    - link "Finance":
      - /url: /finance
    - link "Reports":
      - /url: /finance-reports
    - link "Events":
      - /url: /events
    - link "Schedule":
      - /url: /schedule
    - link "Analytics":
      - /url: /analytics
    - link "My Profile":
      - /url: /me
  - button "Switch to light"
  - button "Notifications"
  - button "Help & Guides"
  - link "Settings":
    - /url: /settings
  - button "Log out"
- main
```

# Test source

```ts
  1  | import { test, expect } from './auth'
  2  | 
  3  | test('dashboard loads with heading', async ({ page }) => {
  4  |   await page.goto('/dashboard')
  5  | 
> 6  |   await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
     |                                                                  ^ Error: expect(locator).toBeVisible() failed
  7  | })
  8  | 
  9  | test('sidebar navigation to Members', async ({ page }) => {
  10 |   await page.goto('/dashboard')
  11 | 
  12 |   await page.getByRole('link', { name: 'Members' }).first().click()
  13 |   await expect(page).toHaveURL(/\/members/)
  14 |   await expect(page.getByRole('heading', { name: 'Members' })).toBeVisible()
  15 | })
  16 | 
  17 | test('sidebar navigation to Groups', async ({ page }) => {
  18 |   await page.goto('/dashboard')
  19 | 
  20 |   await page.getByRole('link', { name: 'Groups' }).first().click()
  21 |   await expect(page).toHaveURL(/\/groups/)
  22 |   await expect(page.getByRole('heading', { name: 'Small Groups' })).toBeVisible()
  23 | })
  24 | 
```