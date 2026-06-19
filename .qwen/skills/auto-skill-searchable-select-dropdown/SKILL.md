---
name: searchable-select-dropdown
description: Build a searchable select dropdown with autocomplete input + visible dropdown list, limited height, and paginated scroll — for selecting members/items in forms used by non-technical users (pastors, elderly). Replaces native <datalist> and <select> which lack scroll limits and visible filtered lists.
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

A self-contained inline component (~60 lines) inside the page file. No separate file until reused in 3+ pages.

**Props:**
- `items: Array<{ id: number; name: string }>` — the full list
- `value: number | null` — selected item id
- `onChange: (id: number | null) => void` — callback
- `label: string` — field label
- `placeholder?: string` — default "Search or type name…"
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
9. Keyboard: ArrowDown/Up navigate visible items, Enter selects, Escape closes

**Rendering:**
```
<div class="relative">
  <input ... />  + clear X button if value is set
  {open && (
    <div class="absolute z-50 w-full max-h-[15rem] overflow-y-auto rounded-lg border ... bg-bg shadow">
      {pageItems.map(item => (
        <button class="w-full text-left px-3 py-2 text-sm hover:bg-surface-hover ...">
          {item.name}
        </button>
      ))}
      {hasMore && (
        <button onClick={() => setOffset(prev => prev + pageSize)} class="w-full px-3 py-2 text-xs text-muted ...">
          Load more…
        </button>
      )}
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
  items={members}
  value={memberId}
  onChange={setMemberId}
  label="Member"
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

## What NOT to add

- No separate SearchableSelect component file until used in 3+ forms (Groups coordinator, Attendance member, etc.)
- No virtualized list (react-window) — max ~200 items in the church portal, slice+scroll handles it fine
- No debounce on the search — it's a local filter on an already-loaded array, not an API call
- No multi-select — every current use case is single-select
