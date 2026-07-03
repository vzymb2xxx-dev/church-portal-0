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
