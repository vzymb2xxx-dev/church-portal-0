---
name: detail-modal-viewer
description: Add a read-only detail modal to a CRUD list page when key fields are only visible in edit mode. Includes inline last-transition hints via latestOfMany() for quick context on list rows.
source: auto-skill
extracted_at: '2026-06-18T03:19:57.197Z'
---

# Adding a Detail Modal Viewer to CRUD Pages

When a CRUD app only has list + edit modes, fields like email, notes, and related history are invisible unless you enter edit mode. A read-only detail viewer lets users inspect full records without accidental edits.

## When This Applies

- Users complain they can't "just look" at a member/contact/patient profile — they have to click Edit
- Related history (e.g. growth logs, status transitions, activity timeline) is only visible inside the edit form
- The list endpoint is lean (only basic relationships) while the show endpoint carries the full picture
- You want quick context hints (last transition) on list rows without bloating the index payload

## Architecture: Two-Tier Data Loading

The detail viewer pattern uses the same two-tier approach as the edit data-gap fix, but for a different purpose:

| Layer | Endpoint | Eager loads | Purpose |
|-------|----------|-------------|---------|
| List (index) | `GET /api/members` | `group` + `latestGrowthLog` | Lightweight — row display + one-line hint |
| Detail (show) | `GET /api/members/{id}` | `group` + `growthLogs.changedBy` | Full profile for modal |

The `latestGrowthLog` relationship uses Laravel's `HasOne` + `latestOfMany()` — a single record, not the full history:

```php
// Member.php
public function latestGrowthLog(): HasOne
{
    return $this->hasOne(GrowthLog::class)->latestOfMany();
}

// MemberController.php — index
$query = Member::with(['group', 'latestGrowthLog'])->latest();
```

This adds ~1 query to the list load but only returns one log per member, keeping the payload small.

## Frontend Implementation

### 1. Update TypeScript types

Add the lightweight field to the list-level type:

```typescript
export interface Member {
  // ... existing fields
  latest_growth_log: GrowthLog | null  // from index endpoint
  growth_logs: GrowthLog[]             // from show endpoint (detail modal)
}
```

### 2. Create the detail modal component

Use native `<dialog>` (matches the project's ConfirmDialog pattern):

```tsx
export function MemberDetailModal({ member, onClose, onEdit }) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => { dialogRef.current?.showModal() }, [])

  function handleClose() {
    dialogRef.current?.close()
    onClose()
  }

  return (
    <dialog ref={dialogRef} onClose={handleClose}
      aria-label={`${member.name} details`}
      className="rounded-xl border border-surface-border bg-bg p-0 shadow-card backdrop:bg-ink/30 max-w-[480px] w-full m-auto">
      <div className="px-6 py-5">
        {/* Header: name + badges */}
        {/* Contact: phone, email, group */}
        {/* Notes (conditional) */}
        {/* Growth History: reuse existing GrowthHistory component */}
        {/* Footer: Close + Edit buttons */}
      </div>
    </dialog>
  )
}
```

Key design choices:
- **`p-0` on dialog, `px-6 py-5` on inner div** — `<dialog>` has default padding; reset it so your inner div controls spacing
- **Reuse existing timeline components** — `GrowthHistory` is already built; just feed it the full `growth_logs`
- **"Edit" button transitions to edit mode** — closes modal, opens form with the same member data (no re-fetch needed since `viewing` state already has full data)

### 3. Wire into the page

Add `viewing` / `showDetail` state alongside existing `editing` / `showForm`:

```tsx
const [viewing, setViewing] = useState<Member | null>(null)
const [showDetail, setShowDetail] = useState(false)

// Fetch full data when user clicks member name
async function startViewing(m: Member) {
  const full = await fetchMember(token, m.id)  // show endpoint with deep eager loads
  setViewing(full)
  setShowDetail(true)
}

// Transition from detail → edit (data is already loaded)
function handleDetailToEdit() {
  setEditing(viewing)
  setShowDetail(false)
  setShowForm(true)
}
```

Make member names clickable:

```tsx
// Desktop table
<button onClick={() => startViewing(m)} className="text-ink hover:text-primary ...">
  {m.name}
</button>

// Mobile card — same pattern
```

Render the modal:

```tsx
{showDetail && viewing && (
  <MemberDetailModal
    member={viewing}
    onClose={() => { setViewing(null); setShowDetail(false) }}
    onEdit={handleDetailToEdit}
  />
)}
```

### 4. Inline last-transition hints on list rows

Show the latest transition as a compact one-line hint under the Stage badge:

```tsx
{m.latest_growth_log && (
  <div className="mt-1 flex items-center gap-1 text-[11px] text-muted">
    {m.latest_growth_log.old_stage && (
      <span className={`rounded-full px-1.5 py-0.5 font-medium ${STAGES[log.old_stage].bg} ${STAGES[log.old_stage].text}`}>
        {STAGES[log.old_stage].label}
      </span>
    )}
    <span>→</span>
    <span className={`rounded-full px-1.5 py-0.5 font-medium ${STAGES[log.new_stage].bg} ${STAGES[log.new_stage].text}`}>
      {STAGES[log.new_stage].label}
    </span>
    {m.latest_growth_log.notes && (
      <span className="truncate max-w-[120px]">{m.latest_growth_log.notes}</span>
    )}
  </div>
)}
```

## Design Principles

- **People over data** (from PRODUCT.md) — clicking a name to see their profile foregrounds the person, not just the record
- **No extra page** — modal keeps the list visible; user doesn't lose their search/filter context
- **Lightweight list, heavy detail** — `latestOfMany()` gives quick hints without bloating the index payload; full data loads only when the user asks for it
- **Seamless edit transition** — "Edit" button in modal reuses the already-loaded full member data, so there's no second fetch

## Form Modals (Edit/Create in `<dialog>`)

The same `<dialog>` + `showModal()` pattern works for edit/create forms. Instead of inline panels above the list, wrap forms in a modal:

### FormModal wrapper component

```tsx
export function FormModal({ title, onClose, children }: {
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => { dialogRef.current?.showModal() }, [])

  function handleClose() {
    dialogRef.current?.close()
    onClose()
  }

  return (
    <dialog ref={dialogRef} onClose={handleClose} aria-label={title}
      className="rounded-xl border border-surface-border bg-bg p-0 shadow-card backdrop:bg-ink/30 max-w-[480px] w-full m-auto">
      {/* Header with title + X close button */}
      <div className="px-6 py-4 flex items-center justify-between border-b border-surface-divider">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        <button onClick={handleClose} className="rounded-lg p-1.5 text-muted hover:text-ink hover:bg-surface-hover ...">
          <X size={18} strokeWidth={1.5} />
        </button>
      </div>
      {/* Scrollable content — form + optional growth history */}
      <div className="px-6 py-4 max-h-[85vh] overflow-y-auto">
        {children}
      </div>
    </dialog>
  )
}
```

Key choices:
- **`p-0` on dialog** — reset default padding so inner div controls spacing
- **`border-b` header** — separates title bar from scrollable content
- **`max-h-[85vh] overflow-y-auto`** — forms + growth history can be long; content scrolls within the dialog
- **Conditionally render** — `{showForm && <FormModal>...}` ensures fresh mount each time (form state resets naturally since MemberForm/GroupForm initialize from props)

### Usage in page

```tsx
{showForm && (
  <FormModal title={editing ? 'Edit Member' : 'New Member'} onClose={() => { setShowForm(false); setEditing(null) }}>
    <MemberForm ... />
    {editing?.growth_logs?.length > 0 && (
      <div className="mt-5 pt-4 border-t border-surface-divider">
        <GrowthHistory logs={editing.growth_logs} />
      </div>
    )}
  </FormModal>
)}
```

The `onClose` handler resets both `showForm` and `editing`, which unmounts the modal and resets form state.

## Gotchas

### 1. Laravel `$request->validate()` silently strips unvalidated keys

If you reference `$validated['some_field']` after `$request->validate(...)`, but `some_field` is **not listed in the validation rules array**, it will be **silently absent** from `$validated` — never `null`, just missing entirely. `$validated['growth_stage_note'] ?? null` then always resolves to `null`.

This is the #1 cause of "why are my GrowthLog notes always null?" — the `growth_stage_note` field was read from `$validated` but never added to the rules, so `validate()` filtered it out before it could reach the GrowthLog creation code.

**Fix:** Always include every key you intend to read from `$validated` in the validation rules, even if it's just `'nullable'`:

```php
$validated = $request->validate([
    // ... other fields
    'growth_stage_note' => ['nullable', 'string'],  // ← must be here to pass through
    'notes' => ['nullable', 'string'],
]);

// Now $validated['growth_stage_note'] actually exists (or is null)
GrowthLog::create([
    'notes' => $validated['growth_stage_note'] ?? null,
    // ...
]);
```

### 2. Tailwind v4 `<dialog>` must have `m-auto` for centering

Tailwind v4's base/layer reset applies `margin: 0` to ALL elements (including `<dialog>`). This overrides the browser's default `margin: auto` that `<dialog>` relies on for centering when opened via `showModal()`. Without `m-auto`, the dialog renders at the top-left corner of the viewport.

**Fix:** Always add `m-auto` to any `<dialog>` className:

```tsx
// ❌ Top-left positioned
<dialog className="rounded-xl border border-surface-border bg-bg p-6 shadow-card backdrop:bg-ink/30">

// ✅ Properly centered
<dialog className="rounded-xl border border-surface-border bg-bg p-6 shadow-card backdrop:bg-ink/30 m-auto">
```

This applies to both detail modals AND confirm dialogs — any `<dialog>` in a Tailwind v4 project.
