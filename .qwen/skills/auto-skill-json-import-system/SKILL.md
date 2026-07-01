---
name: json-import-system
description: Add a generic JSON bulk-import + export system across all CRUD list pages in a Laravel+React app — one endpoint handles all resources via a model map, DB constraints validate FKs, auth fields auto-injected per resource, export strips nested objects for round-trip-safe re-import.
source: auto-skill
extracted_at: '2026-07-01T00:00:00.000Z'
---

# JSON Import System for Laravel + React CRUD App

## When to use

User wants to bulk-import data (CSV or JSON) into existing CRUD list pages. The challenge is always foreign keys — how does row "group_id: 5" resolve? This skill covers the laziest approach that works.

## Key decision: FK strategy

Before building, ask the user which FK strategy they want:

| Strategy | Complexity | UX |
|----------|-----------|-----|
| **ID-based** (recommended) | ~40 lines backend, 1 endpoint | User looks up IDs from list pages. DB FK constraints catch bad IDs. |
| Name-based resolution | ~120 lines, per-resource FK map | CSV uses human-readable names ("group_name: Young Adults"). Backend resolves names→IDs. Handles duplicates, missing lookups. |
| Hybrid | ~150 lines | Accept either column. Most flexible, most code. |

Also ask format: JSON-only (recommended, native to API), CSV-only (needs parse layer), or both.

This skill documents the **ID-based + JSON-only** path — the ponytail choice.

## Architecture

**One generic endpoint** handles all resources via a `resource → model` map. No per-resource import controllers. The URL pattern is `POST /api/import/{resource}` with body `{"rows": [...]}`.

**FK validation is delegated to DB constraints.** When `Member::create(['group_id' => 999])` hits a non-existent group_id, the DB throws, the per-row `try/catch` catches it, and the error is reported back with the row number. No manual FK validation code needed.

**Auth-dependent fields are auto-injected** per resource — the user doesn't need to include them in the JSON:
- `created_by` on events, prayer-requests
- `recorded_by` on giving-records
- `status` / `approved_by` / `approved_at` on giving-records (auto-approve if user has approver role)

## Procedure

### 1. Backend: ImportController

Create `backend/app/Http/Controllers/ImportController.php`:

```php
class ImportController extends Controller
{
    private const RESOURCES = [
        'members'         => Member::class,
        'groups'          => Group::class,
        'events'          => Event::class,
        'giving-records'  => GivingRecord::class,
        'prayer-requests' => PrayerRequest::class,
        'households'      => Household::class,
        'ministries'      => Ministry::class,
        'lessons'         => Lesson::class,
    ];

    public function import(Request $request, string $resource): JsonResponse
    {
        if (! isset(self::RESOURCES[$resource])) {
            return response()->json(['message' => "Unknown resource: {$resource}"], 404);
        }

        $rows = $request->input('rows', []);
        if (! is_array($rows) || $rows === []) {
            return response()->json(['message' => 'rows must be a non-empty array'], 422);
        }

        $model = self::RESOURCES[$resource];
        $user = $request->user();
        $userId = $user->id;

        $imported = 0;
        $errors = [];

        foreach ($rows as $i => $row) {
            try {
                $row = $this->injectAuthFields($resource, $row, $user, $userId);
                $model::create($row);
                $imported++;
            } catch (\Throwable $e) {
                $errors[] = ['row' => $i + 1, 'error' => $e->getMessage()];
            }
        }

        return response()->json(['imported' => $imported, 'errors' => $errors]);
    }

    // ponytail: auto-inject auth-dependent fields per resource — no manual entry needed
    private function injectAuthFields(string $resource, array $row, $user, int $userId): array
    {
        if ($resource === 'events') {
            $row['created_by'] = $userId;
        }
        if ($resource === 'prayer-requests') {
            $row['created_by'] = $userId;
        }
        if ($resource === 'giving-records') {
            $row['recorded_by'] = $userId;
            $autoApprove = $user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff']);
            $row['status'] = $autoApprove ? 'approved' : 'pending';
            if ($autoApprove) {
                $row['approved_by'] = $userId;
                $row['approved_at'] = now();
            }
        }
        return $row;
    }
}
```

**Why per-row try/catch, not a transaction:** A single bad row in a transaction would roll back ALL rows. Per-row catch lets good rows succeed and reports which rows failed with row numbers. The tradeoff: no atomicity. If the user needs all-or-nothing, wrap in `DB::transaction` and remove the try/catch.

**Why `Model::create()` not `$request->validate()`:** The store controllers have validation rules, but re-running them per row in a loop is expensive and couples import to controller internals. `Model::create()` hits DB constraints directly — if the FK doesn't exist or a required column is missing, the DB rejects it. The model's `$fillable` array prevents mass-assignment of fields the user shouldn't set.

### 2. Backend: Route

In `backend/routes/api.php`, inside the `auth:sanctum` group:

```php
Route::post('/import/{resource}', [ImportController::class, 'import']);
```

Place it early in the group (before `apiResource` routes) since it's a catch-all pattern.

### 3. Frontend: API function + type

In `frontend/src/lib/api.ts`, before `TOKEN_KEY`:

```typescript
export interface ImportResult {
  imported: number
  errors: Array<{ row: number; error: string }>
}

export async function importData(token: string, resource: string, rows: Record<string, unknown>[]): Promise<ImportResult> {
  return request<ImportResult>(`/api/import/${resource}`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({ rows }),
  })
}
```

### 4. Frontend: ImportButton component

In `frontend/src/lib/ui.tsx` (shared UI library), add `Upload` and `Loader2` to the lucide-react import, add `importData` to the api import, then add:

```tsx
export function ImportButton({ token, resource, onDone, toast }: {
  token: string
  resource: string
  onDone: () => void
  toast: (message: string) => void
}) {
  const [loading, setLoading] = useState(false)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setLoading(true)
    try {
      const rows = JSON.parse(await file.text())
      if (!Array.isArray(rows)) throw new Error('JSON must be an array of objects')
      const result = await importData(token, resource, rows)
      toast(`Imported ${result.imported} record${result.imported === 1 ? '' : 's'}`)
      if (result.errors.length > 0) {
        toast(`${result.errors.length} row${result.errors.length === 1 ? '' : 's'} failed — check console for details`)
        console.error('Import errors:', result.errors)
      }
      onDone()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Import failed')
    } finally {
      setLoading(false)
      e.target.value = ''  // reset so same file can be re-imported
    }
  }

  return (
    <label className="inline-flex items-center gap-1.5 rounded-lg border border-input-border bg-bg px-4 py-2 text-sm font-medium text-ink hover:bg-input-border/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring cursor-pointer">
      {loading ? <Loader2 size={18} strokeWidth={1.5} className="animate-spin" /> : <Upload size={18} strokeWidth={1.5} />}
      {loading ? 'Importing…' : 'Import JSON'}
      <input type="file" accept=".json" className="hidden" onChange={handleFile} disabled={loading} />
    </label>
  )
}
```

**Key detail:** `e.target.value = ''` in `finally` resets the file input so the same file can be selected again after fixing errors. Without this, the browser won't fire `onChange` for the same filename.

### 5. Frontend: Add to each list page

In every page component that has a list + "Add" button toolbar:

1. Add `ImportButton` to the `import { ... } from '../lib/ui'` line
2. Wrap the existing "Add X" button in a `<div className="flex items-center gap-2">` with `<ImportButton>` beside it:

```tsx
<div className="flex items-center justify-between">
  <h1 className="text-xl font-semibold text-ink">Members</h1>
  <div className="flex items-center gap-2">
    <ImportButton token={token} resource="members" onDone={load} toast={toast} />
    <button onClick={() => { setEditing(null); setShowForm(true) }} ...>Add Member</button>
  </div>
</div>
```

The `resource` string must match the key in ImportController's `RESOURCES` map. The `onDone` callback is the page's `load` function (all pages already have `const load = useCallback(...)`). The `toast` comes from the page's existing `useToast()` hook.

### Pages that get the button

Every page with a list + "Add" button toolbar. In this project: MembersPage, GroupsPage, EventsPage, GivingPage, PrayerRequestsPage, HouseholdsPage, MinistriesPage. Skip: Dashboard (no list), HierarchyPage (read-only tree), DiscipleshipPage (matrix grid, not a list), SettingsPage (key-value, not a list).

## Expected JSON format

An array of objects matching the model's `$fillable` fields. FK columns use numeric IDs:

```json
[
  { "name": "John Smith", "phone": "555-0100", "status": "member", "growth_stage": "growing", "group_id": 3 },
  { "name": "Jane Doe", "phone": "555-0101", "status": "visitor", "growth_stage": "new", "group_id": null }
]
```

Users find IDs by looking at the list page (API returns `id` on every record). Nullable FKs can be omitted or set to `null`.

## Export: round-trip-safe JSON download

### Why export is almost free

No backend needed. Each list page already fetches all data (e.g., `fetchMembers`, `fetchGroups`). Export = take that array, `JSON.stringify`, download as a file. ~25 lines, frontend-only.

### The round-trip problem

The list endpoints return **enriched payloads** with nested objects (e.g., `member.group = {id, name}`, `group.coordinator = {id, name, ...}`, `group.members = [...]`). If you export this raw and re-import, `Model::create(['group' => {...}])` throws because `group` isn't a fillable column.

**Solution:** Strip nested objects/arrays client-side before download — keep only scalar values and `null`. The output contains only flat fields (`id`, `name`, `group_id`, etc.), which is exactly what `Model::create()` accepts.

### ExportButton component

In `frontend/src/lib/ui.tsx`, add `Download` to the lucide-react import, then add:

```tsx
// ponytail: strips nested objects/arrays so output is flat fillable fields — round-trip safe with ImportButton
export function ExportButton({ data, filename, disabled }: {
  data: object[]
  filename: string
  disabled?: boolean
}) {
  function handleExport() {
    const flat = data.map(row =>
      Object.fromEntries(
        Object.entries(row as Record<string, unknown>)
          .filter(([, v]) => v === null || typeof v !== 'object')
      )
    )
    const blob = new Blob([JSON.stringify(flat, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <button onClick={handleExport} disabled={disabled || data.length === 0} className="inline-flex items-center gap-1.5 rounded-lg border border-input-border bg-bg px-4 py-2 text-sm font-medium text-ink hover:bg-input-border/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-50 disabled:cursor-not-allowed">
      <Download size={18} strokeWidth={1.5} />
      Export JSON
    </button>
  )
}
```

**Key detail:** The `filter(([, v]) => v === null || typeof v !== 'object')` line is the entire round-trip safety mechanism. It keeps scalars (string, number, boolean) and `null`, drops arrays and nested objects. One line, no per-model field lists needed.

**Why `URL.revokeObjectURL` matters:** Without it, each export leaks a blob URL. On repeated exports this accumulates memory. The cleanup is one line, always include it.

### Add ExportButton to each list page

In every page that already has `ImportButton`:

1. Add `ExportButton` to the `import { ... } from '../lib/ui'` line
2. Place `<ExportButton>` before `<ImportButton>` in the button group:

```tsx
<div className="flex items-center gap-2">
  <ExportButton data={members} filename="members.json" />
  <ImportButton token={token} resource="members" onDone={load} toast={toast} />
  <button ...>Add Member</button>
</div>
```

The `data` prop is the page's already-fetched state variable (e.g., `members`, `groups`, `events`). The button auto-disables when `data.length === 0`.

### Round-trip flow

1. Click **Export JSON** on Members page → downloads `members.json` with flat fields
2. Edit the file in any text editor (change names, add rows, update `group_id` values)
3. Click **Import JSON** on any list page → creates new records

**Re-import always creates new rows**, never updates. The `id`, `created_at`, `updated_at` fields in the exported JSON are not in any model's `$fillable` array, so Eloquent silently drops them and the DB auto-generates new ones. This is by design — no upsert logic needed, no accidental overwrites.

## What NOT to add (YAGNI)

- **No CSV parser.** JSON is native to the API. CSV adds a parse layer (quote handling, encoding). If users need CSV later, add `file.text()` → split → map to objects in `ImportButton` (~10 lines). Don't pre-build it.
- **No name→ID resolution.** IDs are simpler and the list pages already show them. Name resolution adds a per-resource FK map, duplicate-name handling, and "not found" edge cases. Add when users complain about looking up IDs.
- **No export/template button.** `GET /api/members` + save response as JSON = template. Don't build a separate export endpoint.
- **No dedup logic.** No natural unique key exists across all resources. Dedup requires per-resource business rules (match on name+phone? email? name+date?). Skip until a specific dedup need is stated.
- **No per-resource import controllers.** The generic endpoint handles all resources via the map. Adding a new resource = adding one line to the `RESOURCES` array.
- **No progress bar.** For the scale of this app (50-200 rows per import), the request completes in <1 second. A progress bar adds UI complexity for a non-existent latency problem.

## Upgrade path

- **Users want CSV:** Add a format detection in `ImportButton` — if `.csv`, split lines and parse (native JS, no library needed for simple cases). Or: accept Excel-pasted text in a textarea.
- **Users want name-based FKs:** Add a `resolveFks` method to ImportController that maps `group_name` → `group_id` via `Group::where('name', $name)->value('id')`. Per-resource FK column map needed.
- **Large imports (>1000 rows):** Switch to a queued job with a progress polling endpoint. The current synchronous approach works fine for typical church portal scale.
- **Need atomicity:** Wrap the loop in `DB::transaction` and remove the try/catch — all rows succeed or none do.
