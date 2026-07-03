---
name: pwa-icon-regeneration-playwright
description: Regenerate PWA PNG icons from an SVG source with a custom background color using Playwright (already a dev dependency) as an SVG→PNG renderer — no ImageMagick or sharp needed.
source: auto-skill
extracted_at: '2026-07-02T12:46:13.384Z'
---

# Regenerate PWA PNG Icons via Playwright

## When to use

You need to regenerate PWA PNG icons (`pwa-192.png`, `pwa-512.png`, `apple-touch-icon.png`) from an SVG source — typically to change the background color (e.g., blue fill → white). No image manipulation library is installed, but Playwright is already a dev dependency (for E2E tests).

## Why this approach

- **No new dependency.** ImageMagick (`convert`/`magick`) and `sharp` are rarely pre-installed on dev machines. Installing them just to convert one SVG to three PNGs is overkill.
- **Playwright is already there.** If the project has Playwright for E2E tests, `chromium.launch()` + `page.screenshot()` gives pixel-perfect SVG→PNG rendering for free.
- **Exact size control.** `page.setViewportSize()` + `page.screenshot({ width, height })` produces exact pixel dimensions with no scaling artifacts.
- **Background control.** Set `background: #ffffff` (or any color) on the `<body>` in the HTML wrapper — the screenshot captures it. Use `omitBackground: false` to bake it into the PNG alpha.

## Procedure

### 1. Locate the SVG source

The source SVG is typically `public/favicon.svg` or `public/logo.svg`. Check the manifest config (`vite.config.ts` → `VitePWA.manifest.icons`) to see which files are referenced.

### 2. Create the generation script

`frontend/scripts/gen-pwa-icons.cjs`:

```js
// Regenerate PWA PNG icons from favicon.svg with a white background.
// Uses Playwright (already a dev dependency) — no extra deps.
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const svg = fs.readFileSync(path.join(__dirname, '..', 'public', 'favicon.svg'), 'utf8')

const sizes = [
  { name: 'pwa-192.png', size: 192 },
  { name: 'pwa-512.png', size: 512 },
  { name: 'apple-touch-icon.png', size: 180 },
]

;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage()

  for (const { name, size } of sizes) {
    await page.setViewportSize({ width: size, height: size })
    await page.setContent(`<!DOCTYPE html>
<html><head><style>
  * { margin: 0; padding: 0; }
  html, body { width: ${size}px; height: ${size}px; background: #ffffff; }
  svg { width: ${size}px; height: ${size}px; display: block; }
</style></head>
<body>${svg}</body></html>`)
    const out = path.join(__dirname, '..', 'public', name)
    await page.screenshot({ path: out, width: size, height: size, omitBackground: false })
    console.log(`Wrote ${out} (${fs.statSync(out).size} bytes)`)
  }

  await browser.close()
})()
```

### 3. Run it

```sh
cd frontend
node scripts/gen-pwa-icons.cjs
```

### 4. Verify

The script logs file sizes. Confirm the PNGs are non-trivially sized (a blank PNG would be ~1KB; a real icon is 5–20KB depending on complexity).

## Key details

- **Background color**: Change `background: #ffffff` in the CSS to any hex color. For transparent backgrounds, set `background: transparent` and `omitBackground: true`.
- **`.cjs` extension**: The project is `"type": "module"` — use `.cjs` for `require()` syntax so it runs without ESM import ceremony.
- **Maskable vs any**: The manifest may declare icons with `purpose: "maskable"` and `purpose: "any"`. Maskable icons need safe-zone padding (the icon content should be within the inner 80% of the canvas). The screenshot approach renders the SVG at full canvas size — for maskable, add padding around the SVG or scale it down in the CSS.
- **Existing scripts**: If the project already has a `gen-apple-icon.cjs` using raw zlib PNG encoding, the Playwright approach is simpler and handles all sizes in one pass. The old script can be replaced or kept for reference.

## Gotchas

- **Windows `convert.exe`**: On Windows, `where convert` finds `C:\Windows\System32\convert.exe` — that's the NTFS file system converter, NOT ImageMagick. Don't be fooled into thinking ImageMagick is installed.
- **Playwright browser download**: If Playwright's Chromium isn't installed yet, run `npx playwright install chromium` first (one-time).
- **SVG `viewBox`**: The SVG must have a `viewBox` attribute for it to scale correctly. The favicon.svg typically has `viewBox="0 0 486.85 486.85"`.
