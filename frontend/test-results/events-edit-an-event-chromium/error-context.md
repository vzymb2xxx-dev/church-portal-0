# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: events.spec.ts >> edit an event
- Location: e2e\events.spec.ts:28:1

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
        - heading "Events" [level=1] [ref=e119]
        - generic [ref=e120]:
          - button "Export JSON" [ref=e121]:
            - img [ref=e122]
            - text: Export JSON
          - generic [ref=e125] [cursor=pointer]:
            - img [ref=e126]
            - text: Import JSON
          - button "Add Event" [ref=e129]:
            - img [ref=e130]
            - text: Add Event
      - generic [ref=e131]:
        - img [ref=e132]
        - generic [ref=e134]: 14 events
        - generic [ref=e135]: Â· ₱149,858.16 total giving
      - generic [ref=e136]:
        - generic [ref=e137]:
          - generic [ref=e138]:
            - heading "Follow-up Watch" [level=2] [ref=e139]
            - paragraph [ref=e140]: Absent from the last 4 cell group events.
          - generic [ref=e141]: "25"
        - generic [ref=e142]:
          - generic [ref=e143]: Anne Villanueva
          - generic [ref=e144]: Aurelio Cabrera
          - generic [ref=e145]: Belinda San Juan
          - generic [ref=e146]: Carlos Catapang
          - generic [ref=e147]: Carlos Gonzales Â· Mercy Group
          - generic [ref=e148]: Corazon Mendoza
          - generic [ref=e149]: Cristina Aguilar
          - generic [ref=e150]: Danilo Flores
          - generic [ref=e151]: +17 more
      - generic [ref=e152]:
        - generic [ref=e153]:
          - generic [ref=e154]: Search events
          - img [ref=e155]
          - searchbox "Search events" [ref=e158]
        - generic [ref=e159]:
          - generic [ref=e160]: Filter by type
          - 'combobox "Filter by type â€” currently: all types" [ref=e161]':
            - option "All types" [selected]
            - option "Worship"
            - option "Cell Group"
            - option "Encounter"
            - option "Outreach"
            - option "Retreat"
            - option "Prayer"
            - option "Seminar"
            - option "Other"
      - table [ref=e163]:
        - rowgroup [ref=e164]:
          - row "Date Name Type Attendees Giving Actions" [ref=e165]:
            - columnheader "Date" [ref=e166]:
              - button "Date" [ref=e167]:
                - text: Date
                - img [ref=e168]
            - columnheader "Name" [ref=e171]:
              - button "Name" [ref=e172]:
                - text: Name
                - img [ref=e173]
            - columnheader "Type" [ref=e176]:
              - button "Type" [ref=e177]:
                - text: Type
                - img [ref=e178]
            - columnheader "Attendees" [ref=e181]:
              - button "Attendees" [ref=e182]:
                - text: Attendees
                - img [ref=e183]
            - columnheader "Giving" [ref=e186]:
              - button "Giving" [ref=e187]:
                - text: Giving
                - img [ref=e188]
            - columnheader "Actions" [ref=e191]
        - rowgroup [ref=e192]:
          - row "Jul 5, 2026 Sunday Worship Celebration Worship 72 ₱29,769.91 Edit Delete" [ref=e193] [cursor=pointer]:
            - cell "Jul 5, 2026" [ref=e194]
            - cell "Sunday Worship Celebration" [ref=e195]
            - cell "Worship" [ref=e196]:
              - generic [ref=e197]: Worship
            - cell "72" [ref=e198]
            - cell "₱29,769.91" [ref=e199]
            - cell "Edit Delete" [ref=e200]:
              - button "Edit" [ref=e201]:
                - img [ref=e202]
                - text: Edit
              - button "Delete" [ref=e205]:
                - img [ref=e206]
                - text: Delete
          - row "Jul 1, 2026 Midweek Cell Groups Jul 1 Cell Group 60 ₱0.00 Edit Delete" [ref=e209] [cursor=pointer]:
            - cell "Jul 1, 2026" [ref=e210]
            - cell "Midweek Cell Groups Jul 1" [ref=e211]
            - cell "Cell Group" [ref=e212]:
              - generic [ref=e213]: Cell Group
            - cell "60" [ref=e214]
            - cell "₱0.00" [ref=e215]
            - cell "Edit Delete" [ref=e216]:
              - button "Edit" [ref=e217]:
                - img [ref=e218]
                - text: Edit
              - button "Delete" [ref=e221]:
                - img [ref=e222]
                - text: Delete
          - row "Jul 1, 2026 E2E Event 1782891116489 Worship 0 ₱0.00 Edit Delete" [ref=e225] [cursor=pointer]:
            - cell "Jul 1, 2026" [ref=e226]
            - cell "E2E Event 1782891116489" [ref=e227]
            - cell "Worship" [ref=e228]:
              - generic [ref=e229]: Worship
            - cell "0" [ref=e230]
            - cell "₱0.00" [ref=e231]
            - cell "Edit Delete" [ref=e232]:
              - button "Edit" [ref=e233]:
                - img [ref=e234]
                - text: Edit
              - button "Delete" [ref=e237]:
                - img [ref=e238]
                - text: Delete
          - row "Jul 1, 2026 E2E Edited 1782891118688 Worship 0 ₱0.00 Edit Delete" [ref=e241] [cursor=pointer]:
            - cell "Jul 1, 2026" [ref=e242]
            - cell "E2E Edited 1782891118688" [ref=e243]
            - cell "Worship" [ref=e244]:
              - generic [ref=e245]: Worship
            - cell "0" [ref=e246]
            - cell "₱0.00" [ref=e247]
            - cell "Edit Delete" [ref=e248]:
              - button "Edit" [ref=e249]:
                - img [ref=e250]
                - text: Edit
              - button "Delete" [ref=e253]:
                - img [ref=e254]
                - text: Delete
          - row "Jun 28, 2026 Sunday Worship Jun 28 Worship 72 ₱21,652.29 Edit Delete" [ref=e257] [cursor=pointer]:
            - cell "Jun 28, 2026" [ref=e258]
            - cell "Sunday Worship Jun 28" [ref=e259]
            - cell "Worship" [ref=e260]:
              - generic [ref=e261]: Worship
            - cell "72" [ref=e262]
            - cell "₱21,652.29" [ref=e263]
            - cell "Edit Delete" [ref=e264]:
              - button "Edit" [ref=e265]:
                - img [ref=e266]
                - text: Edit
              - button "Delete" [ref=e269]:
                - img [ref=e270]
                - text: Delete
          - row "Jun 24, 2026 Midweek Cell Groups Jun 24 Cell Group 60 ₱0.00 Edit Delete" [ref=e273] [cursor=pointer]:
            - cell "Jun 24, 2026" [ref=e274]
            - cell "Midweek Cell Groups Jun 24" [ref=e275]
            - cell "Cell Group" [ref=e276]:
              - generic [ref=e277]: Cell Group
            - cell "60" [ref=e278]
            - cell "₱0.00" [ref=e279]
            - cell "Edit Delete" [ref=e280]:
              - button "Edit" [ref=e281]:
                - img [ref=e282]
                - text: Edit
              - button "Delete" [ref=e285]:
                - img [ref=e286]
                - text: Delete
          - row "Jun 21, 2026 Sunday Worship Jun 21 Worship 58 ₱24,678.30 Edit Delete" [ref=e289] [cursor=pointer]:
            - cell "Jun 21, 2026" [ref=e290]
            - cell "Sunday Worship Jun 21" [ref=e291]
            - cell "Worship" [ref=e292]:
              - generic [ref=e293]: Worship
            - cell "58" [ref=e294]
            - cell "₱24,678.30" [ref=e295]
            - cell "Edit Delete" [ref=e296]:
              - button "Edit" [ref=e297]:
                - img [ref=e298]
                - text: Edit
              - button "Delete" [ref=e301]:
                - img [ref=e302]
                - text: Delete
          - row "Jun 20, 2026 Community Outreach Outreach 26 ₱0.00 Edit Delete" [ref=e305] [cursor=pointer]:
            - cell "Jun 20, 2026" [ref=e306]
            - cell "Community Outreach" [ref=e307]
            - cell "Outreach" [ref=e308]:
              - generic [ref=e309]: Outreach
            - cell "26" [ref=e310]
            - cell "₱0.00" [ref=e311]
            - cell "Edit Delete" [ref=e312]:
              - button "Edit" [ref=e313]:
                - img [ref=e314]
                - text: Edit
              - button "Delete" [ref=e317]:
                - img [ref=e318]
                - text: Delete
          - row "Jun 17, 2026 Midweek Cell Groups Jun 17 Cell Group 60 ₱0.00 Edit Delete" [ref=e321] [cursor=pointer]:
            - cell "Jun 17, 2026" [ref=e322]
            - cell "Midweek Cell Groups Jun 17" [ref=e323]
            - cell "Cell Group" [ref=e324]:
              - generic [ref=e325]: Cell Group
            - cell "60" [ref=e326]
            - cell "₱0.00" [ref=e327]
            - cell "Edit Delete" [ref=e328]:
              - button "Edit" [ref=e329]:
                - img [ref=e330]
                - text: Edit
              - button "Delete" [ref=e333]:
                - img [ref=e334]
                - text: Delete
          - row "Jun 14, 2026 Sunday Worship Jun 14 Worship 58 ₱23,029.46 Edit Delete" [ref=e337] [cursor=pointer]:
            - cell "Jun 14, 2026" [ref=e338]
            - cell "Sunday Worship Jun 14" [ref=e339]
            - cell "Worship" [ref=e340]:
              - generic [ref=e341]: Worship
            - cell "58" [ref=e342]
            - cell "₱23,029.46" [ref=e343]
            - cell "Edit Delete" [ref=e344]:
              - button "Edit" [ref=e345]:
                - img [ref=e346]
                - text: Edit
              - button "Delete" [ref=e349]:
                - img [ref=e350]
                - text: Delete
          - row "Jun 13, 2026 Encounter Weekend Encounter 28 ₱0.00 Edit Delete" [ref=e353] [cursor=pointer]:
            - cell "Jun 13, 2026" [ref=e354]
            - cell "Encounter Weekend" [ref=e355]
            - cell "Encounter" [ref=e356]:
              - generic [ref=e357]: Encounter
            - cell "28" [ref=e358]
            - cell "₱0.00" [ref=e359]
            - cell "Edit Delete" [ref=e360]:
              - button "Edit" [ref=e361]:
                - img [ref=e362]
                - text: Edit
              - button "Delete" [ref=e365]:
                - img [ref=e366]
                - text: Delete
          - row "Jun 10, 2026 Midweek Cell Groups Jun 10 Cell Group 60 ₱0.00 Edit Delete" [ref=e369] [cursor=pointer]:
            - cell "Jun 10, 2026" [ref=e370]
            - cell "Midweek Cell Groups Jun 10" [ref=e371]
            - cell "Cell Group" [ref=e372]:
              - generic [ref=e373]: Cell Group
            - cell "60" [ref=e374]
            - cell "₱0.00" [ref=e375]
            - cell "Edit Delete" [ref=e376]:
              - button "Edit" [ref=e377]:
                - img [ref=e378]
                - text: Edit
              - button "Delete" [ref=e381]:
                - img [ref=e382]
                - text: Delete
          - row "Jun 7, 2026 Sunday Worship Jun 7 Worship 58 ₱27,303.16 Edit Delete" [ref=e385] [cursor=pointer]:
            - cell "Jun 7, 2026" [ref=e386]
            - cell "Sunday Worship Jun 7" [ref=e387]
            - cell "Worship" [ref=e388]:
              - generic [ref=e389]: Worship
            - cell "58" [ref=e390]
            - cell "₱27,303.16" [ref=e391]
            - cell "Edit Delete" [ref=e392]:
              - button "Edit" [ref=e393]:
                - img [ref=e394]
                - text: Edit
              - button "Delete" [ref=e397]:
                - img [ref=e398]
                - text: Delete
          - row "May 31, 2026 Sunday Worship May 31 Worship 58 ₱23,425.04 Edit Delete" [ref=e401] [cursor=pointer]:
            - cell "May 31, 2026" [ref=e402]
            - cell "Sunday Worship May 31" [ref=e403]
            - cell "Worship" [ref=e404]:
              - generic [ref=e405]: Worship
            - cell "58" [ref=e406]
            - cell "₱23,425.04" [ref=e407]
            - cell "Edit Delete" [ref=e408]:
              - button "Edit" [ref=e409]:
                - img [ref=e410]
                - text: Edit
              - button "Delete" [ref=e413]:
                - img [ref=e414]
                - text: Delete
```

# Test source

```ts
  1  | import { test, expect } from './auth'
  2  | 
  3  | const uniqueName = () => `E2E Event ${Date.now()}`
  4  | const today = () => new Date().toISOString().slice(0, 10)
  5  | 
  6  | test('create an event', async ({ page }) => {
  7  |   await page.goto('/events')
  8  | 
  9  |   await page.getByRole('button', { name: 'Add Event' }).click()
  10 | 
  11 |   const name = uniqueName()
  12 |   await page.fill('#event-name', name)
  13 |   await page.fill('#event-date', today())
  14 |   await page.click('button[type="submit"]')
  15 | 
  16 |   await page.waitForResponse(resp =>
  17 |     resp.url().includes('/api/events') && resp.request().method() === 'POST' && resp.ok(),
  18 |   )
  19 | 
  20 |   // Events page auto-opens a detail modal after create — close it
  21 |   await page.getByRole('dialog').getByRole('button', { name: 'Close' }).first().click()
  22 |   await expect(page.getByRole('dialog')).toHaveCount(0)
  23 | 
  24 |   // Verify event appears in the list
  25 |   await expect(page.locator('tbody tr').filter({ hasText: name })).toBeVisible()
  26 | })
  27 | 
  28 | test('edit an event', async ({ page }) => {
  29 |   await page.goto('/events')
  30 | 
  31 |   // Create an event to edit
  32 |   const originalName = uniqueName()
  33 |   await page.getByRole('button', { name: 'Add Event' }).click()
  34 |   await page.fill('#event-name', originalName)
  35 |   await page.fill('#event-date', today())
  36 |   await page.click('button[type="submit"]')
  37 |   await page.waitForResponse(resp =>
  38 |     resp.url().includes('/api/events') && resp.request().method() === 'POST' && resp.ok(),
  39 |   )
  40 | 
  41 |   // Close auto-opened detail modal
  42 |   await page.getByRole('dialog').getByRole('button', { name: 'Close' }).first().click()
  43 |   await expect(page.getByRole('dialog')).toHaveCount(0)
  44 | 
  45 |   // Edit the event
  46 |   const row = page.locator('tbody tr').filter({ hasText: originalName })
  47 |   await row.getByRole('button', { name: 'Edit' }).click()
  48 | 
  49 |   const editedName = originalName.replace('Event', 'Edited')
  50 |   await page.fill('#event-name', editedName)
  51 |   await page.click('button[type="submit"]')
  52 | 
> 53 |   await page.waitForResponse(resp =>
     |              ^ Error: page.waitForResponse: Test timeout of 180000ms exceeded.
  54 |     resp.url().includes('/api/events/') && resp.request().method() === 'PUT' && resp.ok(),
  55 |   )
  56 | 
  57 |   await expect(page.getByRole('dialog')).toHaveCount(0)
  58 |   await expect(page.locator('tbody tr').filter({ hasText: editedName })).toBeVisible()
  59 | })
  60 | 
  61 | test('delete an event', async ({ page }) => {
  62 |   await page.goto('/events')
  63 | 
  64 |   // Create an event to delete
  65 |   const name = uniqueName()
  66 |   await page.getByRole('button', { name: 'Add Event' }).click()
  67 |   await page.fill('#event-name', name)
  68 |   await page.fill('#event-date', today())
  69 |   await page.click('button[type="submit"]')
  70 |   await page.waitForResponse(resp =>
  71 |     resp.url().includes('/api/events') && resp.request().method() === 'POST' && resp.ok(),
  72 |   )
  73 | 
  74 |   // Close auto-opened detail modal
  75 |   await page.getByRole('dialog').getByRole('button', { name: 'Close' }).first().click()
  76 |   await expect(page.getByRole('dialog')).toHaveCount(0)
  77 | 
  78 |   // Delete the event
  79 |   const row = page.locator('tbody tr').filter({ hasText: name })
  80 |   await row.getByRole('button', { name: 'Delete' }).click()
  81 | 
  82 |   // Confirm in dialog
  83 |   await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  84 | 
  85 |   // Wait for the undo toast to auto-expire and trigger the DELETE API call
  86 |   await page.waitForResponse(resp =>
  87 |     resp.url().includes('/api/events/') && resp.request().method() === 'DELETE' && resp.ok(),
  88 |   )
  89 | 
  90 |   // Reload to verify deletion from the server
  91 |   await page.reload()
  92 |   await expect(page.locator('tbody tr').filter({ hasText: name })).toHaveCount(0)
  93 | })
  94 | 
```