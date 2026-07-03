# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: groups.spec.ts >> create a group
- Location: e2e\groups.spec.ts:5:1

# Error details

```
Test timeout of 180000ms exceeded.
```

```
Error: page.waitForResponse: Test timeout of 180000ms exceeded.
```

# Page snapshot

```yaml
- generic [ref=e3]:
  - complementary [ref=e4]:
    - generic [ref=e5]:
      - link "Celebration Church" [ref=e6] [cursor=pointer]:
        - /url: /dashboard
      - paragraph [ref=e7]: Admin · super admin
    - navigation "Main navigation" [ref=e8]:
      - link "Dashboard" [ref=e9] [cursor=pointer]:
        - /url: /dashboard
        - img [ref=e10]
        - generic [ref=e15]: Dashboard
      - link "Members" [ref=e16] [cursor=pointer]:
        - /url: /members
        - img [ref=e17]
        - generic [ref=e22]: Members
      - link "Tree" [ref=e23] [cursor=pointer]:
        - /url: /hierarchy
        - img [ref=e24]
        - generic [ref=e28]: Tree
      - link "Households" [ref=e29] [cursor=pointer]:
        - /url: /households
        - img [ref=e30]
        - generic [ref=e33]: Households
      - link "Groups" [ref=e34] [cursor=pointer]:
        - /url: /groups
        - img [ref=e35]
        - generic [ref=e40]: Groups
      - link "Prayer" [ref=e41] [cursor=pointer]:
        - /url: /prayer-requests
        - img [ref=e42]
        - generic [ref=e44]: Prayer
      - link "Ministries" [ref=e45] [cursor=pointer]:
        - /url: /ministries
        - img [ref=e46]
        - generic [ref=e48]: Ministries
      - link "Discipleship" [ref=e49] [cursor=pointer]:
        - /url: /discipleship
        - img [ref=e50]
        - generic [ref=e53]: Discipleship
      - link "Giving" [ref=e54] [cursor=pointer]:
        - /url: /giving
        - img [ref=e55]
        - generic [ref=e61]: Giving
      - link "Finance" [ref=e62] [cursor=pointer]:
        - /url: /finance
        - img [ref=e63]
        - generic [ref=e66]: Finance
      - link "Reports" [ref=e67] [cursor=pointer]:
        - /url: /finance-reports
        - img [ref=e68]
        - generic [ref=e70]: Reports
      - link "Events" [ref=e71] [cursor=pointer]:
        - /url: /events
        - img [ref=e72]
        - generic [ref=e74]: Events
      - link "Schedule" [ref=e75] [cursor=pointer]:
        - /url: /schedule
        - img [ref=e76]
        - generic [ref=e80]: Schedule
      - link "Analytics" [ref=e81] [cursor=pointer]:
        - /url: /analytics
        - img [ref=e82]
        - generic [ref=e84]: Analytics
      - link "My Profile" [ref=e85] [cursor=pointer]:
        - /url: /me
        - img [ref=e86]
        - generic [ref=e90]: My Profile
    - generic [ref=e91]:
      - generic [ref=e92]:
        - button "Switch to light" [ref=e93]:
          - img [ref=e94]
        - button "Notifications" [ref=e97]:
          - img [ref=e98]
          - generic [ref=e101]: "3"
        - button "Help & Guides" [ref=e103]:
          - img [ref=e104]
        - link "Settings" [ref=e107] [cursor=pointer]:
          - /url: /settings
          - img [ref=e108]
      - button "Log out" [ref=e111]:
        - img [ref=e112]
        - text: Log out
  - main [ref=e115]:
    - generic [ref=e117]:
      - generic [ref=e118]:
        - heading "Small Groups" [level=1] [ref=e119]
        - generic [ref=e120]:
          - button "Export JSON" [ref=e121]:
            - img [ref=e122]
            - text: Export JSON
          - generic [ref=e125] [cursor=pointer]:
            - img [ref=e126]
            - text: Import JSON
          - button "Add Group" [ref=e129]:
            - img [ref=e130]
            - text: Add Group
      - generic [ref=e132]:
        - generic [ref=e133]: Search groups
        - img [ref=e134]
        - searchbox "Search groups" [ref=e137]
      - table [ref=e139]:
        - rowgroup [ref=e140]:
          - row "Group Name Coordinator Description Members Actions" [ref=e141]:
            - columnheader "Group Name" [ref=e142]:
              - button "Group Name" [ref=e143]:
                - text: Group Name
                - img [ref=e144]
            - columnheader "Coordinator" [ref=e147]:
              - button "Coordinator" [ref=e148]:
                - text: Coordinator
                - img [ref=e149]
            - columnheader "Description" [ref=e152]
            - columnheader "Members" [ref=e153]:
              - button "Members" [ref=e154]:
                - text: Members
                - img [ref=e155]
            - columnheader "Actions" [ref=e158]
        - rowgroup [ref=e159]:
          - row "E2E Group 1782891311616 — Created by E2E test 0 Edit Delete" [ref=e160] [cursor=pointer]:
            - cell "E2E Group 1782891311616" [ref=e161]:
              - generic [ref=e162]: E2E Group 1782891311616
            - cell "—" [ref=e163]
            - cell "Created by E2E test" [ref=e164]:
              - generic [ref=e165]: Created by E2E test
            - cell "0" [ref=e166]:
              - generic [ref=e167]: "0"
            - cell "Edit Delete" [ref=e168]:
              - button "Edit" [ref=e169]:
                - img [ref=e170]
                - text: Edit
              - button "Delete" [ref=e173]:
                - img [ref=e174]
                - text: Delete
          - row "Faith Builders Rosa San Juan Young adults growing in faith together 9 Edit Delete" [ref=e177] [cursor=pointer]:
            - cell "Faith Builders" [ref=e178]:
              - generic [ref=e179]: Faith Builders
            - cell "Rosa San Juan" [ref=e180]
            - cell "Young adults growing in faith together" [ref=e181]:
              - generic [ref=e182]: Young adults growing in faith together
            - cell "9" [ref=e183]:
              - generic [ref=e184]: "9"
            - cell "Edit Delete" [ref=e185]:
              - button "Edit" [ref=e186]:
                - img [ref=e187]
                - text: Edit
              - button "Delete" [ref=e190]:
                - img [ref=e191]
                - text: Delete
          - row "Celebration Church Rosario De Guzman Tuesday evening Bible study and prayer group 9 Edit Delete" [ref=e194] [cursor=pointer]:
            - cell "Celebration Church" [ref=e195]:
              - generic [ref=e196]: Celebration Church
            - cell "Rosario De Guzman" [ref=e197]
            - cell "Tuesday evening Bible study and prayer group" [ref=e198]:
              - generic [ref=e199]: Tuesday evening Bible study and prayer group
            - cell "9" [ref=e200]:
              - generic [ref=e201]: "9"
            - cell "Edit Delete" [ref=e202]:
              - button "Edit" [ref=e203]:
                - img [ref=e204]
                - text: Edit
              - button "Delete" [ref=e207]:
                - img [ref=e208]
                - text: Delete
          - row "Hope Circle Eduardo Aquino Women's fellowship and support group 6 Edit Delete" [ref=e211] [cursor=pointer]:
            - cell "Hope Circle" [ref=e212]:
              - generic [ref=e213]: Hope Circle
            - cell "Eduardo Aquino" [ref=e214]
            - cell "Women's fellowship and support group" [ref=e215]:
              - generic [ref=e216]: Women's fellowship and support group
            - cell "6" [ref=e217]:
              - generic [ref=e218]: "6"
            - cell "Edit Delete" [ref=e219]:
              - button "Edit" [ref=e220]:
                - img [ref=e221]
                - text: Edit
              - button "Delete" [ref=e224]:
                - img [ref=e225]
                - text: Delete
          - row "Joy Community Francisco Lopez Sunday morning fellowship and outreach 8 Edit Delete" [ref=e228] [cursor=pointer]:
            - cell "Joy Community" [ref=e229]:
              - generic [ref=e230]: Joy Community
            - cell "Francisco Lopez" [ref=e231]
            - cell "Sunday morning fellowship and outreach" [ref=e232]:
              - generic [ref=e233]: Sunday morning fellowship and outreach
            - cell "8" [ref=e234]:
              - generic [ref=e235]: "8"
            - cell "Edit Delete" [ref=e236]:
              - button "Edit" [ref=e237]:
                - img [ref=e238]
                - text: Edit
              - button "Delete" [ref=e241]:
                - img [ref=e242]
                - text: Delete
          - row "Light Seekers Ricardo De Guzman New believers orientation and mentoring 7 Edit Delete" [ref=e245] [cursor=pointer]:
            - cell "Light Seekers" [ref=e246]:
              - generic [ref=e247]: Light Seekers
            - cell "Ricardo De Guzman" [ref=e248]
            - cell "New believers orientation and mentoring" [ref=e249]:
              - generic [ref=e250]: New believers orientation and mentoring
            - cell "7" [ref=e251]:
              - generic [ref=e252]: "7"
            - cell "Edit Delete" [ref=e253]:
              - button "Edit" [ref=e254]:
                - img [ref=e255]
                - text: Edit
              - button "Delete" [ref=e258]:
                - img [ref=e259]
                - text: Delete
          - row "Mercy Group Jose Mercado Community service and compassion ministry 14 Edit Delete" [ref=e262] [cursor=pointer]:
            - cell "Mercy Group" [ref=e263]:
              - generic [ref=e264]: Mercy Group
            - cell "Jose Mercado" [ref=e265]
            - cell "Community service and compassion ministry" [ref=e266]:
              - generic [ref=e267]: Community service and compassion ministry
            - cell "14" [ref=e268]:
              - generic [ref=e269]: "14"
            - cell "Edit Delete" [ref=e270]:
              - button "Edit" [ref=e271]:
                - img [ref=e272]
                - text: Edit
              - button "Delete" [ref=e275]:
                - img [ref=e276]
                - text: Delete
          - row "Peace Keepers Fernando Castillo Marriage and family enrichment group 11 Edit Delete" [ref=e279] [cursor=pointer]:
            - cell "Peace Keepers" [ref=e280]:
              - generic [ref=e281]: Peace Keepers
            - cell "Fernando Castillo" [ref=e282]
            - cell "Marriage and family enrichment group" [ref=e283]:
              - generic [ref=e284]: Marriage and family enrichment group
            - cell "11" [ref=e285]:
              - generic [ref=e286]: "11"
            - cell "Edit Delete" [ref=e287]:
              - button "Edit" [ref=e288]:
                - img [ref=e289]
                - text: Edit
              - button "Delete" [ref=e292]:
                - img [ref=e293]
                - text: Delete
          - row "Truth Walkers Erlinda Aguilar Men's accountability and discipleship 9 Edit Delete" [ref=e296] [cursor=pointer]:
            - cell "Truth Walkers" [ref=e297]:
              - generic [ref=e298]: Truth Walkers
            - cell "Erlinda Aguilar" [ref=e299]
            - cell "Men's accountability and discipleship" [ref=e300]:
              - generic [ref=e301]: Men's accountability and discipleship
            - cell "9" [ref=e302]:
              - generic [ref=e303]: "9"
            - cell "Edit Delete" [ref=e304]:
              - button "Edit" [ref=e305]:
                - img [ref=e306]
                - text: Edit
              - button "Delete" [ref=e309]:
                - img [ref=e310]
                - text: Delete
```

# Test source

```ts
  1  | import { test, expect } from './auth'
  2  | 
  3  | const uniqueName = () => `E2E Group ${Date.now()}`
  4  | 
  5  | test('create a group', async ({ page }) => {
  6  |   await page.goto('/groups')
  7  | 
  8  |   await page.getByRole('button', { name: 'Add Group' }).click()
  9  | 
  10 |   const name = uniqueName()
  11 |   await page.fill('#group-name', name)
  12 |   await page.fill('#group-desc', 'Created by E2E test')
  13 |   await page.click('button[type="submit"]')
  14 | 
> 15 |   await page.waitForResponse(resp =>
     |              ^ Error: page.waitForResponse: Test timeout of 180000ms exceeded.
  16 |     resp.url().includes('/api/groups') && resp.request().method() === 'POST' && resp.ok(),
  17 |   )
  18 | 
  19 |   await expect(page.getByRole('dialog')).toHaveCount(0)
  20 |   await expect(page.locator('tbody tr').filter({ hasText: name })).toBeVisible()
  21 | })
  22 | 
  23 | test('edit a group', async ({ page }) => {
  24 |   await page.goto('/groups')
  25 | 
  26 |   // Create a group to edit
  27 |   const originalName = uniqueName()
  28 |   await page.getByRole('button', { name: 'Add Group' }).click()
  29 |   await page.fill('#group-name', originalName)
  30 |   await page.click('button[type="submit"]')
  31 |   await page.waitForResponse(resp =>
  32 |     resp.url().includes('/api/groups') && resp.request().method() === 'POST' && resp.ok(),
  33 |   )
  34 |   await expect(page.getByRole('dialog')).toHaveCount(0)
  35 | 
  36 |   // Edit the group
  37 |   const row = page.locator('tbody tr').filter({ hasText: originalName })
  38 |   await row.getByRole('button', { name: 'Edit' }).click()
  39 | 
  40 |   const editedName = originalName.replace('Group', 'Edited')
  41 |   await page.fill('#group-name', editedName)
  42 |   await page.click('button[type="submit"]')
  43 | 
  44 |   await page.waitForResponse(resp =>
  45 |     resp.url().includes('/api/groups/') && resp.request().method() === 'PUT' && resp.ok(),
  46 |   )
  47 | 
  48 |   await expect(page.getByRole('dialog')).toHaveCount(0)
  49 |   await expect(page.locator('tbody tr').filter({ hasText: editedName })).toBeVisible()
  50 | })
  51 | 
  52 | test('delete a group', async ({ page }) => {
  53 |   await page.goto('/groups')
  54 | 
  55 |   // Create a group to delete
  56 |   const name = uniqueName()
  57 |   await page.getByRole('button', { name: 'Add Group' }).click()
  58 |   await page.fill('#group-name', name)
  59 |   await page.click('button[type="submit"]')
  60 |   await page.waitForResponse(resp =>
  61 |     resp.url().includes('/api/groups') && resp.request().method() === 'POST' && resp.ok(),
  62 |   )
  63 |   await expect(page.getByRole('dialog')).toHaveCount(0)
  64 | 
  65 |   // Delete the group
  66 |   const row = page.locator('tbody tr').filter({ hasText: name })
  67 |   await row.getByRole('button', { name: 'Delete' }).click()
  68 | 
  69 |   // Confirm in dialog
  70 |   await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  71 | 
  72 |   // Wait for the undo toast to auto-expire and trigger the DELETE API call
  73 |   await page.waitForResponse(resp =>
  74 |     resp.url().includes('/api/groups/') && resp.request().method() === 'DELETE' && resp.ok(),
  75 |   )
  76 | 
  77 |   // Reload to verify deletion from the server
  78 |   await page.reload()
  79 |   await expect(page.locator('tbody tr').filter({ hasText: name })).toHaveCount(0)
  80 | })
  81 | 
```