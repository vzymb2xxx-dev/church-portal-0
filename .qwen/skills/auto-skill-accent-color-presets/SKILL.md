---
name: accent-color-presets
description: Add user-selectable accent color presets to a Tailwind v4 + OKLCH app — dynamic hue swapping via --hue-primary CSS variable with WCAG contrast handling per hue family.
source: auto-skill
extracted_at: '2026-06-22T18:21:19.906Z'
---

# Dynamic Accent Color Presets via OKLCH Hue Variable

Swaps the entire primary + neutral palette by changing one CSS custom property (`--hue-primary`). All tinted neutrals, primary-family tokens, status badges, input borders, and shadows shift automatically. Growth badges and semantic colors (error/warning/success/accent) stay at their own hue — they represent domain meaning, not brand identity.

## Architecture

### 1. Keep `@theme` with hardcoded defaults

Tailwind v4 generates utility classes (`bg-primary`, `text-ink`, etc.) from `@theme` values. Keep these hardcoded with the default accent (e.g., coral hue 40). Never put `var()` inside `@theme` — Tailwind can't resolve it for utility generation.

```css
@theme {
  --color-primary: oklch(0.500 0.151 40);
  --color-surface: oklch(0.960 0.010 40);
  --color-ink: oklch(0.220 0.030 40);
  /* ... all tokens with default hue ... */
}
```

### 2. Override hue-dependent tokens in unlayered CSS using `var(--hue-primary)`

Unlayered CSS wins over `@layer theme` by cascade priority. These overrides replace the `@theme` defaults at runtime:

```css
:root { --hue-primary: 40; } /* default */

:root {
  --color-surface: oklch(0.960 0.010 var(--hue-primary));
  --color-ink: oklch(0.220 0.030 var(--hue-primary));
  --color-primary: oklch(0.500 0.151 var(--hue-primary));
  --color-primary-hover: oklch(0.450 0.140 var(--hue-primary));
  --color-primary-light: oklch(0.950 0.030 var(--hue-primary));
  --color-primary-text: oklch(0.380 0.130 var(--hue-primary));
  --color-input-border: oklch(0.880 0.015 var(--hue-primary));
  --color-input-focus-ring: oklch(0.580 0.151 var(--hue-primary));
  --color-status-1-bg: oklch(0.960 0.025 var(--hue-primary));
  --color-status-1-text: oklch(0.450 0.080 var(--hue-primary));
  /* ... all tokens whose hue should shift with accent ... */
  --shadow-card: 0 1px 3px oklch(0.220 0.030 var(--hue-primary) / 0.08);
}
```

**Critical**: `var()` inside `oklch()` works in all browsers that support oklch() (Chrome 111+, Firefox 113+, Safari 15.4+) — same version requirement, no extra compat cost.

**Which tokens shift**: Any token tinted toward the brand hue — neutrals (surface, ink, muted, borders), primary-family (primary, hover, light, text, focus-ring), status badges (they use the brand tint). **Which tokens don't shift**: Growth badges (hue 165 = spiritual growth), semantic colors (error hue 25, warning hue 85, accent/success hue 165) — domain meaning, not brand.

### 3. Accent presets via `data-accent` attribute

Each preset just sets `--hue-primary`. Only presets needing contrast adjustments get extra overrides:

```css
[data-accent='brick'] { --hue-primary: 15; }
[data-accent='indigo'] { --hue-primary: 260; }
[data-accent='forest'] { --hue-primary: 145; }
/* Amber needs lower L for WCAG contrast — see section below */
[data-accent='amber'] {
  --hue-primary: 80;
  --color-primary: oklch(0.42 0.140 80);      /* L=0.42 instead of 0.50 */
  --color-primary-hover: oklch(0.37 0.130 80);
  --color-primary-light: oklch(0.92 0.025 80);
  --color-primary-text: oklch(0.30 0.120 80);
  --color-input-focus-ring: oklch(0.50 0.140 80);
}
```

Default accent (coral) needs no `data-accent` attribute — removing the attribute falls back to `:root { --hue-primary: 40 }`.

### 4. WCAG Contrast Gotcha: OKLCH L ≠ sRGB Luminance

**This is the critical non-obvious insight.** OKLCH lightness is perceptual, not luminance-based. At the same L value, different hues have different actual sRGB luminance:

| Hue | OKLCH L | Approx sRGB luminance | White contrast |
|-----|---------|----------------------|----------------|
| 40 (coral) | 0.50 | ~0.18 | ~4.5:1 (barely passes) |
| 260 (indigo) | 0.50 | ~0.12 | ~6+:1 (easily passes) |
| 80 (amber) | 0.50 | ~0.25 | ~3.5:1 (**FAILS**) |
| 145 (forest) | 0.50 | ~0.20 | ~4.8:1 (passes) |

Yellow/amber hues at L=0.50 have high actual luminance → white text contrast fails. Red/blue hues have low luminance → contrast passes easily.

**Fix**: For "bright" hue families (yellow, amber, warm orange), reduce primary L to ~0.42 and adjust derived tokens proportionally (hover L-0.05, text L-0.12). This maintains ≥4.5:1 with white text.

### 5. Dark mode + accent interaction

Dark mode overrides also use `var(--hue-primary)` so they cascade with accent changes automatically:

```css
[data-theme='dark'] {
  --color-bg: oklch(0.160 0.020 var(--hue-primary));
  --color-surface: oklch(0.220 0.025 var(--hue-primary));
  --color-primary: oklch(0.600 0.151 var(--hue-primary));
  /* ... all hue-dependent tokens ... */
}
```

For amber in dark mode, add a specificity-override block:

```css
[data-theme='dark'][data-accent='amber'] {
  --color-primary: oklch(0.52 0.140 80);    /* L=0.52 instead of 0.60 */
  --color-primary-hover: oklch(0.47 0.130 80);
  --color-primary-text: oklch(0.60 0.120 80);
  --color-input-focus-ring: oklch(0.47 0.140 80);
}
```

Same pattern for `@media (prefers-color-scheme: dark) { :root:not([data-theme='light'])[data-accent='amber'] }`.

### 6. React state management

```typescript
type Accent = 'coral' | 'brick' | 'indigo' | 'amber' | 'forest'

const ACCENT_KEY = 'church_portal_accent'

export function useAccent() {
  const [accent, setAccent] = useState<Accent>(() => {
    const stored = localStorage.getItem(ACCENT_KEY)
    if (['coral','brick','indigo','amber','forest'].includes(stored)) return stored as Accent
    return 'coral'
  })

  useEffect(() => {
    // Default accent = no data-accent attribute (falls back to :root --hue-primary)
    if (accent === 'coral') document.documentElement.removeAttribute('data-accent')
    else document.documentElement.setAttribute('data-accent', accent)
    localStorage.setItem(ACCENT_KEY, accent)
  }, [accent])

  return { accent, setAccent, accents: ACCENT_LIST }
}
```

Call `useAccent()` once in the shell/layout component to apply the persisted accent on mount.

### 7. Accent picker UI

5 swatches with oklch preview circles (inline `style={{ backgroundColor }}`), radio-group semantics. Selected swatch gets `ring-2 ring-offset-2 ring-offset-bg ring-primary` highlight.

```tsx
const ACCENT_LIST = [
  { id: 'coral',  label: 'Coral',  color: 'oklch(0.50 0.151 40)' },
  { id: 'brick',  label: 'Brick',  color: 'oklch(0.50 0.151 15)' },
  { id: 'indigo', label: 'Indigo', color: 'oklch(0.50 0.151 260)' },
  { id: 'amber',  label: 'Amber',  color: 'oklch(0.42 0.140 80)' },  // lower L!
  { id: 'forest', label: 'Forest', color: 'oklch(0.50 0.151 145)' },
]
```

The accent picker shows the ACTUAL primary button color (not a generic formula). Amber's swatch uses L=0.42 matching its real contrast-corrected value.

### 8. Theme mode selector (complements accent picker)

3 cards: Light / Dark / System with mini UI previews. Use `setTheme` (direct setter) instead of `cycleTheme` for explicit selection. Add `setTheme` to the `useTheme` return if it only has `cycleTheme`.

## Checklist

- [ ] `@theme` block has hardcoded default hue values (generates utilities)
- [ ] Unlayered `:root` overrides use `var(--hue-primary)` for hue-dependent tokens
- [ ] Non-brand tokens (growth, error, warning, accent/success) use fixed hues
- [ ] Accent presets set `--hue-primary` via `data-accent` attribute
- [ ] "Bright" hue presets (amber/yellow) have lower L overrides for WCAG contrast
- [ ] Dark mode overrides use `var(--hue-primary)` (cascade with accent)
- [ ] Amber-style presets have `[data-theme='dark'][data-accent='...']` overrides
- [ ] System-preference dark block mirrors the same var(--hue-primary) pattern
- [ ] `useAccent` hook persists to localStorage, sets `data-accent` on `<html>`
- [ ] Default accent removes `data-accent` attribute (no override needed)
- [ ] Accent picker shows actual primary color per preset (amber uses lower L)
- [ ] Build passes — `var()` inside `oklch()` is same compat requirement as `oklch()` itself
