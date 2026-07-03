# Implementation Plan: Donation/Giving Feature

## Overview

This plan implements a `/donate` page with QR codes, bank details, and a donation submission form that writes to the existing `giving_records` table. Finance roles see a log of all donations. The feature reuses the existing API, types, and UI components — no new backend endpoints, models, or migrations.

**Key implementation notes:**
- Backend `GivingRecordController@store` needs `status` field support (currently missing from `GivingRecordPayload`)
- `notes` field encodes payment method, reference number, and donor name as structured prefix
- Design uses TypeScript with 7 correctness properties → property-based tests included

## Tasks

- [x] 1. Update backend to support status field in GivingRecord creation
  - Add `'status' => ['sometimes', 'nullable', 'in:pending,approved,rejected']` to `GivingRecordRequest::rules()` in `backend/app/Http/Requests/GivingRecordRequest.php`
  - Modify `GivingRecordController@store` to honor `status` field for finance roles (super_admin, head_pastor, finance_staff); default to `'pending'` otherwise
  - _Requirements: 4.5, 6.1_

- [x] 2. Update frontend API types to support status in payload
  - [x] 2.1 Add `status?: GivingStatus` to `GivingRecordPayload` interface in `frontend/src/lib/api.ts`
    - _Requirements: 4.5_

  - [ ]* 2.2 Write property test for currency resolution
    - **Property 5: Currency resolution always produces a valid ISO code**
    - **Validates: Requirements 4.4, 9.5, 9.6**

- [x] 3. Create donation page helper functions (pure logic layer)
  - [x] 3.1 Create `frontend/src/lib/donate-helpers.ts` with pure functions
    - `buildNotesPayload(method, refNumber, donorName, userNotes): string` — encodes structured notes prefix
    - `parseDonorName(notes): string` — extracts donor name or returns "Anonymous"
    - `parsePaymentMethod(notes): string` — extracts payment method or returns "—"
    - `resolveCurrencyIso(user): string` — returns user currency or "PHP" default
    - `validateDonationAmount(amount): boolean` — checks 0.01 to 999999999.99 range
    - `validateFieldLength(value, max): boolean` — checks character limits
    - `validateDonationDate(dateStr, today): boolean` — checks 365-day window
    - `buildDonationPayload(formValues, user): GivingRecordPayload` — assembles API payload
    - _Requirements: 3.1, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 4.3, 4.4, 4.5, 9.5, 9.6_

  - [ ]* 3.2 Write property test for notes encoding round-trip
    - **Property 1: Notes encoding round-trip**
    - **Validates: Requirements 4.3, 3.3, 3.4, 5.2**

  - [ ]* 3.3 Write property test for amount validation
    - **Property 2: Amount validation accepts iff in valid range**
    - **Validates: Requirements 3.1, 3.7**

  - [ ]* 3.4 Write property test for character-limit validation
    - **Property 3: Character-limit validation rejects iff over limit**
    - **Validates: Requirements 3.3, 3.4, 3.5, 3.8**

  - [ ]* 3.5 Write property test for date range validation
    - **Property 4: Date range validation accepts iff within 365-day window**
    - **Validates: Requirements 3.6**

  - [ ]* 3.6 Write property test for payload status assignment
    - **Property 6: Finance role determines pre-approval in payload**
    - **Validates: Requirements 4.5**

- [x] 4. Create donation page components
  - [x] 4.1 Create `frontend/src/pages/DonatePage.tsx` main page component
    - Import `DepartmentPage` from `lib/DepartmentPage.tsx`
    - Use `useOutletContext<{ token: string; user: User }>()` for auth context
    - Define tab structure: `'info'` (Donation Info + Form) and `'log'` (Giving Log, finance-only)
    - Manage `showForm` state for form modal visibility
    - Render `DonationInfoSection`, `DonationFormSection` (in FormModal), and `GivingLogSection` (if `canViewGiving(user)`)
    - _Requirements: 2.1, 2.6, 5.1, 5.3_

  - [x] 4.2 Create `DonationInfoSection` component in `DonatePage.tsx`
    - Render two QR code `<figure>` elements: GCash (`/qr-gcash.png`) and Maya (`/qr-maya.png`)
    - Add `onError` handlers to swap images with text fallback on load failure
    - Minimum QR size: 200×200 CSS pixels via Tailwind (`min-w-[200px] min-h-[200px]`)
    - Alt text: "GCash QR Code" / "Maya QR Code"
    - Render static bank transfer info block with `// BANK_TRANSFER_INFO` comment marking edit location
    - "Submit a Donation" button calls `onOpenForm()` prop
    - _Requirements: 2.2, 2.3, 2.4, 2.5, 2.7, 7.2, 7.5_

  - [x] 4.3 Create `DonationFormSection` component in `DonatePage.tsx`
    - Form fields: amount (number input, step 0.01), payment method (select: GCash, Maya, Bank Transfer, Cash, Other), donor name (text, maxLength 200), reference number (text, maxLength 100), notes (textarea, maxLength 1000), date (date input, max=today, min=365 days ago)
    - Use `useCurrency()` to display currency symbol in amount field label
    - Client-side validation before submit using helper functions from `donate-helpers.ts`
    - On submit: call `createGivingRecord(token, payload)` with status pre-set based on `canViewGiving(user)`
    - On success: show toast for ≥3s, reset form fields
    - On error: display `ErrorBanner` and retain field values; show field errors via `parseValidationErrors()`
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 9.1, 9.2_

  - [x] 4.4 Create `GivingLogSection` component in `DonatePage.tsx`
    - Only rendered if `canViewGiving(user)` returns true
    - Fetch `fetchGivingRecords(token, { type: 'donation', page, per_page: '50' })` on mount and page change
    - Table columns: Date | Donor | Amount | Currency | Payment Method | Status
    - Parse donor name and payment method from notes using `parseDonorName()` / `parsePaymentMethod()`
    - Use existing `STATUS_COLORS` / `STATUS_LABELS` tokens (duplicate from `GivingPage.tsx` or extract)
    - Server-side pagination with prev/next buttons
    - Show `<TableEmpty>` when no records; show `<ErrorBanner>` on fetch error
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 6.3, 6.4_

  - [ ]* 4.5 Write unit tests for DonatePage components
    - QR image renders with correct alt text
    - QR image fallback activates on error
    - Success message shown ≥3s and form resets
    - Giving log empty state renders `<TableEmpty>`
    - Giving log error state renders `<ErrorBanner>`
    - Finance role sees Giving Log section
    - Non-finance role hides Giving Log section

  - [ ]* 4.6 Write property test for finance log visibility
    - **Property 7: Finance log visibility matches canViewGiving**
    - **Validates: Requirements 5.1, 5.3**

- [x] 5. Add static QR code assets
  - [x] 5.1 Add placeholder QR code images to `frontend/public/`
    - Create `qr-gcash.png` and `qr-maya.png` (200×200px minimum)
    - Add comment in `DonationInfoSection` documenting exact file paths for admin updates
    - _Requirements: 7.1, 7.3, 7.5_

- [x] 6. Update navigation to include Donate link
  - [x] 6.1 Add Donate item to nav.ts Finance Department sub-section
    - Import `Gift` icon from `lucide-react`
    - Add `{ path: '/donate', label: 'Donate', icon: Gift }` to Finance Department items array
    - No `requiresPermission` field — visible to all authenticated users
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 7. Register /donate route in App.tsx
  - [x] 7.1 Add lazy-loaded route for DonatePage
    - Add `const DonatePage = lazy(() => import('./pages/DonatePage'))` at top of `App.tsx`
    - Add `<Route path="/donate" element={<Suspense fallback={<PageSkeleton />}><DonatePage /></Suspense>} />` in router
    - _Requirements: 1.2_

- [x] 8. Checkpoint — Test donation submission and log display
  - Ensure all tests pass, verify QR code fallback, test form validation, confirm finance log renders correctly for finance roles and is hidden for non-finance users, ask the user if questions arise.

- [x] 9. Accessibility compliance review
  - [x] 9.1 Verify WCAG 2.1 AA compliance
    - Check contrast ratios (4.5:1 for normal text, 3:1 for large text/UI) in light and dark modes
    - Verify all form fields have proper labels or ARIA labels
    - Test keyboard navigation (Tab, Shift+Tab, Enter, Space) for all interactive elements
    - Ensure visible focus indicators on all interactive elements
    - Test with `prefers-reduced-motion` to confirm animations are suppressed
    - Verify semantic HTML usage (`<form>`, `<fieldset>`, `<legend>`, `<button>`)
    - _Requirements: 8.1, 8.2, 8.3, 8.6, 8.7, 8.8_

  - [x] 9.2 Test responsive layout on mobile
    - Verify single-column layout on viewports < 640px
    - Confirm QR codes render at minimum 200×200 CSS pixels on all screen sizes
    - _Requirements: 8.4, 8.5_

- [ ] 10. Backend validation and integration tests
  - [ ]* 10.1 Write PHPUnit tests for GivingRecordController
    - Test `store()` accepts `status: approved` for finance roles
    - Test `store()` ignores `status: approved` for member role, defaults to pending
    - Test `fetchGivingRecords?type=donation` returns only donation-type records
    - _Requirements: 4.5, 6.1, 6.4_

- [x] 11. Final checkpoint — End-to-end verification
  - Run all tests (frontend + backend), verify donation records appear in dashboard giving totals (finance roles only, approved status only), confirm bank info edit location is documented, ensure QR asset paths are documented, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design
- Unit tests validate specific examples and edge cases
- The `notes` field encoding format: `[Method: {PaymentMethod}] [Ref: {ReferenceNumber}] {DonorName} — {UserNotes}`
- All currency handling uses `useCurrency()` hook and `formatCurrency()` from `ui.tsx`
- Reuse existing components: `DepartmentPage`, `FormModal`, `ErrorBanner`, `FieldError`, `TableEmpty`, `useToast`, `canViewGiving`

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "2.1", "5.1", "6.1", "7.1"] },
    { "id": 1, "tasks": ["3.1", "2.2"] },
    { "id": 2, "tasks": ["3.2", "3.3", "3.4", "3.5", "3.6"] },
    { "id": 3, "tasks": ["4.1"] },
    { "id": 4, "tasks": ["4.2", "4.3", "4.4"] },
    { "id": 5, "tasks": ["4.5", "4.6", "9.1", "9.2", "10.1"] }
  ]
}
```
