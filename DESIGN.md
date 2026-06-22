# Design

## Color

### Strategy

Restrained — tinted neutrals + one saturated accent ≤10%. Product default. The warm coral primary anchors the brand against a pure white surface. Primary carries primary actions, active states, and the brand mark; everything else is neutral.

### Dynamic hue system

All neutral and primary-family tokens are expressed via `--hue-primary` (CSS custom property, default 40). Swapping `--hue-primary` remaps the entire tinted-neutral palette + primary color family in one move. Growth badges (hue 165) and semantic colors (error hue 25, warning hue 85, accent hue 165) are independent — they represent domain meaning, not brand identity.

### Accent presets

Users choose from 5 curated primary hues via the Settings page (`/settings`). Each preset changes `--hue-primary` on `<html>` via `data-accent` attribute; the CSS cascade propagates to all derived tokens automatically.

| Preset   | --hue-primary | Primary (light)         | Description                |
|----------|---------------|-------------------------|----------------------------|
| Coral    | 40            | oklch(0.50 0.151 40)    | Warm community (default)   |
| Brick    | 15            | oklch(0.50 0.151 15)    | Earthy, grounded           |
| Indigo   | 260           | oklch(0.50 0.151 260)   | Contemplative, spiritual   |
| Amber    | 80            | oklch(0.42 0.140 80)    | Golden warmth (lower L for contrast) |
| Forest   | 145           | oklch(0.50 0.151 145)   | Natural, growing           |

Amber uses L=0.42 on primary tokens (instead of 0.50) to maintain ≥4.5:1 contrast with white text. Dark mode adjusts accordingly (L=0.52 instead of 0.60).

### Palette (OKLCH)

| Role   | OKLCH                  | Hex     | Usage                                       |
|--------|------------------------|---------|---------------------------------------------|
| bg     | oklch(1.000 0.000 0)  | #ffffff | Page background, canvas                     |
| surface| oklch(0.96 0.010 40)  | #f7f4f2 | Cards, panels, grouped sections             |
| ink    | oklch(0.22 0.030 40)  | #352e29 | Body text, labels, headings                 |
| primary| oklch(0.50 0.151 40)  | #b85c38 | Primary buttons, active nav, brand mark, links |
| accent | oklch(0.52 0.120 165) | #2d8a6e | Growth-stage badges, success states, secondary highlights |
| muted  | oklch(0.500 0.022 40)  | #756b63 | Secondary text, placeholder, timestamps     |

### Semantic overrides

| State     | Color                 | Usage                              |
|-----------|-----------------------|------------------------------------|
| error     | oklch(0.55 0.22 25)  | Error borders, error text, alerts  |
| warning   | oklch(0.75 0.15 85)  | Warning borders, caution states    |
| success   | oklch(0.52 0.120 165)| Success states (same as accent)    |

### Status mapping

| Domain value | Label         | Token   | OKLCH                    |
|-------------|---------------|---------|--------------------------|
| visitor     | Visitor       | status-1| oklch(0.85 0.04 40)     |
| attendee    | Attendee      | status-2| oklch(0.72 0.06 40)     |
| member      | Member        | status-3| oklch(0.50 0.151 40)    |
| new         | New           | growth-1| oklch(0.80 0.03 165)    |
| connected   | Connected     | growth-2| oklch(0.68 0.06 165)    |
| growing     | Growing       | growth-3| oklch(0.55 0.10 165)    |
| serving     | Serving       | growth-4| oklch(0.42 0.13 165)    |
| leader_ready| Leader-ready  | growth-5| oklch(0.35 0.14 165)    |

### Text on saturated fills

White text (oklch(1.000 0.000 0)) on primary buttons, accent badges, and any saturated mid-luminance fill. Dark text only on pale fills (L > 0.85) or pure-neutral fills.

## Typography

### Family

System sans-serif stack: `ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`. No display font — product UI uses one family.

### Scale (rem, fixed)

| Role          | Size   | Weight | Tracking | Leading |
|---------------|--------|--------|----------|---------|
| page-heading  | 1.25rem| 600    | 0        | 1.4     |
| section-heading| 0.875rem| 600   | 0        | 1.4     |
| body          | 0.875rem| 400    | 0        | 1.5     |
| label         | 0.875rem| 500    | 0        | 1.4     |
| badge         | 0.75rem | 500    | 0        | 1.3     |
| stat-number   | 1.875rem| 700    | -0.02em  | 1.2     |

## Layout

- Max content width: 72rem (max-w-6xl)
- Page padding: 1rem horizontal, 1.5rem vertical
- Card padding: 1.25rem
- Grid gap: 1rem (cards), 1.5rem (detail panels)
- Sidebar/nav: none (top nav only); Settings moved out of primary nav into user info pill (desktop header right)
- Responsive: structural breakpoints only (sm: 640px, lg: 1024px)

## Components

### Buttons
- Primary: bg-primary, text-white, rounded-lg, px-4 py-2, font-medium 0.875rem
- Secondary: border-surface-border, text-ink, rounded-lg, px-3 py-1.5
- States: hover (primary-darken), focus (ring-primary), active (primary-darken-2), disabled (opacity-60, no-events)

### Cards
- bg-surface, border oklch(0.88 0.012 40), rounded-xl, shadow-sm
- No nested cards

### Badges
- Pill shape (rounded-full), px-2 py-0.5, font-medium 0.75rem
- Status badges: domain-mapped colors (see Status mapping)
- Growth badges: domain-mapped teal gradient (see Status mapping)

### Form controls
- Input: bg-bg, border oklch(0.88 0.015 40), rounded-lg, px-3 py-2, focus ring-primary
- Label: text-label, mb-1
- Error: border-error, text-error

### Tables
- bg-bg surface, rounded-xl, header bg-surface
- Row hover: bg-surface-hover
- Cell padding: px-4 py-3

## Motion

- Duration: 150–250ms for state transitions
- Curves: ease-out-quart for reveals, ease-out for hover
- Reduced motion: `prefers-reduced-motion: reduce` → instant transitions
- No page-load sequences. No decorative motion. State change only.

## Shadows

- Cards/panels: shadow-sm (0 1px 3px rgba(ink 0.08))
- No heavier shadows unless elevation context demands it

## Borders

- Card/panel border: oklch(0.88 0.012 40) — warm-tinted slate
- Input border: oklch(0.88 0.015 40)
- Divider: oklch(0.92 0.008 40) — surface-divider

## Iconography

No icon library yet. When needed: Lucide icons, 20px stroke width 1.5, color from context token.

## Spacing scale

Based on 0.25rem (4px) unit: 1→4px, 2→8px, 3→12px, 4→16px, 5→20px, 6→24px, 8→32px
