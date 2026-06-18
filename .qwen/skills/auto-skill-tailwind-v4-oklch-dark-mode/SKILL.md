---
name: tailwind-v4-oklch-dark-mode
description: Implement light/dark/system theme toggle in Tailwind CSS v4 using OKLCH custom property overrides — no per-component dark: variants needed.
source: auto-skill
extracted_at: '2026-06-18T02:20:02.526Z'
---

# Tailwind v4 OKLCH Dark Mode via Custom Property Overrides

Tailwind v4 uses CSS-first configuration (`@theme` block). Instead of adding `dark:` variants to every component, you override the root `--color-*` custom properties in dark mode selectors. Since all components reference semantic tokens (bg-bg, text-ink, bg-primary-light, etc.), overriding those properties automatically switches the entire UI.

## Architecture

### 1. Light tokens in `@theme` block (index.css)

Define all semantic tokens as `--color-*` custom properties inside `@theme`:

```css
@theme {
  --color-bg: oklch(1.000 0.000 0);
  --color-surface: oklch(0.960 0.010 40);
  --color-ink: oklch(0.220 0.030 40);
  --color-muted: oklch(0.550 0.020 40);
  --color-primary: oklch(0.500 0.151 40);
  --color-primary-hover: oklch(0.450 0.140 40);
  --color-primary-light: oklch(0.950 0.030 40);
  --color-primary-text: oklch(0.450 0.130 40);
  /* ... all tokens ... */
  --color-input-border: oklch(0.880 0.015 40);
  --color-input-focus-ring: oklch(0.580 0.151 40);
  --shadow-card: 0 1px 3px oklch(0.220 0.030 40 / 0.08);
}
```

Tailwind v4 generates utility classes from these: `bg-bg`, `text-ink`, `border-surface-border`, etc.

### 2. Dark overrides — two selectors

```css
/* Explicit dark choice */
[data-theme='dark'] {
  --color-bg: oklch(0.160 0.020 40);
  --color-surface: oklch(0.220 0.025 40);
  --color-ink: oklch(0.950 0.010 40);
  --color-muted: oklch(0.700 0.020 40);
  --color-primary-hover: oklch(0.550 0.151 40);
  --color-primary-light: oklch(0.220 0.040 40);
  --color-primary-text: oklch(0.650 0.151 40);
  /* Only override tokens that CHANGE in dark mode — primary/accent/error base hues stay the same */
  --color-input-border: oklch(0.350 0.020 40);
  --color-input-focus-ring: oklch(0.550 0.151 40);
  --shadow-card: 0 1px 3px oklch(0.950 0.010 40 / 0.08);
}

/* System preference — apply when system is dark AND user hasn't explicitly chosen light */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) {
    /* Same dark overrides duplicated here */
  }
}
```

Key design: `:root:not([data-theme='light'])` means system-dark kicks in unless user explicitly chose light. When no `data-theme` attribute is set, the media query activates.

### 3. Badge tokens need full inversion

Badge tokens invert differently (light bg → dark bg, dark text → light text):

```css
/* Light: bg L=0.85-0.96, text L=0.35-0.48 */
/* Dark: bg L=0.22-0.35, text L=0.60-0.80 */
[data-theme='dark'] {
  --color-status-1-bg: oklch(0.280 0.030 40);
  --color-status-1-text: oklch(0.800 0.050 40);
}
```

### 4. Theme toggle logic (React)

```typescript
function applyTheme(theme: Theme) {
  if (theme === 'light') document.documentElement.setAttribute('data-theme', 'light')
  else if (theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark')
  else document.documentElement.removeAttribute('data-theme')  // system = no attribute
}
```

- `data-theme="light"` → forces light (blocks `@media (prefers-color-scheme: dark)` via `:not([data-theme='light'])`)
- `data-theme="dark"` → forces dark
- No attribute → CSS media query handles system preference

Store in localStorage. Listen to `matchMedia('prefers-color-scheme: dark')` when in system mode to react to OS changes.

### 5. Flash prevention (index.html)

Add an inline `<script>` BEFORE the React bundle to read localStorage and set `data-theme` before first paint:

```html
<script>
  var t = localStorage.getItem('church_portal_theme');
  if (t === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
  else if (t === 'light') document.documentElement.setAttribute('data-theme', 'light');
</script>
```

### 6. OKLCH dark palette strategy

- **bg/surface**: invert luminance (L→0.16-0.28), keep warm hue (40)
- **ink/muted**: invert luminance (L→0.95/0.70), keep warm hue
- **primary/accent/error base**: KEEP the same saturated hue — works on both light and dark bg
- **-hover/-active**: slightly lighten for dark bg (L increases), opposite of light mode
- **-light/-text**: flip from light-surface-tint to dark-surface-tint (L→0.22 range)
- **-light/-text for status/error/warning**: invert surface tint depth
- **input-border**: darker border (L→0.35)
- **input-focus-ring**: slightly lighter for visibility on dark bg
- **shadow**: invert — subtle light shadow on dark bg instead of dark shadow on light bg

### 7. Reduced-motion support (per DESIGN.md)

DESIGN.md` mandates: "Reduced motion: `prefers-reduced-motion: reduce` → instant transitions". Add AFTER the dark mode blocks:

```css
@media (prefers-reduced-motion: reduce) {
  *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

This kills `animate-pulse` skeleton loading and all CSS `transition` duration overrides. The `0.01ms` value (not `0ms`) avoids breaking CSS animations that rely on `animationend` events — the animation still "completes" instantly.

## Why This Over `dark:` Variants

- **Zero per-component work**: every component that uses `bg-bg` automatically adapts
- **OKLCH is perceptually uniform**: dark palette is mathematically inverted, not eyeballed
- **Single source of truth**: one CSS block defines the entire dark palette
- **System preference supported**: the `@media` + `:not()` pattern handles "auto" mode without JS involvement
- **No Tailwind config file needed**: Tailwind v4's `@theme` is CSS-first, no `tailwind.config.js`
