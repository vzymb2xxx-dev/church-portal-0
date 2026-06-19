---
name: accessibility-audit-fixes
description: Common accessibility fixes from audit: prefers-reduced-motion CSS, role=alert on errors, accessible button for onClick divs, 44px touch targets, aria-label on dialogs, main landmark, chart ARIA, aria-describedby on form inputs, hover contrast in dark mode, combobox ARIA, nav landmark labels, scope=col, replace_all regression guard
source: auto-skill
extracted_at: '2026-06-18T06:02:34.997Z'
---

# Accessibility Audit Fixes

Common patterns found during audits and how to fix them.

## 1. prefers-reduced-motion CSS

Add to `index.css` (after dark mode blocks):

```css
@media (prefers-reduced-motion: reduce) {
  *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

This kills `animate-pulse` skeleton loading and all CSS `transition` classes. 
Per DESIGN.md: "Reduced motion: prefers-reduced-motion: reduce → instant transitions"

## 2. role="alert" on error messages

Screen readers announce live-region content. Error banners and inline field errors must `role="alert"`:

```tsx
// Login error
<p role="alert" className="rounded-lg bg-error-light px-3 py-2 text-sm text-error-text">{error}</p>

// Already used in ErrorBanner and FieldError — extend to login page
```

The `ErrorBanner` and `FieldError` components already use `role="alert"`. The login page error `<p>` should also use it.

## 3. Non-interactive div with onClick → accessible <button>

Replace `cursor-pointer` divs with a proper `<button>` element:

```tsx
// BEFORE: inaccessible div with onClick
<div className="cursor-pointer" onClick={toggleExpand}>
  <ChevronDown /> {label}
</div>

// AFTER: accessible button
<button 
  className="inline-flex items-center gap-2 text-left w-full" 
  onClick={toggleExpand}
  aria-expanded={isExpanded}
>
  {isExpanded ? <ChevronUp /> : <ChevronDown />} 
  {label}
</button>
```

Also add `aria-expanded` to communicate state to screen readers.

## 4. 44px mobile touch targets

Action buttons (Edit/Delete) on mobile cards lists must meet 44px minimum touch target height:

```tsx
// Mobile card buttons — increase height to 44px
<button className="inline-flex items-center gap-1 rounded px-2 py-3 text-xs ... min-h-[44px]">
```

Keep `min-h-[28px]` on desktop table rows where pointer is precise, but use `min-h-[44px]` on mobile cards where finger taps are imprecise.

## 5. aria-label on <dialog> elements

```tsx
<dialog aria-label={message} onClose={onCancel} ...>
```

Screen readers need to identify what dialog they're in.

## 6. Flex-wrap on search/filter bar

GroupsPage search input was a standalone element, not inside a `flex-wrap` container:

```tsx
// BEFORE: bare search input
<div className="min-w-[10rem] flex-1 relative">
  <Search className="absolute ..." />
  <input ... />
</div>

// AFTER: inside flex-wrap container (consistent with MembersPage pattern)
<div className="flex flex-wrap gap-2">
  <div className="min-w-[10rem] flex-1 relative">
    <Search className="absolute ..." />
    <input ... />
  </div>
</div>
```

## 7. Remove eager-load from index endpoint (on-demand instead)

MemberController `index` was loading `growthLogs.changedBy` for every member in the list. Growth logs are only needed when editing a member. The frontend should fetch full member detail (with growth_logs) on demand via `fetchMember()` when entering edit mode:

```tsx
// Frontend: fetch full member when entering edit mode
async function startEditing(m: Member) {
  const full = await fetchMember(token, m.id)
  setEditing(full)
  setShowForm(true)
}
```

Backend: remove `growthLogs.changedBy` from index eager-load, keep it only on `show()` endpoint.

## 8. Keep edit panel open after update

After an `updateMember` call, keep the edit panel open with the returned fresh data instead of closing:

```tsx
if (editing) {
  const updated = await updateMember(token, editing.id, payload)
  setEditing(updated)   // keep panel open with fresh data including new growth_logs
} else {
  await createMember(token, payload)
  setShowForm(false)
  setEditing(null)
}
```

## 9. OKLCH contrast on tinted surfaces (the muted-text trap)

When using OKLCH custom properties with tinted neutral surfaces, `muted` text that passes 4.5:1 on pure white (`bg-bg`, L=1.0) can fail on tinted card backgrounds (`bg-surface`, L=0.96). This is a systematic trap because most contrast checkers test against pure white or pure black, but real UIs use tinted surfaces for cards, panels, headers, and table row backgrounds.

**The math**: `muted` at oklch(0.550 0.020 40) ≈ #847a73 gives ~7.7:1 on white (L=1.0) — passes easily. But against `bg-surface` at oklch(0.960 0.010 40) ≈ #f7f4f2, contrast drops to ~4.5:1 (borderline) or lower on `bg-surface-hover` (L=0.94). On darker tinted surfaces, it fails WCAG AA.

**Compound with small font**: Badge text at `text-xs` (12px) or `text-[11px]` requires ≥4.5:1 (it's not "large text"). When muted-colored badge text sits on a tinted badge background (e.g., `bg-growth-1-bg` at L=0.96), contrast can drop to ~3:1 — a clear failure.

**How to verify**: For every text color token, calculate contrast against **all surface tokens it appears on** (bg, surface, surface-hover, any badge-bg), not just pure white. Use the OKLCH L values as a quick heuristic: if the L difference between text and background is < 0.35, contrast is likely < 4.5:1.

**Fix**: Raise muted L to 0.58–0.60 in OKLCH for reliable ≥4.5:1 on tinted surfaces down to L=0.94. For badge text, use minimum 12px font size and ensure ≥4.5:1 on every badge-bg it appears on. Remove `text-[11px]` from inline hints entirely.

```css
/* BEFORE: muted passes on white but fails on tinted surfaces */
--color-muted: oklch(0.550 0.020 40);

/* AFTER: muted passes on all common surfaces */
--color-muted: oklch(0.580 0.020 40);  /* ~5.2:1 on bg-surface */
```

```tsx
/* BEFORE: unreadable growth-log pill on member table row */
<div className="mt-1 flex items-center gap-1 text-[11px] text-muted">

/* AFTER: readable, meets minimum size and contrast */
<div className="mt-1 flex items-center gap-1 text-xs text-ink/70">
```

**Why this matters for church/community apps**: Older adults with vision impairments are a significant part of church communities. The product brief explicitly calls this out. Tinted-surface contrast failures are invisible in standard contrast checkers (which test against white/black) but obvious to older users struggling to read timestamps, secondary labels, and badge text inside cards.

## 10. aria-describedby linking inputs to FieldError components

When using a `<FieldError>` component with an explicit `id` (e.g. `id="giving-tithe-error"`), the paired `<input>` must conditionally reference it via `aria-describedby` so screen readers announce the error in relation to the field:

```tsx
// BEFORE: error exists but screen reader doesn't associate it with the input
<input id="giving-tithe" type="number" ... />
<FieldError message={fieldErrors.tithe_amount} id="giving-tithe-error" />

// AFTER: screen reader announces the error when it appears
<input
  id="giving-tithe"
  type="number"
  aria-describedby={fieldErrors.tithe_amount ? 'giving-tithe-error' : undefined}
  ...
/>
<FieldError message={fieldErrors.tithe_amount} id="giving-tithe-error" />
```

**Key detail**: `aria-describedby` must be **conditional** — only set when the error exists. If always present, screen readers will read an empty/non-existent element even when there's no error. Use `undefined` to remove the attribute when clean.

**Also applies to SearchableSelect**: The label must link to the input via `htmlFor` + `id`:

```tsx
<label htmlFor="giving-member" ...>Member</label>
<input id="giving-member" type="text" ... />
```

Pass the `id` as a required `inputId` prop to SearchableSelect — never rely on an unlinked decorative label.

## 11. hover:text-primary causes dark-mode contrast regression

In OKLCH dark mode, `text-primary` stays at its base L=0.50 (no override needed for buttons because they use `text-bg` on `bg-primary`). But `hover:text-primary` on text links/badges regresses contrast from `text-primary-text` (L=0.65, good) to `text-primary` (L=0.50, ~2.6:1 on dark bg — fails WCAG AA).

**The pattern**: Any interactive text that uses `text-primary-text` as its default state must use `hover:text-primary-hover` (L=0.55 in dark mode) for hover, NOT `hover:text-primary` (L=0.50):

```tsx
// BEFORE: hover makes text harder to read in dark mode
<button className="text-primary-text hover:text-primary hover:underline ...">

// AFTER: hover keeps readable contrast in both themes
<button className="text-primary-text hover:text-primary-hover hover:underline ...">
```

This applies to: filter badge dismiss buttons, member name links, sort active-state icons — any interactive text using primary color family.

**Why `text-primary-hover` and not `text-primary`**: In dark mode, `--color-primary-hover` overrides to oklch(0.550) while `--color-primary` stays at oklch(0.500). The 0.05 L difference yields ~4.5:1 vs ~2.6:1 on dark bg. In light mode, both look nearly identical (0.450 vs 0.500).

## Pattern Summary

| Pattern | Fix | Where it appears |
|---------|-----|-------------------|
| No reduced-motion | Add `@media (prefers-reduced-motion)` to index.css | Skeleton `animate-pulse`, nav `transition` |
| Login error no `role="alert"` | Add `role="alert"` to error `<p>` | App.tsx login form |
| div onClick not accessible | Replace with `<button>` + `aria-expanded` | GroupsPage group expand toggle |
| Touch targets < 44px | Use `min-h-[44px]` on mobile action buttons | MembersPage, GroupsPage mobile cards |
| `<dialog>` no aria-label | Add `aria-label={message}` | ui.tsx ConfirmDialog |
| Search bar not flex-wrapped | Wrap in `flex flex-wrap gap-2` container | GroupsPage search |
| Eager-load growth logs on index | Remove, fetch on demand via `fetchMember()` | MemberController + MembersPage |
| Edit panel closes after update | Keep open with `setEditing(updated)` | MembersPage handleSave |
| OKLCH muted fails on tinted surfaces | Raise muted L to 0.58–0.60; badge min 12px; remove text-[11px] | index.css muted token, member table growth-log pills |
| Inputs missing aria-describedby | Add conditional `aria-describedby={error ? 'id' : undefined}` to inputs paired with FieldError | GivingPage tithe/offering/date inputs |
| SearchableSelect label not linked | Pass required `inputId` prop, use `htmlFor` + `id` | GivingPage member select |
| hover:text-primary dark-mode regression | Replace `hover:text-primary` with `hover:text-primary-hover` on interactive text | MembersPage filter badges, member name links |
| Desktop table touch targets too small | Change `min-h-[32px]` to `min-h-[44px]` on desktop table action buttons | MembersPage, GivingPage table buttons |
| Desktop nav touch targets too small | Change `py-1.5` to `py-2.5` on desktop header nav links and logout | App.tsx desktop header |

## 12. Custom combobox ARIA (SearchableSelect / autocomplete dropdowns)

Any custom autocomplete dropdown (not a native `<select>` or `<datalist>`) must implement the WAI-ARIA combobox pattern. Without it, screen readers cannot associate the input with the dropdown or communicate state:

```tsx
// Input: combobox role + expanded state + controls reference + autocomplete mode
<input
  id={inputId}
  type="text"
  role="combobox"
  aria-expanded={open}
  aria-controls={`${inputId}-listbox`}
  aria-autocomplete="list"
  ...
/>

// Dropdown: listbox role + id matching aria-controls + label
<div
  id={`${inputId}-listbox`}
  role="listbox"
  aria-label={label}
  className="..."
>

// Items: option role + selected state
<button
  role="option"
  aria-selected={item.id === value}
  onClick={() => pick(item.id)}
  ...
>
  {item.name}
</button>
```

**Key details**:
- `aria-controls` on the input must reference the dropdown's `id`
- `aria-expanded` must toggle dynamically (true when open, false when closed)
- `aria-autocomplete="list"` tells screen readers the input filters a list
- `role="option"` + `aria-selected` on each item — plain `<button>` without these is not an option
- The dropdown must have `id` and `role="listbox"` even when conditionally rendered

## 13. Multiple nav landmarks need distinguishing aria-label

When a page has two `<nav>` elements (e.g. desktop header nav + mobile bottom tab bar), WCAG requires distinguishing labels. Without them, screen readers announce both as "navigation" with no way to differentiate:

```tsx
// Desktop header nav
<nav aria-label="Main navigation" className="flex gap-1">

// Mobile bottom tab bar
<nav aria-label="Mobile navigation" className="md:hidden fixed ...">
```

**Rule**: Any page with >1 `<nav>` landmark must give each a unique `aria-label`. If only one nav exists, `aria-label` is optional but recommended for clarity.

## 14. scope="col" on visible data table headers

Screen readers use `scope` to navigate table structure. All `<th>` in visible data tables need `scope="col"` (our tables are all column headers, never row headers):

```tsx
// BEFORE: no scope — screen reader can't determine header direction
<th className="px-4 py-3 text-left font-medium">Date</th>

// AFTER: scope tells screen reader this is a column header
<th scope="col" className="px-4 py-3 text-left font-medium">Date</th>
```

Add `scope="col"` to every `<th>` in visible data tables. The sr-only `CountTable` in charts.tsx already has it — the visible tables are the ones that were missing it.

## 15. replace_all regression guard — verify after batch edits

When using `replace_all` to change a class/token across a file, a prior targeted edit may have already fixed some instances. The `replace_all` then double-applies on those already-fixed lines, creating compound tokens that reference nonexistent CSS values:

```tsx
// Step 1: targeted edit fixes line 400
hover:text-primary → hover:text-primary-hover  ✅

// Step 2: replace_all runs on ALL matches, including line 400's already-fixed result
hover:text-primary-hover → hover:text-primary-hover-hover  ❌ BROKEN (nonexistent token)
```

**The result is silently broken**: Tailwind v4 generates a class that resolves to no color value. No build error, no runtime error — just invisible hover effects.

**Guard**: After any `replace_all` operation, **always grep for the new string** to verify no double-application occurred:

```bash
# After replacing X → Y via replace_all, immediately verify:
grep "Y-Y" file.tsx  # compound double-application
grep "Y" file.tsx    # count should match expected instances
```

**Alternative**: For sequential fixes on the same pattern, use targeted single-instance edits instead of `replace_all`. Or read the file first to see current state before deciding which instances to change.

## 16. Mobile theme toggle must announce next state dynamically

A theme toggle button must announce what clicking it will do, not just "toggle theme" — screen reader users need to know the result of the action:

```tsx
// BEFORE: static label — doesn't tell user what will happen
<button aria-label="Toggle theme" onClick={cycleTheme}>{themeIcon}</button>

// AFTER: dynamic label — announces the next state
const themeNextLabel = theme === 'light' ? 'Switch to dark' : theme === 'dark' ? 'Switch to system' : 'Switch to light'
<button aria-label={themeNextLabel} title={themeNextLabel} onClick={cycleTheme}>{themeIcon}</button>
```

This matches the desktop ThemeToggle component pattern. Both mobile and desktop must use the same dynamic labeling.

## 17. Interactive elements must not use cursor-default

A `<button>` with `cursor-default` visually signals "not clickable" to mouse users while remaining interactive. This is an affordance anti-pattern:

```tsx
// BEFORE: button looks non-interactive to mouse users
<button className="... cursor-default ..." onClick={togglePopover}>

// AFTER: default cursor behavior (pointer on hover) lets users discover interactivity
<button className="..." onClick={togglePopover}>
```

Remove `cursor-default` from any interactive element. If the design calls for a subtle click target (badges, inline triggers), increase padding slightly (`py-0.5` → `py-1`) instead of suppressing the cursor.
