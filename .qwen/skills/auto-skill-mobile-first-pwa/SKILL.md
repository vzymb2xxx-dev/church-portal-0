---
name: mobile-first-pwa
description: Make a Laravel+React Tailwind app mobile-first with a PWA manifest — bottom tab bar on mobile, desktop header unchanged, manifest-only PWA (no service worker until proven needed). Includes PWA audit checklist and iOS PNG icon generation with zero dependencies.
source: auto-skill
extracted_at: '2026-06-19T03:09:14.286Z'
---

# Mobile-First + PWA for Laravel + React + Tailwind

## Philosophy (ponytail ultra)

- **Manifest-only PWA** — "Add to Home Screen" is the real value. Offline caching is speculative for a portal used on wifi. Skip service worker until a profiler says it's needed. When it is: `vite-plugin-pwa` in one config line, never hand-rolled.
- **Responsive bottom tabs over hamburger** — Bottom tab bar on mobile, inline header nav on desktop. Pure CSS responsive (`hidden md:block` / `md:hidden`). Zero JS state, zero animation, zero drawer logic. Hamburger menus need open/close state, focus trap, and keyboard handling — all complexity for the same 3–5 nav items.
- **Safe-area-inset** — iOS home indicator needs `viewport-fit=cover` on the viewport meta + `env(safe-area-inset-bottom)` padding on the bottom bar. Without it, tabs sit under the swipe bar.

## Procedure

### 1. Create `public/manifest.json`

Minimal manifest using the existing favicon as icon (SVG works for Chrome/Edge installs; Safari needs PNG but that's a later fix):

```json
{
  "name": "Church Portal",
  "short_name": "Church",
  "start_url": "/dashboard",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "<primary-color-hex>",
  "icons": [
    { "src": "/favicon.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any" }
  ]
}
```

### 2. Update `index.html`

Add manifest link, theme-color meta, and viewport-fit=cover:

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<link rel="manifest" href="/manifest.json" />
<meta name="theme-color" content="<primary-color-hex>" />
```

### 3. Split Shell into responsive layouts

In the Shell/layout component, render three responsive zones:

- **Desktop header** (`hidden md:block`) — keep the existing inline nav, theme toggle, username, logout button unchanged.
- **Mobile top bar** (`md:hidden`) — logo left, theme icon + logout icon right (compact, no text labels).
- **Mobile bottom tab bar** (`md:hidden fixed inset-x-0 bottom-0`) — icon + label per tab, `flex flex-col items-center`.

Key layout adjustments:
- Outer container: `pb-16 md:pb-0` — reserves space for the bottom bar on mobile only.
- Bottom bar: `z-40 border-t bg-bg flex justify-around py-1` + `safe-area-pb` class for iOS.
- Nav icons bumped to `size={20}` on mobile for 44px touch targets (icon + padding).

### 4. Add safe-area CSS utility

```css
/* ponytail: safe-area-inset-bottom for iOS home indicator */
.safe-area-pb {
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
```

### 5. Mobile theme toggle

The desktop `ThemeToggle` component (with dropdown/label) doesn't fit a mobile top bar. Extract just the icon button:

```tsx
const themeIcon = theme === 'dark' ? <Moon .../> : theme === 'light' ? <Sun .../> : <Monitor .../>
<button onClick={cycleTheme} aria-label="Toggle theme" className="rounded-lg p-2 ...">
  {themeIcon}
</button>
```

### 6. When to add offline (service worker)

Only when: users actually need offline access (e.g., field visits without wifi). Implementation: `npm i -D vite-plugin-pwa`, add to `vite.config.ts` plugins with `registerType: 'autoUpdate'`. One config block, no hand-rolled SW.

## Checklist

- [ ] `public/manifest.json` created
- [ ] `index.html`: manifest link, theme-color, viewport-fit=cover
- [ ] Shell: desktop header `hidden md:block`, mobile top bar + bottom tabs `md:hidden`
- [ ] Container: `pb-16 md:pb-0`
- [ ] `.safe-area-pb` utility in CSS
- [ ] Mobile theme icon button (Moon/Sun/Monitor)
- [ ] Touch targets ≥ 44px (icon size 20 + padding)
- [ ] TypeScript builds clean
