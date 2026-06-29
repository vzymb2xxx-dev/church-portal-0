# Church Portal — Enhancement Plan (Revised)

> Ponytail ultra revision of the original offline-first PWA plan.
> Kept: giving-records approval workflow, PWA service worker, polling.
> Killed: Dexie, Zustand, TanStack Query, shadcn/ui, role rename, version/device_id/submitted_by, SyncController, entry abstraction.

---

## What survived the ladder

| Original proposal | Verdict | Why |
|---|---|---|
| Approval workflow (giving records) | ✅ Keep | Financial accountability is real church governance |
| `vite-plugin-pwa` | ✅ Keep | Static asset caching for a mobile app — 1 dep, 1 config block |
| 30s polling | ✅ Keep | `setInterval` + `fetch`. 5 lines, zero deps |
| Sanctum token offline | ✅ Already done | Token is in `localStorage` |
| Dexie.js + sync queue | ❌ YAGNI | ~200 records = 20KB full refetch. Add when field workers have no signal |
| Zustand | ❌ YAGNI | `useState` + outlet context works. Add when state passes through >3 levels |
| TanStack Query | ❌ YAGNI | No cache invalidation problem. Add when cache-miss latency is measured |
| shadcn/ui | ❌ YAGNI | `lib/ui.tsx` has working components. Add when they can't meet a requirement |
| Role rename (`admin/pastor/finance_head`) | ❌ YAGNI | Current 5 roles express all permissions. Touches 12 locations for nothing |
| `version` column | ❌ YAGNI | `where('status','pending')->firstOrFail()` handles the race |
| `device_id` column | ❌ YAGNI | 3 phones. No consumer for this data |
| `submitted_by` column | ❌ Redundant | `recorded_by` FK already exists on `giving_records` |
| `synced_at` column | ❌ YAGNI | No sync layer to timestamp |
| SyncController | ❌ YAGNI | Full refetch < delta sync endpoint payload at this scale |
| EntryController (generic entries) | ❌ YAGNI | Only `giving_records` needs approval. Don't abstract one table |
| Reverb/WebSockets | ❌ YAGNI | 30s polling is instant enough for a church |
| `draft` status | ❌ YAGNI | No offline write queue → no draft state. `pending` is the entry point |
| Duplicate detection | ❌ YAGNI | Add when approvers report it as a problem |

---

## 1. Migration

```php
// 2024_01_01_000016_add_approval_to_giving_records.php

Schema::table('giving_records', function (Blueprint $table) {
    $table->string('status')->default('approved')->after('notes');
    $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete()->after('status');
    $table->timestamp('approved_at')->nullable()->after('approved_by');
    $table->text('rejection_reason')->nullable()->after('approved_at');
});

// ponytail: existing records are final — default 'approved'. New leader submissions start 'pending'.
```

---

## 2. Status Flow

```
pending → approved
        ↘
        rejected → (leader edits) → pending
```

- `leader`: creates `pending`, edits own `pending`/`rejected` only
- `finance_staff` / `head_pastor` / `super_admin`: approve/reject, or create `approved` directly
- `approved` is immutable — reject to edit

---

## 3. Backend — GivingRecordController

### Store

```php
public function store(Request $request)
{
    $data = $request->validate([
        'member_id'    => 'nullable|exists:members,id',
        'event_id'     => 'nullable|exists:events,id',
        'type'         => 'required|string',
        'amount'       => 'required|numeric|min:0',
        'currency_iso' => 'required|string|size:3',
        'given_at'     => 'required|date',
        'notes'        => 'nullable|string',
    ]);

    $user = $request->user();
    $autoApprove = $user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff']);

    $record = GivingRecord::create([
        ...$data,
        'recorded_by' => $user->id,
        'status'      => $autoApprove ? 'approved' : 'pending',
        'approved_by' => $autoApprove ? $user->id : null,
        'approved_at' => $autoApprove ? now() : null,
    ]);

    return response()->json($record, 201);
}
```

### Approve — race-safe, no version column

```php
// ponytail: where('status','pending')->firstOrFail() prevents double-approve — no version column needed
public function approve(GivingRecord $givingRecord)
{
    $record = GivingRecord::where('id', $givingRecord->id)
        ->where('status', 'pending')
        ->firstOrFail();

    $record->update([
        'status'      => 'approved',
        'approved_by' => auth()->id(),
        'approved_at' => now(),
    ]);

    return response()->json($record);
}
```

### Reject — reason required

```php
public function reject(Request $request, GivingRecord $givingRecord)
{
    $data = $request->validate(['rejection_reason' => 'required|string']);

    $record = GivingRecord::where('id', $givingRecord->id)
        ->where('status', 'pending')
        ->firstOrFail();

    $record->update([
        'status'           => 'rejected',
        'rejection_reason' => $data['rejection_reason'],
    ]);

    return response()->json($record);
}
```

### Index — query scoping

```php
public function index(Request $request)
{
    $query = GivingRecord::with(['member', 'event']);
    $user = $request->user();

    if ($user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff'])) {
        $query->when($request->status, fn($q, $s) => $q->where('status', $s));
    } else {
        // ponytail: leaders see own pending/rejected + all approved — no separate "mine" endpoint
        $query->where(function ($q) use ($user) {
            $q->where('status', 'approved')
              ->orWhere(function ($q2) use ($user) {
                  $q2->where('recorded_by', $user->id)
                      ->whereIn('status', ['pending', 'rejected']);
              });
        });
    }

    return $query->orderByDesc('given_at')->paginate(50);
}
```

### Update — only own pending/rejected

```php
public function update(Request $request, GivingRecord $givingRecord)
{
    $user = $request->user();

    if (!$user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff'])) {
        abort_unless(
            $givingRecord->recorded_by === $user->id
                && in_array($givingRecord->status, ['pending', 'rejected']),
            403
        );
        // editing resets to pending
        $givingRecord->status = 'pending';
        $givingRecord->rejection_reason = null;
    }

    $data = $request->validate([/* same fields as store */]);
    $givingRecord->update($data);
    return response()->json($givingRecord);
}
```

### Routes

```php
// Add to existing giving-records block in routes/api.php
Route::patch('/giving-records/{givingRecord}/approve', [GivingRecordController::class, 'approve'])
    ->middleware('role:super_admin,head_pastor,finance_staff');
Route::patch('/giving-records/{givingRecord}/reject', [GivingRecordController::class, 'reject'])
    ->middleware('role:super_admin,head_pastor,finance_staff');
```

---

## 4. PWA — vite-plugin-pwa

### Install

```bash
cd frontend && npm install vite-plugin-pwa --save-dev
```

### Config

```ts
// vite.config.ts — add VitePWA plugin
import { VitePWA } from 'vite-plugin-pwa'

VitePWA({
  registerType: 'autoUpdate',
  manifest: {
    name: 'Church Portal',
    short_name: 'Church',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#7B4E2E',
    icons: [{ src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
  },
  workbox: {
    globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
    // ponytail: network-first for API — stale cache only when actually offline
    runtimeCaching: [{
      urlPattern: /\/api\//,
      handler: 'NetworkFirst',
      options: { cacheName: 'api-cache', networkTimeoutSeconds: 5, expiration: { maxEntries: 50 } },
    }],
  },
})
```

Delete the hand-written `public/manifest.json` — the plugin generates it.

### Offline behavior

- Static assets: cache-first (Workbox default)
- API: network-first, 5s timeout, falls back to cached response
- Forms: submit normally. If offline, fetch fails → existing error banner shows. No queue.
- Add offline queue when: field workers report they can't submit because of no signal

---

## 5. Polling

```ts
// frontend/src/hooks/usePolling.ts
// ponytail: setInterval + ref — no TanStack Query for 1 endpoint

import { useEffect, useRef } from 'react'

export function usePolling(callback: () => void, enabled: boolean, intervalMs = 30_000) {
  const saved = useRef(callback)
  useEffect(() => { saved.current = callback }, [callback])
  useEffect(() => {
    if (!enabled) return
    const id = setInterval(() => saved.current(), intervalMs)
    return () => clearInterval(id)
  }, [enabled, intervalMs])
}
```

Usage: poll `/api/giving-records?status=pending` when user is an approver.
Refresh pending count badge. Stops when tab hidden (optional `document.visibilityState`).

---

## 6. Frontend — api.ts

```ts
export type GivingStatus = 'pending' | 'approved' | 'rejected'

// Add to GivingRecord interface:
//   status: GivingStatus
//   approved_by: number | null
//   approved_at: string | null
//   rejection_reason: string | null

export async function approveGivingRecord(token: string, id: number): Promise<GivingRecord> {
  return request<GivingRecord>(`/api/giving-records/${id}/approve`, {
    method: 'PATCH', headers: headers(token),
  })
}

export async function rejectGivingRecord(token: string, id: number, reason: string): Promise<GivingRecord> {
  return request<GivingRecord>(`/api/giving-records/${id}/reject`, {
    method: 'PATCH', headers: headers(token), body: JSON.stringify({ rejection_reason: reason }),
  })
}
```

---

## 7. Frontend — Giving Page

- Status filter dropdown (`all` / `pending` / `approved` / `rejected`) — reuse existing filter badge pattern
- Approvers see Approve / Reject buttons on `pending` rows
- Reject opens existing `ConfirmDialog` with required reason textarea
- Rejected rows show rejection reason inline
- Pending count badge in nav (via polling)

---

## 8. Implementation Order

1. Migration — 4 columns on `giving_records`
2. Backend — approve/reject endpoints, index scoping, update guard
3. Frontend types + API functions
4. Giving page — status filter, approve/reject UI, rejection dialog
5. PWA — install plugin, configure Workbox, delete old manifest
6. Polling — hook + pending badge

---

## Cut: add when

| Cut | Add when |
|---|---|
| Dexie / IndexedDB | Offline form submission proven necessary (field workers, no signal) |
| Zustand | State passes through >3 component levels |
| TanStack Query | Cache-miss latency measured, or >5 endpoints need background refresh |
| shadcn/ui | Existing `lib/ui.tsx` can't meet an a11y/UX requirement |
| Role rename | A permission can't be expressed with current 5 roles |
| `version` column | Optimistic locking needed beyond the approval gate |
| `device_id` | Device-level audit required by incident |
| SyncController | Full refetch payload > 500KB |
| Reverb | Real-time push to approvers requested |
| Duplicate detection | Approvers report duplicate submissions as a problem |
