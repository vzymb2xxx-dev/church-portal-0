# Design Document

## Overview

The donation/giving feature adds a `/donate` page accessible to all authenticated users. It serves two distinct audiences:

1. **Donors (all roles)** — View payment QR codes and bank details, then optionally submit a donation record via a simple form.
2. **Finance staff** (super_admin, head_pastor, finance_staff) — View a paginated log of all donation-type giving records.

The feature reuses all existing infrastructure: the `giving_records` table, the `GivingRecord` API (CRUD + approve/reject), `GivingRecordPayload`/`GivingRecord` TypeScript types, `createGivingRecord` / `fetchGivingRecords` API functions, `DepartmentPage` layout, `canViewGiving()` permission helper, `useCurrency()` / `formatCurrency` from `ui.tsx`, and Tailwind design tokens from `index.css`. No new backend endpoints, models, or migrations are needed.

**Key constraint**: The existing `giving_records` schema has no `payment_method` column and no `donor_name` column. Both values are stored in the `notes` field as a structured prefix: `[Method: GCash] [Ref: TXN123] John Doe — original notes`. The `type` field is fixed to `"donation"`. Member linkage (`member_id`) remains `null` for this form since donors identify themselves by name rather than by member record lookup.

---

## Architecture

```
Browser
  └─ DonatePage (new React component)
       ├─ DonationInfoSection   — static QR codes + bank details (all roles)
       ├─ DonationFormSection   — submission form via createGivingRecord (all roles)
       └─ GivingLogSection      — paginated table via fetchGivingRecords (finance roles only)

nav.ts
  └─ Finance Department sub-section  ← add "/donate" item (all authenticated users)

App.tsx router
  └─ /donate  → lazy(DonatePage)
```

All data flows through the existing API layer in `lib/api.ts`. No new API functions are required. The `DonatePage` calls `createGivingRecord` for submissions and `fetchGivingRecords({ type: 'donation' })` for the log.

---

## Components and Interfaces

#### `DonatePage`

Top-level page component mounted at `/donate`. Consumes `{ token, user }` from `useOutletContext`. Uses `DepartmentPage` with two tabs: `"info"` (Donation Info + Form) and `"log"` (Giving Log, finance roles only). On small screens with a single visible tab, the tab bar renders the same way as other `DepartmentPage` usages.

```typescript
// src/pages/DonatePage.tsx
// Tab keys
type DonateTab = 'info' | 'log'
```

#### `DonationInfoSection`

Static display component. No props beyond dark-mode-aware CSS classes.

- Renders two `<figure>` elements: one for GCash QR, one for Maya QR.
  - `<img>` source points to `/qr-gcash.png` and `/qr-maya.png` in `frontend/public/`.
  - `onError` handler replaces the `<img>` with a text fallback showing the payment method name.
  - `alt` text: `"GCash QR Code"` / `"Maya QR Code"`.
  - Minimum rendered size: `200×200` CSS pixels via Tailwind (`min-w-[200px] min-h-[200px]`).
- Renders a bank transfer info block (static JSX, documented with a `// BANK_TRANSFER_INFO` comment marking the exact edit location).
- "Submit a Donation" `<button>` that calls `onOpenForm()` prop to open the donation form modal.

```typescript
interface DonationInfoSectionProps {
  onOpenForm: () => void
}
```

#### `DonationFormSection`

Rendered inside a `FormModal` (reuses existing component from `ui.tsx`). Controlled by a `showForm` boolean state in `DonatePage`.

Fields:

| Field | HTML element | Constraints |
|---|---|---|
| Amount | `<input type="number" step="0.01" min="0.01" max="999999999.99">` | Required, > 0 |
| Payment Method | `<select>` | GCash, Maya, Bank Transfer, Cash, Other |
| Donor Name | `<input type="text" maxLength={200}>` | Optional |
| Reference Number | `<input type="text" maxLength={100}>` | Optional |
| Notes | `<textarea maxLength={1000}>` | Optional |
| Date | `<input type="date">` | Required, max=today, min=365 days ago |

Currency display comes from `useCurrency()`. The `currency_iso` sent to the API is the user's active currency or `"PHP"` if absent/null.

The `notes` field value sent to the API is assembled by `buildNotesPayload()`, a pure helper:

```typescript
// ponytail: pack payment_method + ref_number + donor_name into notes
// because giving_records has no dedicated columns for these.
// Format: "[Method: GCash] [Ref: TXN123] John Doe — user notes"
function buildNotesPayload(
  method: string,
  refNumber: string,
  donorName: string,
  userNotes: string
): string
```

Status is set client-side before API call:
```typescript
const status = canViewGiving(user) ? 'approved' : 'pending'
```
The `status` field is not part of `GivingRecordPayload` in the current API layer — the backend's `GivingRecordController@store` sets it. So the frontend cannot directly control it via the existing payload. **Resolution**: The `GivingRecordPayload` interface and the backend `store` method need a `status` field added, OR the controller can infer status from the authenticated user's role (which it may already do). We check `GivingRecordController@store` — if it doesn't honour a `status` parameter, we add `status` to the payload and the backend validation to pass it through for privileged roles.

> **Design decision**: Add `status?: GivingStatus` to `GivingRecordPayload` and pass it when the user is a finance role. The backend already has the policy/auth layer; it can accept `status: 'approved'` from privileged users and default to `'pending'` otherwise. This avoids a separate approve-after-create round trip.

#### `GivingLogSection`

Finance-only. Fetches `fetchGivingRecords(token, { type: 'donation', page, per_page: '50' })` on mount and on page change.

Table columns: Date | Donor | Amount | Currency | Payment Method | Status

- **Donor**: parsed from the `notes` field using `parseDonorName()` — returns the name fragment or `"Anonymous"`.
- **Payment Method**: parsed from the `notes` field using `parsePaymentMethod()`.
- **Status**: uses the existing `STATUS_COLORS`/`STATUS_LABELS` tokens already defined in `GivingPage.tsx`. These can be extracted to a shared constant or duplicated (ponytail: duplicate is fine for two files).
- Pagination: server-side via `meta.last_page`. Client renders prev/next buttons.
- Empty state: uses `<TableEmpty>` from `ui.tsx`.
- Error state: uses `<ErrorBanner>` from `ui.tsx`.

```typescript
// Pure helpers — testable without DOM
function parseDonorName(notes: string | null): string   // returns name or "Anonymous"
function parsePaymentMethod(notes: string | null): string // returns method or "—"
```

---

## Data Models

No new database tables or migrations. All records go into the existing `giving_records` table.

#### `GivingRecordPayload` extension

```typescript
// lib/api.ts — add optional status field
export interface GivingRecordPayload {
  member_id?: number | null
  group_id?: number | null
  event_id?: number | null
  fund_id?: number | null
  type: 'tithe' | 'offering' | 'pledge' | 'donation' | 'others'
  amount: number
  currency_iso: string
  given_at: string
  notes?: string | null
  status?: GivingStatus          // NEW — passed by finance roles to pre-approve
}
```

#### Notes field encoding

Donation records created from this form use the `notes` column as a structured carrier:

```
[Method: {PaymentMethod}] [Ref: {ReferenceNumber}] {DonorName} — {UserNotes}
```

- If reference number is empty, the `[Ref: ...]` segment is omitted.
- If donor name is empty, the name segment is omitted.
- If user notes are empty, the ` — ` separator and notes are omitted.
- Examples:
  - `[Method: GCash] [Ref: TXN123456] Maria Santos — thank you`
  - `[Method: Cash]`
  - `[Method: Bank Transfer] Juan dela Cruz`

This encoding is parse-friendly with a simple regex and avoids breaking existing notes display in `GivingPage.tsx` (finance staff see the raw notes there, which remain human-readable).

#### Backend validation addition

`GivingRecordRequest::rules()` needs one new optional rule:

```php
'status' => ['sometimes', 'nullable', 'in:pending,approved,rejected'],
```

The controller must only honour `status` from privileged roles:

```php
// GivingRecordController@store — after existing logic
$status = 'pending'; // default
if ($request->filled('status') && in_array(auth()->user()->role, ['super_admin', 'head_pastor', 'finance_staff'])) {
    $status = $request->status;
}
```

#### Navigation

Add to `nav.ts` inside the Finance Department sub-section:

```typescript
{ path: '/donate', label: 'Donate', icon: Gift }
// No requiresPermission — visible to all authenticated users
```

#### Router

Add route in `App.tsx`:

```typescript
<Route path="/donate" element={<Suspense fallback={<PageSkeleton />}><DonatePage /></Suspense>} />
```

#### Static assets

```
frontend/public/qr-gcash.png   // Replace with actual GCash QR image
frontend/public/qr-maya.png    // Replace with actual Maya QR image
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Notes encoding round-trip

*For any* combination of payment method (one of the five valid options), reference number string, donor name string, and user notes string (including empty strings, strings with brackets, dashes, and non-ASCII characters), calling `buildNotesPayload` and then calling `parsePaymentMethod` and `parseDonorName` on the result should recover the original payment method and donor name.

**Validates: Requirements 4.3, 3.3, 3.4, 5.2**

### Property 2: Amount validation accepts iff in valid range

*For any* numeric value, `validateDonationAmount` SHALL return `true` if and only if the value is a finite number in the range [0.01, 999999999.99] with at most 2 decimal places. For zero, negative values, and values exceeding the maximum, it SHALL return `false`.

**Validates: Requirements 3.1, 3.7**

### Property 3: Character-limit validation rejects iff over limit

*For any* string and any field max-length (200 for donor name, 100 for reference number, 1000 for notes), `validateFieldLength(value, max)` SHALL return `true` if and only if `value.length <= max`. For any string longer than the max, it SHALL return `false`.

**Validates: Requirements 3.3, 3.4, 3.5, 3.8**

### Property 4: Date range validation accepts iff within 365-day window

*For any* date string, `validateDonationDate(dateStr, today)` SHALL return `true` if and only if the date falls within the inclusive range [today − 365 days, today]. Dates in the future or more than 365 days ago SHALL return `false`.

**Validates: Requirements 3.6**

### Property 5: Currency resolution always produces a valid ISO code

*For any* value of `user.currency_iso` (including `null`, `undefined`, empty string, a two-letter string, a four-letter string, or a valid three-letter ISO 4217 code), `resolveCurrencyIso(user)` SHALL return a string that is either the user's valid currency code or `"PHP"`, never an empty string or a non-three-letter value.

**Validates: Requirements 4.4, 9.5, 9.6**

### Property 6: Finance role determines pre-approval in payload

*For any* user role value, `buildDonationPayload(formValues, user)` SHALL set `status: "approved"` when `user.role` is `"super_admin"`, `"head_pastor"`, or `"finance_staff"`, and SHALL set `status: "pending"` for all other role values.

**Validates: Requirements 4.5**

### Property 7: Finance log visibility matches canViewGiving

*For any* user role value, whether the Giving Log section renders SHALL equal `canViewGiving(user)`. Since `canViewGiving` is a pure function already used elsewhere in the codebase, this property validates that the component correctly delegates visibility to that function for all possible role values — not just the documented three.

**Validates: Requirements 5.1, 5.3**

---

## Error Handling

| Scenario | Handling |
|---|---|
| QR image fails to load | `onError` on `<img>` swaps src with inline text fallback; no crash |
| Form submission network failure | `ErrorBanner` shown with retained field values; submit button re-enabled |
| Backend validation errors (422) | `parseValidationErrors()` (existing helper) maps field errors to `FieldError` components adjacent to each field |
| Giving log fetch failure | `ErrorBanner` rendered in place of table; page remains functional |
| Invalid currency_iso | Default to `"PHP"` before sending; additionally the existing backend `in:USD,EUR,GBP,SGD,PHP` rule rejects unknown codes |
| Date outside 365-day window | Client-side validation before API call, plus backend `date` rule |

---

## Testing Strategy

This feature is well-suited for property-based testing on its pure logic layer (notes encoding/decoding, payload construction, validation). UI wiring and integration with the existing API are tested with example-based tests.

**Property-based testing library**: [fast-check](https://github.com/dubzzz/fast-check) (already used in the JS ecosystem; no new heavy dependency for a Vite/React project).

Each property test runs a minimum of **100 iterations**.

#### Property tests (fast-check)

Tag format: `Feature: donation-giving, Property {N}: {text}`

| Test file | Property | Pure function under test |
|---|---|---|
| `DonatePage.pbt.test.ts` | Property 1: notes encoding round-trip | `buildNotesPayload`, `parseDonorName`, `parsePaymentMethod` |
| `DonatePage.pbt.test.ts` | Property 2: amount validation accepts iff in valid range | `validateDonationAmount` |
| `DonatePage.pbt.test.ts` | Property 3: character-limit validation rejects iff over limit | `validateFieldLength` |
| `DonatePage.pbt.test.ts` | Property 4: date range validation accepts iff within 365-day window | `validateDonationDate` |
| `DonatePage.pbt.test.ts` | Property 5: currency resolution always produces a valid ISO code | `resolveCurrencyIso` |
| `DonatePage.pbt.test.ts` | Property 6: finance role determines pre-approval in payload | `buildDonationPayload` |
| `DonatePage.pbt.test.ts` | Property 7: finance log visibility matches canViewGiving | component rendering vs. `canViewGiving` |

#### Unit / example tests

| Test | What | Type |
|---|---|---|
| QR image renders with correct alt text | `DonationInfoSection` renders `<img alt="GCash QR Code">` | Example |
| QR image fallback activates on error | `onError` replaces img with method name text | Example |
| Success message shown ≥ 3 s and form resets | Timer mock + form state assertion | Example |
| Giving log empty state | `<TableEmpty>` shown when API returns zero records | Example |
| Giving log error state | `<ErrorBanner>` shown on fetch failure | Example |
| Finance role sees Giving Log tab | `canViewGiving` true → log section rendered | Example |
| Non-finance role hides Giving Log tab | `canViewGiving` false → log section not rendered | Example |
| Navigate `/donate` shows page | Route integration smoke test | Smoke |

#### Backend tests (PHPUnit / Laravel)

| Test | What |
|---|---|
| `GivingRecordController@store` accepts `status: approved` for finance roles | Feature test with finance_staff user |
| `GivingRecordController@store` ignores `status: approved` for member role, defaults to pending | Feature test with member user |
| `fetchGivingRecords?type=donation` returns only donation-type records | Unit / feature |

**Unit testing balance**: Pure helper functions (`buildNotesPayload`, `parseDonorName`, `parsePaymentMethod`, `resolveCurrencyIso`, `validateDonationAmount`, `validateDonationDate`) are extracted from the component and tested directly. The component itself is tested only for rendering/interaction examples.
