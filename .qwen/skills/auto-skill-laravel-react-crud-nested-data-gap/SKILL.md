---
name: laravel-react-crud-nested-data-gap
description: Diagnose and fix missing nested relationship data in Laravel + React CRUD apps where the edit form needs deeper relationships not loaded by the list endpoint.
source: auto-skill
extracted_at: '2026-06-18T02:55:17.544Z'
---

# Laravel + React CRUD: Missing Nested Relationship Data in Edit Forms

When a React CRUD page sets the `editing` state from list data (fetched via an index endpoint), any nested relationships not eager-loaded in that endpoint will be absent. Components that conditionally render based on those relationships (e.g. `editing?.growth_logs?.length > 0`) silently show nothing — no error, no empty state, just missing UI.

## Symptoms

- A timeline, history log, nested detail, or sub-component appears empty or absent when editing a record, even though the data exists in the database
- The condition `editing?.related_data && editing.related_data.length > 0` never evaluates true
- The show/detail endpoint (when tested directly) returns the full data correctly
- No TypeScript or runtime errors — the data key is simply `undefined` or an empty array

## Root Cause

The Laravel `index` endpoint eager-loads only basic relationships (e.g. `with('group')`), while the `show` endpoint loads deeper nesting (e.g. `with(['group', 'growthLogs.changedBy'])`). When the frontend sets `editing = memberFromList`, the member object lacks the nested relationship, so the UI condition fails silently.

## Diagnosis Steps

1. **Check the backend index endpoint**: Look at `with()` in the controller's `index()` method. Is the nested relationship included?
2. **Check the backend show endpoint**: Look at `with()` in `show()`. Is it loading more relationships than `index()`?
3. **Check the frontend edit flow**: When the user clicks "Edit", does it set `editing` from the list data, or does it fetch a fresh detail from `show()`?
4. **Check the UI condition**: Does the component conditionally render based on a relationship key that may be missing from list data?

## Fix Options

### Option A: Eager-load in the index endpoint (simple, higher payload)

Add the missing relationships to the `index` eager-load:

```php
// Before
$query = Member::with('group')->latest();

// After
$query = Member::with(['group', 'growthLogs.changedBy'])->latest();
```

**Trade-off**: Every list item now carries its full nested data. Fine for small datasets (<200 records), but adds payload and query overhead for large lists.

### Option B: Fetch detail on demand (efficient, extra API call)

Keep the index endpoint lean. When entering edit mode, call the `show` endpoint:

```typescript
async function handleEdit(m: Member) {
  const fullMember = await fetchMember(token, m.id) // loads nested relationships
  setEditing(fullMember)
  setShowForm(true)
}
```

**Trade-off**: Requires an extra network request per edit action. Better for large datasets where nested data is heavy.

### Option C: Hybrid — use index data, refresh after save

Load nested data in the index (Option A), but also update the editing state after save using the response data from `update()`, which already includes full relationships:

```typescript
if (editing) {
  const updated = await updateMember(token, editing.id, payload)
  setEditing(updated) // fresh data with nested relationships
  // Keep the edit panel open so user sees the update
} else {
  await createMember(token, payload)
  setShowForm(false)
  setEditing(null)
}
```

**Benefit**: After saving, the user immediately sees the result (e.g. a newly created growth log entry) without closing and re-opening the form.

## When to Use Which

- **Small app, <200 records**: Option A or C — simplicity wins, payload overhead is negligible
- **Medium app, 200-1000 records**: Option C with pagination — list stays manageable, refresh after save
- **Large app, >1000 records**: Option B — keep the index lean, fetch detail only when needed

## Laravel Relationship Serialization Note

Laravel's `BelongsTo` relationships serialize using the snake_case method name, not the FK column. A `changedBy()` relationship appears in JSON as `changed_by`, replacing the integer FK field with the full related model. In TypeScript, define this as the full object type:

```typescript
// Don't use separate fields for FK + relationship
interface GrowthLog {
  changed_by: User | null  // This is the full User object when eager-loaded
  // NOT: changed_by_id: number | null AND changed_by_user: User | null
}
```

When the relationship is NOT eager-loaded, `changed_by` returns as the raw integer FK. When eager-loaded, it returns the full User object. TypeScript can't distinguish — define it as `User | null` and ensure you always eager-load when the UI needs the nested data.
