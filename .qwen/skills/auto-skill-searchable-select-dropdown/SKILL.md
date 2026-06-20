---
name: searchable-select-dropdown
description: Build a searchable select dropdown with autocomplete input + visible dropdown list, limited height, paginated scroll, and full WAI-ARIA combobox pattern — for selecting members/items in forms used by non-technical users.
source: auto-skill
extracted_at: '2026-06-19T06:00:26.568Z'
---

# Searchable Select Dropdown for Church Portal Forms

## When to use

- Any form where the user picks from a list >20 items (members, groups, etc.)
- Target users are non-technical (pastors, elderly church staff) who need a visible, scrollable dropdown — not a hidden `<datalist>` suggestion list
- The `<datalist>` native autocomplete is insufficient: it doesn't show a visible filtered list, has no scroll limit, and the UX varies across browsers (Safari is weak)

## Pattern

### Component: SearchableSelect

A self-contained inline component (~70 lines) inside the page file. No separate file until reused in 3+ pages.

**Props:**
- `items: Array<{ id: number; name: string }>` — the full list
- `value: number | null` — selected item id
- `onChange: (id: number | null) => void` — callback
- `label: string` — field label
- `inputId: string` — **required** — id for the input, used for label htmlFor, aria-controls, and listbox id linkage
- `pageSize?: number` — default 15, items shown per "page" in the dropdown

**State:**
- `search: string` — the input text, used to filter items
- `offset: number` — pagination offset into filtered items (starts at 0)
- `open: boolean` — whether dropdown is visible

**Behavior:**
1. Input shows selected item name (or search text if typing)
2. On focus/typing → `open = true`, show filtered dropdown below input
3. Filter: `items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()))`
4. Show `pageSize` items starting at `offset`: `filtered.slice(offset, offset + pageSize)`
5. If `filtered.length > offset + pageSize` → show "Load more…" button at bottom of dropdown
6. Click item → set `value`, set `search` to item name, close dropdown
7. Clear button (X icon) → reset value to null, clear search, close dropdown
8. Click outside / Escape → close dropdown (no selection change)

**WAI-ARIA combobox pattern (REQUIRED):**
The input must have:
- `role="combobox"`
- `aria-expanded={open}`
- `aria-controls={`${inputId}-listbox`}`
- `aria-autocomplete="list"`

The dropdown list must have:
- `id={`${inputId}-listbox`}`
- `role="listbox"`
- `aria-label={label}`

Each option must have:
- `role="option"`
- `aria-selected={item.id === value}`

**Rendering:**
```
<div ref={ref} class="relative">
  <label htmlFor={inputId}>{label}</label>
  <div class="relative">
    <input
      id={inputId}
      role="combobox"
      aria-expanded={open}
      aria-controls={`${inputId}-listbox`}
      aria-autocomplete="list"
      placeholder="Search or type name…"
    />
    {value && <button aria-label="Clear selection">X</button>}
  </div>
  {open && filtered.length > 0 && (
    <div id={`${inputId}-listbox`} role="listbox" aria-label={label}>
      {visible.map(item => (
        <button role="option" aria-selected={item.id === value}>
          {item.name}
        </button>
      ))}
      {hasMore && <button>Load more…</button>}
    </div>
  )}
</div>
```

**Pagination:**
- `offset` resets to 0 when `search` changes (refilter = new list)
- "Load more…" increments `offset` by `pageSize`, appends next batch below existing visible items
- Total dropdown height capped via `max-h-[15rem] overflow-y-auto` — the "Load more" button stays visible at bottom

### In the form (GivingForm example)

Replace the `<select>` or `<datalist>` member field with:
```tsx
<SearchableSelect
  items={members.map(m => ({ id: m.id, name: m.name }))}
  value={memberId}
  onChange={setMemberId}
  label="Member"
  inputId="giving-member"
/>
```

No anonymous option needed as a list item — instead, the clear button resets to null (anonymous).

## Why NOT datalist

The user explicitly requested a visible dropdown with scroll limits. `<datalist>`:
- Shows suggestions as a popup, not a visible scrollable list
- No way to limit visible items or add "load more"
- Safari <16.4 has poor datalist support
- Elderly users don't discover the autocomplete behavior — they expect a visible list they can scroll

When a user asks for a specific UX pattern for non-technical users, build it. Ponytail rule: "User insists on the full version → build it, no re-arguing." Accessibility/usability for real users is NOT the place to be lazy.

## Current status

SearchableSelect is now a shared export in `lib/ui.tsx` — import it directly:
```tsx
import { SearchableSelect } from '../lib/ui'
```

No separate file needed; it lives alongside other shared UI components (Skeleton, EmptyState, FormModal, etc.). The "3+ callers" threshold was met when GivingPage + MembersPage both needed it, and the user requested extraction.

## What NOT to add

- No virtualized list (react-window) — max ~200 items in the church portal, slice+scroll handles it fine
- No debounce on the search — it's a local filter on an already-loaded array, not an API call
- No multi-select — every current use case is single-select
- No `placeholder` prop — hardcode "Search or type name…" inline; one caller, no variation
