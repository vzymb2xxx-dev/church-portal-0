---
name: laravel-react-date-serialization
description: Diagnose and fix "Invalid Date" display in Laravel + React apps caused by mismatch between backend date serialization format and frontend fmtDate parsing assumptions.
source: auto-skill
extracted_at: '2026-06-22T12:00:00.000Z'
---

# Laravel + React: Invalid Date from Serialization Mismatch

## Symptoms

- Date columns show "Invalid Date" in the list/table UI
- Works locally or in some environments, breaks in others
- No TypeScript or runtime errors — the string just silently produces an invalid `new Date()` result

## Root Cause

Laravel's `date` cast (`protected $casts = ['given_at' => 'date']`) serializes via Carbon. The output format depends on Laravel version and serialization settings:

- **Laravel 7+** (default): serializes as `YYYY-MM-DDT00:00:00.000000Z` (full ISO datetime)
- **Custom `serializeDateFormat`**: may produce just `YYYY-MM-DD` or any other format

If the frontend `fmtDate()` function assumes the backend always sends a date-only string (`2025-06-22`) and blindly appends `T00:00:00`, it produces `2025-06-22T00:00:00.000000ZT00:00:00` — which `new Date()` parses as `Invalid Date`.

## Diagnosis

1. Open the API response in browser DevTools (Network tab → response JSON)
2. Check what format `given_at` / date fields come back as — does it contain `T` already?
3. Check the frontend `fmtDate()` function — does it append `T00:00:00` unconditionally?

## Fix

Make `fmtDate` handle both date-only (`YYYY-MM-DD`) and full datetime (`YYYY-MM-DDT...`) strings:

```typescript
export function fmtDate(iso: string | null | undefined) {
  if (!iso) return '—'
  const d = new Date(iso.includes('T') ? iso : iso + 'T00:00:00')
  return isNaN(d.getTime()) ? '—' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}
```

Key changes:
- Accept `string | null | undefined` — null/undefined dates show `—` instead of crashing
- Check `iso.includes('T')` — if already a datetime, parse directly; if date-only, append time
- `isNaN(d.getTime())` — guard against truly unparseable strings, show `—` gracefully

## Prevention

When creating new CRUD modules:
- Always use the safe `fmtDate` pattern above (not `new Date(iso + 'T00:00:00')`)
- Define TypeScript interfaces with `given_at: string` (not `Date`) — the raw serialization format varies, let fmtDate handle it
- If you control the backend, set a consistent serialization format in `AppServiceProvider`:

```php
// Force date-only serialization across all models
Carbon::setToStringFormat('Y-m-d');
```

But the frontend guard is still needed — other environments or API consumers may send different formats.
