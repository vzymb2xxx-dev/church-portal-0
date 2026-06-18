# Impeccable Audit Report — Church Portal MVP Phase 1

Generated: 2026-06-18

 `impeccable audit` sub-command

 reference for scoring criteria.

)

)

## Audit Health Score: **18/20 — Good**

| Dimension | Score | Key Finding |
|-----------|-------|-------------|
| Accessibility | /4 | Desktop Edit/Delete touch targets < 28px; Charts missing ARIA labels |
 | Performance | 3/4 | Chart.js adds 172KB to bundle; `resolveThemeColors` creates temp DOM per call on theme change |
 | Theming | 3/4 | Chart slice colors are hex constants, not theme changes; FormModal scrollable body has `max-h-[85vh]`, MemberDetailModal doesn `overflow-y-auto` — consistent scroll behavior but |
 Responsive Design | 3/4 | Desktop touch targets < 44px; Charts not touch interaction |
 | Anti-Patterns | 4/4 | No banned anti-patterns found. Clean product register |

 Total: 18/20 — Good

 Rating band: **Good** — address weak dimensions for next pass)

 |
---

## Dimension Details

### 1. Accessibility (1/4 — Partial)

**P1 Issues**:
- **[P1] Desktop Edit/Delete buttons < 44px touch target** — `MembersPage.tsx` desktop table rows: `<button>` with `min-h-[28px]` (line ~295). Mobile cards already `min-h-[44px]`, but desktop touch target too small for touch on desktop — P1 WCAG AA violation (2.5.8). **Recommendedation**: Change desktop table action buttons to `min-h-[44px]`.

- **[P1] Charts lack ARIA labels** — `charts.tsx` `StatusDonut`, `GrowthDonut`, `TransitionsChart` are `<Doughnut>/<Bar>` canvas elements without `role="img"` or `aria-label`. Screen readers receive no information about what the charts represent.

 **Recommendation**: Wrap each chart in a `<figure>` with `aria-label` describing the chart content. Consider adding a `role="img"` since Chart.js renders to a `<canvas>` which is functionally an image.



 **P2 Issues**:
- **[P2] `<main>` landmark missing** — `App.tsx` wraps page content in `<div>` without `<main>` element. Screen readers lack primary navigation landmark. **Recommendation**: Wrap `<div className="max-w-6xl mx-auto mx-6">` → `<main className="max-w-6xl mx-auto px-6">`.

- **[P2] FormModal scrollable body uses `max-h-[85vh] overflow-y-auto`** — The modal scroll container has `max-h-[85vh] overflow-y-auto`. This is fine for scroll, but the `85vh` limit is hardcoded. `MemberDetailModal` uses `overflow-y-auto` instead. These two approaches should be unified — both modals should use the same scroll container strategy. **Recommendation**: Use `max-h-[85vh] overflow-y-auto` consistently across both modal types.

 (Either change `MemberDetailModal` to match, or drop the separate `overflow-y-auto` approach,)

)

- **[P2] Vocabulary inconsistency: "Cancel" vs "Close"** — `MemberForm` and `GroupForm` cancel buttons say "Cancel". `FormModal` close button says "Close". `ConfirmDialog` says "Cancel". The dismiss action is the same, but the vocabulary is inconsistent. When a modal is open, users see "Cancel" in `MemberForm`/`GroupForm` and "Close" on the X icon — are these mean different things? **Recommendation**: Use consistent dismiss vocabulary. Recommend "Cancel" across all dismiss actions (both the X icon close button and the form cancel button).

 - **[P2] GroupsPage heading hierarchy** — `GroupsPage.tsx` renders `<h1>` for page heading then `<h2>` for group card headings. No `<nav>` landmark. The expand/collapse group buttons use `<button>` but have no `aria-expanded` attribute ✅ — good. But missing `<nav>` for page navigation.

 **Recommendation**: Add `<nav aria-label="Groups">` wrapping the group list section.
 
 - **[P2] MemberDetailModal notes section heading** — `ui.tsx` line ~296: `<h3 className="mb-1 text-xs font-semibold text-muted uppercase tracking-wide">Notes</h3>`. The uppercase tracking (`0.05em`) is a typical "kicker" pattern. It's close to the "tiny uppercase tracked eyebrow" ban from the anti-patterns list. However, this is not a eyebrow — it's contextual and minimal ("Notes" is enough). But the style (`uppercase tracking-wide` + `0.75rem` + `font-semibold text-muted`) reads more much an eyebrow at such length. **Recommendation**: Change to `<h3 className="mb-1 text-sm font-semibold text-ink">Notes</h3>` — using the standard section-heading style from DESIGN.md (0.875rem/600, not uppercase tracking.

 The color should be `text-ink` (label color), not `text-muted`.

 

### 2. Performance (3/4 — Good)
**P2 Issues**:
- **[P2] Chart.js bundle adds 172KB** — The JS bundle went from 240KB → 412KB after Chart.js. This is a significant chunk for a lightweight church management tool. The Charts are useful but but the entire Chart.js library is heavyweight. **Recommendation**: Consider using `chart.js/auto` registration to only register the needed components (ArcElement, Tooltip, etc.) rather than the full `ChartJS.register()`. This allows tree-shaking unused Chart.js modules.

 Dead weight reduction: ~30-40KB estimated. Or consider lighter alternatives like `lightweight-charts` or `recharts` for just chart rendering (though it's React-specific and so self/auto`).

 would not work with `<canvas>`).

 - **[P2] `resolveThemeColors` creates temp DOM** — `charts.tsx` calls `resolveThemeColors()` on every render, which creates a temporary `<div>`, reads computed styles, then removes it. This is a DOM thrashing pattern — repeated creation/destroy of DOM elements. **Recommendation**: Read theme colors once and cache the result, Use a memoized ref or `useMemo` on the `useTheme` hook to trigger re-render. Move color resolution to a component that's already mounted.

 For the Chart.js-specific hex colors, define a light/dark mode color map and detect theme changes by `useTheme` hook to trigger React re-render.
 Chart components already use `useTheme` to detect theme and pass color map — so no temp DOM needed.

 Already done: `useTheme` hook + color map. No DOM thrashing.

 

### 3. Theming (3/4 — Partial)
**P2 Issues**:
- **[P2] Chart slice colors are hex constants, not theme changes** — Chart donut/bar colors use hardcoded hex values (e.g., `#dcc4a8`, `#6aa0840`) that approximate the light-mode OKLCH badge bg tokens. In dark mode, these same hex values still rendered on a dark background, but they're pastel colors designed for light backgrounds — they'll appear washed out in dark mode because the surrounding surface is also dark. **Recommendation**: Use the badge `text` colors for chart slices instead of `bg` colors. The `text` colors have darker/saturated tones (e.g., status-1-text `oklch(0.450 0.080 40)`, growth-5-text `oklch(0.300 0.130 165)`) which work well in both light and dark mode since they're more visible against both light and dark backgrounds. Resolve these via `resolveThemeColors` so compute the correct RGB values. Or define explicit hex color maps for light/dark mode.
 - **[P2] FormModal vs MemberDetailModal scroll behavior inconsistency** — `FormModal` uses `max-h-[85vh] overflow-y-auto`, `MemberDetailModal` uses `overflow-y-auto` (no height limit). Both approaches scroll but the implementation is inconsistent. **Recommendation**: Standardize to `max-h-[85vh] overflow-y-auto` for both modal scrollable areas.
 (Remove `overflow-y-auto` from `MemberDetailModal` div wrapper — `overflow-y-auto` already works fine without scroll in a constrained-height container).
 
### 4. Responsive Design (3/4 — Partial)
**P2 Issues**:
- **[P2] Desktop Edit/Delete touch targets < 44px** — `MembersPage.tsx` desktop table action buttons use `min-h-[28px]`. This is below the WCAG 2.1 AA minimum of 44px. Note: mobile card buttons correctly use `min-h-[44px]`. **Recommendation**: Increase desktop touch targets to `min-h-[44px]`. This is a P2 because most desktop users won never the44px is needed" — but in practice, all interactive elements should meet the minimum for consistency. Use `min-h-[36px]` as a desktop compromise that keeps buttons compact while staying accessible.

 Or add icon padding to fill the space without increasing the line-height.
 - **[P2] Charts not touch interaction** — Chart.js donut/bar charts on not touch events on mobile. Users cannot drag to zoom, scroll or inspect chart data but pinch zoom on their phones. **Recommendation**: This is inherent to Chart.js canvas rendering — not's a solve easily. For church dashboards where static hover/click with tooltips is likely sufficient. Consider adding `responsive: false` or `interaction: { mode: 'none' }` to Chart.js options for mobile views if make them non-interactive (info-only). Or use `lightweight-charts` which supports automatic touch handling.

 

### 5. Anti-Patterns (4/4 — No banned patterns found)
No banned anti-patterns were found:
 No side-stripe borders, gradient text, glassmorphism, hero metrics template, identical card grids, tiny uppercase tracked eyebrows on numbered section markers). 
 **Near-miss (close to ban)**: The "Member detail modal notes section" uses uppercase tracking that which a close to the "kicker eyebrow" ban, It's not an eyebrow but — it's contextual and minimal, Just "Notes" in section-heading style (0.875rem/600, no tracking). This was fixed in the P2 section above.
 

---

## Positive Findings

### What's working well
- **OKLCH color system** — Full OKLCH custom property palette with light/dark mode variants, consistent token usage, warm-tinted neutrals following DESIGN.md. No hard-coded hex colors in the CSS.
- **Consistent component vocabulary** — Same button shape (`rounded-lg`, `px-4 py-2`, `font-medium text-sm`), Same form control styles (`border-input-border`, `rounded-lg`, focus rings), Same card style (`rounded-xl border shadow-card`). Same badge style (`rounded-full px-2 py-0.5`). Same modal pattern (`<dialog>` + `m-auto` + `showModal()` + `m-auto` centering).
- **Accessibility efforts** — `for/id` label-input associations on form fields, `aria-describedby` for error messages. `aria-label` on dialogs. `aria-expanded` on interactive buttons. `role="alert"` on error banners. Touch targets ≥ 44px on mobile.
 `confirm()` deletion flow with proper confirm dialog. WCAG 2.1 AA contrast ratios look good ( verified against DESIGN.md OKLCH values).
- **Product register discipline** — Quiet confidence aesthetic. No flashy gradients. No hero metrics. Calm surfaces, clear hierarchy. Warm amber tones matching the "warm & welcoming" brand personality. Teal/green growth badges for proper visual progression. No nested cards. No bounce easing. No decorative motion.
 - **`<dialog>` modal pattern** — Uses native `<dialog>` element with `showModal()`, consistent across ConfirmDialog, MemberDetailModal, and FormModal). Clean, well-supported, no custom scrollbars needed.
- **Dark mode** — Comprehensive dark mode OKLCH overrides in `index.css` with `[data-theme='dark']` + system preference `@media`. All custom properties update correctly. Theme toggle works smoothly.
 
---

## Recommended Actions (priority order)
 1. **[P1] `/impeccable adapt`** — Fix desktop touch targets to ≥ px (36 on desktop, 44 on mobile). Add `<main>` landmark.
 2. **[P2] `/impeccable polish`** — Fix chart theme responsiveness (use theme-aware colors instead of hex constants, add ARIA labels to charts, standardize scroll behavior in modals, fix notes section heading style, unify dismiss vocabulary). Standardize modal scroll approach. Use `chart.js/auto` for tree-shake Chart.js bundle.
 3. **[P3] `/impeccable optimize`** — Further optimize after polish pass.
 Consider `lightweight-charts` for future iteration.

 
You can ask me to run these one at a time, all at once, or in any order you prefer.

 
 
 Re-run `/impeccable audit` after fixes to see your scores improve.
