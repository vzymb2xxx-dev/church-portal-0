---
name: table-formatter
description: Production-ready responsive data table pattern for this project. Mobile-first cards + desktop table, sort, load-more/pagination, empty/loading/error states, detail modal on row click, action buttons that don't trigger row click, WCAG AA accessible. Grounded in the existing ui.tsx primitives (Table, TableHead, TableRow, TableCell, TableEmpty, SortHeader, MemberTableSkeleton, EmptyState).
source: auto-skill
extracted_at: '2026-07-04T00:00:00.000Z'
---

# Table Formatter

Responsive data table pattern for the church-portal frontend.
Reference implementations: `MembersPage.tsx`, `GivingPage.tsx`, `GroupsPage.tsx`.
Shared primitives live in `frontend/src/lib/ui.tsx`.

---

## What already exists — reuse these, don't reinvent them

| Primitive | Export | What it does |
|-----------|--------|--------------|
| `Table` | `ui.tsx` | `hidden sm:block` wrapper div + `<table>` — desktop only |
| `TableHead` | `ui.tsx` | `<thead>` with sticky top, border, muted bg |
| `TableRow` | `ui.tsx` | `<tr>` with hover, keyboard Enter/Space, `role="button"` when `clickable` |
| `TableCell` | `ui.tsx` | `<td>` with optional truncation + `maxW` |
| `TableEmpty` | `ui.tsx` | Centered empty row spanning all columns |
| `SortHeader` | `ui.tsx` | `<th>` with sort button, `aria-sort`, `ArrowUp/Down/UpDown` icon |
| `EmptyState` | `ui.tsx` | Full-page empty with icon, title, description, action button |
| `MemberTableSkeleton` | `ui.tsx` | 5-row skeleton for loading state |
| `ErrorBanner` | `ui.tsx` | Dismissible error bar |
| `FormModal` | `ui.tsx` | Dialog wrapper for detail/edit modals |
| `useConfirm` | `ui.tsx` | Confirm dialog for destructive actions |
| `useToast` | `ui.tsx` | Success toasts |
| `useUndoToast` | `ui.tsx` | Undo toasts for optimistic deletes |
| `fmtDate` | `ui.tsx` | ISO → locale date string |
| `formatCurrency` | `ui.tsx` | Amount + ISO → locale currency string |

---

## Page structure template

```tsx
export function WidgetPage() {
  const { token, user } = useOutletContext<{ token: string; user: User }>()

  // ── State ──
  const [items, setItems] = useState<Item[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('name')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [showCount, setShowCount] = useState(50)          // load-more pagination
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Item | null>(null)
  const [viewing, setViewing] = useState<Item | null>(null)
  const { confirm, dialog } = useConfirm()
  const { toast, toastElements } = useToast()
  const { showUndo, undoToastElement } = useUndoToast()

  // ── Debounce search ──
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(t)
  }, [search])

  // ── Load ──
  const load = useCallback(() => {
    setLoading(true)
    setError('')
    fetchItems(token, debouncedSearch ? { search: debouncedSearch } : {})
      .then(r => setItems(r.data))
      .catch(err => setError(err.message ?? 'Failed to load.'))
      .finally(() => setLoading(false))
  }, [token, debouncedSearch])

  useEffect(() => { load() }, [load])

  // ── Sort ──
  function toggleSort(key: string) {
    const k = key as SortKey
    if (sortKey === k) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(k); setSortDir('asc') }
  }

  const sorted = [...items].sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1
    // add sort branches per key
    return dir * String(a[sortKey]).localeCompare(String(b[sortKey]))
  })
  const visible = sorted.slice(0, showCount)
  const hasMore = sorted.length > showCount

  // ── Save ──
  async function handleSave(payload: ItemPayload) {
    if (editing) {
      await updateItem(token, editing.id, payload)
      toast('Updated')
    } else {
      await createItem(token, payload)
      toast('Created')
    }
    setShowForm(false)
    setEditing(null)
    load()
  }

  // ── Delete (optimistic + undo) ──
  async function handleDelete(id: number) {
    const item = items.find(i => i.id === id)
    const ok = await confirm(`Delete ${item?.name ?? 'this item'}?`)
    if (!ok) return
    setItems(prev => prev.filter(i => i.id !== id))
    showUndo(
      `${item?.name ?? 'Item'} deleted`,
      () => setItems(prev => item ? [...prev, item] : prev),
      async () => { try { await deleteItem(token, id) } catch { setError('Delete failed.'); load() } }
    )
  }

  return (
    <div className="space-y-4">
      {dialog}
      {toastElements}
      {undoToastElement}

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-ink">Widgets</h1>
        <button
          onClick={() => { setEditing(null); setShowForm(true) }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
        >
          <Plus size={18} strokeWidth={1.5} />
          Add Widget
        </button>
      </div>

      {/* ── Search / Filters ── */}
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="widget-search" className="sr-only">Search widgets</label>
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            id="widget-search"
            type="search"
            placeholder="Search…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full rounded-lg border border-input-border bg-bg pl-9 pr-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
          />
        </div>
        {/* Add <select> filter dropdowns here if needed */}
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      {/* ── Form modal ── */}
      {showForm && (
        <FormModal title={editing ? 'Edit Widget' : 'New Widget'} onClose={() => { setShowForm(false); setEditing(null) }}>
          <WidgetForm item={editing} onSave={handleSave} onCancel={() => { setShowForm(false); setEditing(null) }} />
        </FormModal>
      )}

      {/* ── Detail modal ── */}
      {viewing && (
        <FormModal title="Widget Details" onClose={() => setViewing(null)}>
          <WidgetDetail item={viewing} onEdit={() => { setEditing(viewing); setViewing(null); setShowForm(true) }} onClose={() => setViewing(null)} />
        </FormModal>
      )}

      {/* ── Content ── */}
      {loading ? (
        <div className="overflow-x-auto rounded-xl border border-surface-border bg-bg shadow-card">
          <MemberTableSkeleton />
        </div>
      ) : items.length === 0 && !debouncedSearch ? (
        <EmptyState
          title="No widgets yet"
          description="Create your first widget."
          actionLabel="Add Widget"
          onAction={() => { setEditing(null); setShowForm(true) }}
        />
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-surface-border bg-bg p-8 shadow-card text-center">
          <p className="text-sm font-semibold text-ink">No results</p>
          <p className="mt-1 text-sm text-muted">Try adjusting your search.</p>
          <button onClick={() => setSearch('')} className="mt-4 rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Clear search</button>
        </div>
      ) : (
        <>
          {/* Mobile cards — sm:hidden */}
          <MobileCards
            items={visible}
            onView={setViewing}
            onEdit={item => { setEditing(item); setShowForm(true) }}
            onDelete={item => handleDelete(item.id)}
          />

          {/* Desktop table — hidden sm:block (inside Table component) */}
          <DesktopTable
            items={visible}
            sortKey={sortKey}
            sortDir={sortDir}
            onSort={toggleSort}
            onView={setViewing}
            onEdit={item => { setEditing(item); setShowForm(true) }}
            onDelete={item => handleDelete(item.id)}
          />

          {/* Load-more footer */}
          {(hasMore || items.length > 50) && (
            <div className="flex items-center justify-between rounded-lg bg-surface px-4 py-2.5 text-sm text-muted">
              <span>Showing {Math.min(showCount, items.length)} of {items.length}</span>
              {hasMore && (
                <button
                  onClick={() => setShowCount(c => c + 50)}
                  className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
                >
                  Load more
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
```

---

## Mobile card pattern

```tsx
function MobileCards({ items, onView, onEdit, onDelete }: {
  items: Item[]
  onView: (item: Item) => void
  onEdit: (item: Item) => void
  onDelete: (item: Item) => void
}) {
  return (
    <div className="space-y-3 sm:hidden">
      {items.map(item => (
        <div
          key={item.id}
          onClick={() => onView(item)}
          className="group cursor-pointer rounded-xl border border-surface-border bg-bg p-4 shadow-card transition-colors hover:bg-surface-hover"
        >
          {/* Primary info row */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink transition-colors group-hover:text-primary">
                {item.name}
              </p>
              <p className="text-xs text-muted">{item.subtitle}</p>
            </div>

            {/* Actions — stopPropagation prevents row click */}
            <div className="flex shrink-0 gap-1" onClick={e => e.stopPropagation()}>
              <button
                onClick={() => onEdit(item)}
                aria-label={`Edit ${item.name}`}
                className="inline-flex items-center justify-center rounded p-2 text-primary hover:text-primary-hover hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px] min-w-[44px]"
              >
                <Pencil size={16} strokeWidth={1.5} />
              </button>
              <button
                onClick={() => onDelete(item)}
                aria-label={`Delete ${item.name}`}
                className="inline-flex items-center justify-center rounded p-2 text-error-text hover:text-error hover:bg-error-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px] min-w-[44px]"
              >
                <Trash2 size={16} strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {/* Badge row */}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium bg-primary-light text-primary-text">
              {item.status}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}
```

**Rules for mobile cards:**
- Entire card is `onClick` → opens **detail view**, not edit
- Action buttons inside `onClick={e => e.stopPropagation()}` wrapper div
- `min-h-[44px] min-w-[44px]` on all action buttons (WCAG touch target)
- Card hidden on desktop: `sm:hidden`

---

## Desktop table pattern

```tsx
function DesktopTable({ items, sortKey, sortDir, onSort, onView, onEdit, onDelete }: {
  items: Item[]
  sortKey: SortKey
  sortDir: 'asc' | 'desc'
  onSort: (key: string) => void
  onView: (item: Item) => void
  onEdit: (item: Item) => void
  onDelete: (item: Item) => void
}) {
  return (
    <Table>
      <TableHead>
        <tr>
          <SortHeader label="Name"   sortBy="name"   sortKey={sortKey} sortDir={sortDir} onSort={onSort} />
          <SortHeader label="Status" sortBy="status" sortKey={sortKey} sortDir={sortDir} onSort={onSort} />
          <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-muted">Actions</th>
        </tr>
      </TableHead>
      <tbody className="divide-y divide-surface-divider">
        {items.length === 0 ? (
          <TableEmpty colSpan={3} message="No results." />
        ) : items.map(item => (
          <TableRow key={item.id} clickable onClick={() => onView(item)}>
            <TableCell truncate>
              <span className="text-sm font-medium text-ink group-hover:text-primary transition-colors">
                {item.name}
              </span>
            </TableCell>
            <TableCell>
              <span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium bg-primary-light text-primary-text">
                {item.status}
              </span>
            </TableCell>
            {/* Actions column — stopPropagation */}
            <td
              className="px-4 py-3 text-right space-x-2"
              onClick={e => e.stopPropagation()}
            >
              <button
                onClick={() => onEdit(item)}
                className="inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"
              >
                <Pencil size={14} strokeWidth={1.5} />Edit
              </button>
              <button
                onClick={() => onDelete(item)}
                className="inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"
              >
                <Trash2 size={14} strokeWidth={1.5} />Delete
              </button>
            </td>
          </TableRow>
        ))}
      </tbody>
    </Table>
  )
}
```

**Rules for desktop table:**
- `Table` component is already `hidden sm:block` — no extra visibility class needed
- `TableHead` is already sticky — no extra `sticky` class needed
- Actions column `<td>` (not `<TableCell>`) has `onClick={e => e.stopPropagation()}`
- `scope="col"` on plain `<th>` elements — `SortHeader` already adds it
- `min-h-[44px]` on action buttons even on desktop (WCAG 2.5.5)

---

## Row click → detail modal (NOT edit)

```tsx
// ✓ correct — row click opens read-only detail
<TableRow clickable onClick={() => setViewing(item)}>

// ✗ wrong — row click opens edit
<TableRow clickable onClick={() => setEditing(item)}>
```

The detail modal contains an "Edit" button that then opens the edit form.

---

## Confirmation before delete

```tsx
// ✓ always confirm before destructive action
const ok = await confirm(`Delete ${item.name}?`)
if (!ok) return
```

Use `useConfirm()` from `ui.tsx`. Never delete immediately on button click.

---

## Load-more vs server pagination

| Scenario | Pattern |
|----------|---------|
| Client-side data (all records in memory) | `showCount` + slice — `items.slice(0, showCount)` |
| Server-side paginated API | `page` state + `fetchItems(token, { page, per_page })` — use `ChevronLeft/ChevronRight` buttons |

**Client-side load-more** (current default — used in MembersPage, GivingPage):
```tsx
const [showCount, setShowCount] = useState(50)
const visible = sorted.slice(0, showCount)
// footer:
{showCount < sorted.length && (
  <button onClick={() => setShowCount(c => c + 50)}>Load more</button>
)}
```

**Server-side pagination** (used in DonatePage GivingLog):
```tsx
const [page, setPage] = useState(1)
// fetch on page change
// footer:
<button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} aria-label="Previous page">
  <ChevronLeft size={18} strokeWidth={1.5} />
</button>
<span>Page {page} of {lastPage}</span>
<button onClick={() => setPage(p => Math.min(lastPage, p + 1))} disabled={page === lastPage} aria-label="Next page">
  <ChevronRight size={18} strokeWidth={1.5} />
</button>
```

---

## Debounced search

```tsx
const [search, setSearch] = useState('')
const [debouncedSearch, setDebouncedSearch] = useState('')

useEffect(() => {
  const t = setTimeout(() => setDebouncedSearch(search), 300)
  return () => clearTimeout(t)
}, [search])

// Pass debouncedSearch to load() / filter
```

Use `debouncedSearch` for API calls and client-side filtering. Use `search` only for the input value.

---

## Empty state matrix

| Condition | Component |
|-----------|-----------|
| No data, no active search/filter | `<EmptyState>` with action button |
| No data, search/filter active | Inline box: "No results — clear filters" |
| Loading | `<MemberTableSkeleton>` inside border wrapper |
| API error | `<ErrorBanner>` above table |

---

## Accessibility checklist

- `<label htmlFor>` on every search/filter input (or `aria-label` for icon-only)
- `<input type="search">` for search fields
- `scope="col"` on every `<th>` (handled automatically by `SortHeader`; add manually to plain `<th>`)
- `aria-sort` on sorted column header (handled by `SortHeader`)
- `role="button" tabIndex={0}` on clickable rows (handled by `TableRow clickable`)
- `aria-label="Edit {name}"` on icon-only action buttons
- `min-h-[44px]` + `min-w-[44px]` on all action buttons (mobile touch targets)
- `onClick={e => e.stopPropagation()}` on action column `<td>` — prevents row click
- `useConfirm` for deletes — never silently destructive

---

## Features from the spec that are NOT yet in this codebase

These are valid future enhancements — don't implement them unless explicitly requested:

| Feature | Notes |
|---------|-------|
| Card/Table view toggle | Not implemented. Would need a `viewMode` state + localStorage persist |
| Column visibility picker | Not implemented |
| Bulk selection + bulk delete | Not implemented |
| Export (CSV/PDF) | Not implemented |
| Import drag-and-drop | Not implemented |
| Virtual scrolling | Not needed until 10k+ rows; current load-more handles real data volumes |
| URL query-param state sync | Not implemented; current state is in-memory only |
| Visual density toggle | Not implemented |
| Infinite scroll auto-load | Partially: GivingPage has a `scroll` event listener for auto-load-more |

---

## Pattern summary

```
Page
├── Header (title + Add button)
├── Search input (debounced 300ms)
├── Optional filter selects
├── ErrorBanner (dismissible)
├── FormModal (add / edit)
├── FormModal (detail / view)
└── Content
    ├── Loading → MemberTableSkeleton
    ├── Empty (no data) → EmptyState
    ├── Empty (filtered) → inline "no results" card
    └── Data
        ├── Mobile cards (sm:hidden)
        │   └── card click → detail modal
        │   └── action buttons (stopPropagation, 44px)
        ├── Desktop Table (hidden sm:block via Table component)
        │   ├── TableHead (sticky)
        │   ├── SortHeader columns
        │   ├── TableRow (clickable → detail modal)
        │   ├── TableCell
        │   └── Actions td (stopPropagation, 44px)
        └── Load-more footer OR pagination controls
```
