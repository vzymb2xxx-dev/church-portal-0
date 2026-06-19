---
name: active-filter-visibility
description: Add visible active-filter state to CRUD list pages: search/status/stage badges with dismiss, result count, highlighted dropdown borders, and a Clear all link. Covers the TypeScript type-casting gotcha for string-typed filter values indexing typed Records.
source: auto-skill
extracted_at: '2026-06-18T22:22:37.238Z'
---

# Active Filter Visibility for CRUD List Pages

When a CRUD list page has search + filter dropdowns, users forget they've filtered and wonder "why are there only 12 members?" The fix: show active filter state as badges below the filter bar, with a result count, X dismiss buttons per filter, highlighted dropdown borders when non-default, and a "Clear all" link.

## When This Applies

- A list page has search + 2+ dropdown filters (status, category, stage, etc.)
- Users can't tell at a glance whether filters are active — the dropdowns just show the selected value
- The "no results" empty state appears when filters narrow the list to 0, but users don't realize they filtered
- H6 (Recognition) is low because filter state is invisible / requires recall

## Architecture

### 1. Highlight active filter dropdowns

Add `border-primary` when a filter is non-default, `border-input-border` otherwise. The primary border is a subtle but persistent visual reminder:

```tsx
<select
  value={filterStatus}
  onChange={(e) => setFilterStatus(e.target.value)}
  className={`rounded-lg border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${filterStatus ? 'border-primary' : 'border-input-border'}`}
>
  <option value="">All statuses</option>
  {Object.entries(STATUSES).map(([k, { label }]) => <option key={k} value={k}>{label}</option>)}
</select>
```

Same pattern for the search input: `search ? 'border-primary' : 'border-input-border'`.

### 2. Filter badge bar — shown when any filter is active

Conditionally render a badge bar below the filter dropdowns. Show only when filters are active AND there are results (avoid showing "3 results" on an empty filtered list — the "no match" empty state handles that):

```tsx
{(debouncedSearch || filterStatus || filterStage) && members.length > 0 && (
  <div className="flex items-center gap-2 text-sm">
    <span className="text-muted">{members.length} result{members.length === 1 ? '' : 's'}</span>
    <div className="flex flex-wrap gap-1.5">
      {/* Search badge */}
      {debouncedSearch && (
        <span className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-0.5 text-xs font-medium text-primary-text">
          Search: {debouncedSearch}
          <button onClick={() => setSearch('')} className="hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded" aria-label="Clear search">
            <X size={12} strokeWidth={1.5} />
          </button>
        </span>
      )}
      {/* Status badge — uses domain-mapped colors */}
      {filterStatus && (
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUSES[filterStatus as Member['status']].bg} ${STATUSES[filterStatus as Member['status']].text}`}>
          {STATUSES[filterStatus as Member['status']].label}
          <button onClick={() => setFilterStatus('')} className="hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded" aria-label="Clear status filter">
            <X size={12} strokeWidth={1.5} />
          </button>
        </span>
      )}
      {/* Stage badge — same pattern */}
      {filterStage && (
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${GROWTH_STAGES[filterStage as Member['growth_stage']].bg} ${GROWTH_STAGES[filterStage as Member['growth_stage']].text}`}>
          {GROWTH_STAGES[filterStage as Member['growth_stage']].label}
          <button onClick={() => setFilterStage('')} className="hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded" aria-label="Clear stage filter">
            <X size={12} strokeWidth={1.5} />
          </button>
        </span>
      )}
    </div>
    <button onClick={clearFilters} className="text-xs text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded underline">Clear all</button>
  </div>
)}
```

### Design choices in the badge bar

- **Search badge** uses `bg-primary-light / text-primary-text` — the search is brand-related, not domain-categorized
- **Status/Stage badges** use their domain-mapped colors (`STATUSES[key].bg / .text`) — consistent with how badges appear in the table rows
- **X dismiss button** is 12px (smaller than the 14px used in row actions) — badges are compact indicators, not primary actions
- **`aria-label="Clear search"` / `"Clear status filter"`** — accessible, screen readers announce the dismiss purpose
- **"Clear all" link** is `text-muted underline` — secondary action, not a button. Always visible when any badge is shown

## TypeScript Gotcha: String-Typed Filter Values Indexing Typed Records

The filter state variables (`filterStatus`, `filterStage`) are typed as `string` (initialized to `''`). But the lookup objects (`STATUSES`, `GROWTH_STAGES`) are typed as `Record<"visitor" | "attendee" | "member", { label, bg, text }>` with specific key types — not `Record<string, ...>`.

TypeScript will error: `Element implicitly has an 'any' type because expression of type 'string' can't be used to index type 'Record<"visitor" | "attendee" | "member", ...>'`

**Fix: Cast the filter value to the model's key type when indexing:**

```tsx
// ❌ TypeScript error
{STATUSES[filterStatus].label}

// ✅ Cast to the model's union type
{STATUSES[filterStatus as Member['status']].label}
```

This cast is safe because:
- The badge is only rendered when `filterStatus` is truthy (non-empty string)
- The `<select>` dropdown's options are generated from the same `STATUSES` keys, so `filterStatus` can only hold valid key values
- TypeScript can't infer this from the conditional render alone

**Where `Member['status']` comes from:** It's the union type derived from the model's TypeScript interface. If your API types define `status: 'visitor' | 'attendee' | 'member'`, then `Member['status']` is that union type — use it as the cast target.

## Import Requirements

Add `X` (close icon) to your lucide-react imports:

```tsx
import { Plus, Pencil, Trash2, Search, ArrowUpDown, Loader2, X } from 'lucide-react'
```

## Existing clearFilters Function

You likely already have a `clearFilters` function that resets all filter state:

```tsx
function clearFilters() {
  setSearch('')
  setFilterStatus('')
  setFilterStage('')
}
```

The badge bar's X buttons call individual setters (e.g. `setFilterStatus('')`), while "Clear all" calls `clearFilters()`. Both paths work — the individual dismiss gives granular control, "Clear all" is the escape hatch.

## Debounced Search vs Raw Search

The badge bar uses `debouncedSearch` (the value actually applied to the API call) for the search badge text, not `search` (the raw input value). This prevents the badge from flickering as the user types before the debounce fires. The X button clears the raw `search` state, which then propagates to `debouncedSearch` after the debounce timer.

## Placement in the Page Layout

The badge bar sits between the filter dropdowns and the list content:

```
[Page heading + Add button]
[Error banner (conditional)]
[Search input | Status dropdown | Stage dropdown]
[Filter badges + result count + Clear all (conditional)]  ← NEW
[Form modal (conditional)]
[Loading skeleton | Empty state | Table/Card list | Pagination]
```

This keeps the filter state visible but secondary — it doesn't compete with the primary content.
