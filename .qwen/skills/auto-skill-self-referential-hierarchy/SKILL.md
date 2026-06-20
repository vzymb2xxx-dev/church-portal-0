---
name: self-referential-hierarchy
description: Add a self-referential leader/upline hierarchy to a Laravel model (leader_id FK to same table, BelongsTo + HasMany, SearchableSelect form field, self-reference prevention, detail modal + table column display).
source: auto-skill
extracted_at: '2026-06-20T10:02:22.467Z'
---

# Self-referential hierarchy (leader/upline pattern)

Adds a `leader_id` nullable self-referential FK to an existing model so each record can point to a "parent" record in the same table. This enables "who's under me?" queries and hierarchical relationships without a separate table.

## When to use

- Member → Leader (discipleship upline)
- Organization → Parent org (branch hierarchy)
- Any domain where a record belongs to another record of the same type

## Steps

### 1. Migration

Create a migration adding `leader_id` (nullable, unsignedBigInteger) with a self-referential FK:

```php
Schema::table('members', function (Blueprint $table) {
    $table->unsignedBigInteger('leader_id')->nullable()->after('group_id');
    $table->foreign('leader_id')->references('id')->on('members')->nullOnDelete();
});
```

Down: drop foreign key, then drop column.

### 2. Model relationships

Add `leader_id` to `$fillable`, then two relationships:

```php
public function leader(): BelongsTo
{
    return $this->belongsTo(Member::class, 'leader_id');
}

public function disciples(): HasMany
{
    return $this->hasMany(Member::class, 'leader_id');
}
```

### 3. Controller

- **Eager-load**: Add `'leader'` to all `with()` calls (index, show, store response). Add `'disciples'` on show/update responses (not index — too heavy for lists).
- **Store validation**: `'leader_id' => ['nullable', 'exists:members,id']`
- **Update validation**: `'leader_id' => ['nullable', 'exists:members,id', function ($attr, $val, $fail) use ($member) { if ((int) $val === $member->id) $fail('A member cannot be their own leader.'); }]`

### 4. Frontend API types

Add to the interface:
- `leader_id: number | null` (primitive)
- `leader: Pick<Member, 'id' | 'name'> | null` (eager-loaded relation)
- `disciples: Pick<Member, 'id' | 'name'>[]` (eager-loaded on show only)

Add `leader_id?: number | null` to the payload interface.

### 5. MemberForm

Use the shared `SearchableSelect` component from `lib/ui.tsx`. Filter out the current record from the items list to prevent self-selection:

```tsx
<SearchableSelect
  items={members.filter(m => m.id !== member?.id).map(m => ({ id: m.id, name: m.name }))}
  value={form.leader_id}
  onChange={(id) => setForm({ ...form, leader_id: id })}
  label="Leader (Upline)"
  inputId="member-leader"
/>
```

Pass `members` array as a new prop to MemberForm (it already has `groups`).

### 6. Display

- **Detail modal**: Show leader name and disciples count + names under the contact section.
- **Desktop table**: Add a simple `<th>Leader</th>` column + `<td>` cell with `m.leader?.name ?? '—'` (no sort header — YAGNI unless requested).
- **Mobile card**: Add `{m.leader && <span>↑ {m.leader.name}</span>}` after the group name.

### 7. Run migration + verify

```bash
docker compose exec backend php artisan migrate
cd frontend && npx tsc --noEmit && npx vite build
```

## Ponytail notes

- No tree/org visualization yet — the data layer enables it later. Only build the tree when someone asks.
- `disciples` is only eager-loaded on `show` (detail), not on `index` (list). Lists would get N+1 heavy.
- Self-reference prevention is a custom closure rule on update only — store doesn't need it (no id yet).
- `nullOnDelete` on the FK: if a leader is deleted, their disciples' leader_id becomes null (they become unattached, not cascade-deleted).
