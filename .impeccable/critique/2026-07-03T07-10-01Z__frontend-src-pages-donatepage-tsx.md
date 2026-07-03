---
target: Donation & Giving Information
total_score: 30
p0_count: 0
p1_count: 1
timestamp: 2026-07-03T07-30-00Z
slug: frontend-src-pages-donatepage-tsx
---
Method: source-inspection

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3 | Submit button shows "Submitting…" state; form errors surface inline; log shows loading row. Missing: QR fallback doesn't tell the user why the image failed or what to do next. |
| 2 | Match System / Real World | 3 | Payment method names (GCash, Maya, Bank Transfer) match real-world terminology. Bank transfer details use realistic field labels. "Anonymous" donor fallback is natural. |
| 3 | User Control and Freedom | 3 | Cancel button exits the form without saving. Page retains field values on API error. Form resets on success. No undo for a submitted donation — acceptable given the intent is a record submission. |
| 4 | Consistency and Standards | 3 | Follows DepartmentPage layout, uses shared `FormModal`, `ErrorBanner`, `FieldError`, `useToast`, `TableEmpty` — all consistent with the rest of the product. Status badges reuse the same palette as GivingPage. |
| 5 | Error Prevention | 3 | Client-side validation fires before the API call. Amount, field lengths, and date range are all checked. HTML `min`/`max`/`maxLength` attributes add a browser layer. |
| 6 | Recognition Rather Than Recall | 3 | The info tab shows QR codes, bank details, and a clear CTA button before asking for input. Payment method options are labeled, not coded. |
| 7 | Flexibility and Efficiency | 3 | Finance role sees an extra "Giving Log" tab without extra navigation. Form defaults the date to today, payment method to GCash, reducing required keystrokes for common cases. |
| 8 | Aesthetic and Minimalist Design | 3 | Clean card layout, restrained palette, no decorative gradients or oversized hero metrics. Bank info uses muted label / default value pairs — correct visual hierarchy. |
| 9 | Error Recovery | 3 | API errors shown via `ErrorBanner` with retain-and-retry behaviour. Field-level backend validation errors map to `FieldError` adjacent to the relevant input. |
| 10 | Help and Documentation | 3 | Bank account details serve as inline reference. QR code labels (`GCash`, `Maya`) are explicit. Amount field includes currency symbol. No help text explaining what reference number means or when it's needed. |
| **Total** | | **30/40** | **Good: well-structured and production-ready. A few small friction points to polish.** |

## Anti-Patterns Verdict

No AI-dashboard anti-patterns detected. The page avoids hero metrics, gradient decoration, oversized KPI cards, and color-only status communication. The log table uses a consistent badge system with text labels. The info section is genuinely minimal.

## Overall Impression

The donation page is clean, functional, and consistent with the product's design language. It handles the two distinct audiences well — donors see QR codes and a form; finance staff see a log tab. The main friction is the form modal's missing UX guardrail: there's no confirmation step before submission and no clear explanation for the "Reference Number" field. These are minor polish items, not blockers.

## What's Working

- The dual-audience design (info tab for all users, log tab for finance roles) is well-executed and avoids exposing administrative data to regular users.
- QR code error fallback gracefully swaps to a text label rather than a broken image. The `flex-col sm:flex-row` grid stacks cleanly on mobile.
- Form field structure is exemplary: each input has a `<label htmlFor>`, `aria-describedby` for error linkage, visible focus rings, and `FieldError` adjacent to the field.
- Status badges in the log reuse the product's existing growth-stage palette — no new colors introduced.
- `motion-safe:transition-colors` on table rows shows awareness of `prefers-reduced-motion`.

## Priority Issues

**[P1] "Reference Number" has no hint text — donors won't know when it applies**
Why it matters: GCash and Maya transactions generate a reference number; Cash and Bank Transfer may not. Donors who don't understand the field will either leave it blank (fine) or enter unrelated text. Finance staff reconciling records need accurate reference numbers.
Fix: Add a helper hint below the field: "GCash/Maya transaction ID or bank reference number (optional)." Show/hide it conditionally when the selected payment method is GCash or Maya, or keep it static — either is acceptable.
Suggested command: `$impeccable harden Donation & Giving Information`

## Persona Red Flags

**Alex (Power User / Finance Staff)**: Alex can switch to the Giving Log tab and scan paginated records quickly. The only gap is that the log doesn't support search or date-range filtering — for a growing church this will become a scrolling burden. Not a current blocker, but worth noting for a future iteration.

**Sam (Accessibility-Dependent User)**: The form is the most accessible in the product: every input is labelled, focus rings are consistent, keyboard navigation is complete, and the `<form>` semantic wrapper is correct. The only gap is the QR `<img>` fallback div has no `role="img"` or `aria-label` — screen readers won't announce "GCash payment not available" when it triggers.

**Jordan (First-Timer / New Church Staff)**: Jordan lands on a straightforward page: scan a QR, or fill a form. The bank transfer section is easy to understand. The only confusion point is the "Reference Number" label with no context.

**Donor (Anonymous Public User within the Portal)**: A member who wants to log a cash offering has all the fields they need. The "Donor Name" optional hint is clear. The success toast and 3-second close give enough feedback that the submission went through.

## Minor Observations

- The stale comment `// ── Placeholder sections (implementations added in tasks 4.2–4.4) ──` above `DonationInfoSection` is no longer accurate — all sections are fully implemented. Remove it.
- `setTimeout(onClose, 3000)` is coupled to the toast duration assumption. If the toast duration ever changes, this silent dependency will break the UX. A small `onSuccess` callback prop or a shared `TOAST_DURATION` constant would make the coupling explicit.
- The QR `<figure>` fallback `<div>` should add `role="img"` and `aria-label="GCash QR Code (unavailable)"` to match the `<img alt>` semantics it replaces.
- `given_at` date is sent as a YYYY-MM-DD string. This is correct for the backend, but `r.given_at` is rendered raw in the log table without locale formatting — consider `new Date(r.given_at).toLocaleDateString()` or the existing `formatCurrency` date pattern used elsewhere in the product.
- The `subtitle="Support the church ministry"` in `DepartmentPage` is a reasonable default but could be made more specific, e.g. "Give online or in person".

## Questions to Consider

- Should the donation form be accessible without opening a modal? For donors who primarily use keyboard navigation, opening a `FormModal` from a button is one extra step — a collapsible inline form might reduce friction.
- Should the Giving Log support filtering by date range or payment method? The current table shows all donation records, which will become unwieldy as the church grows.
- Should the "Submit a Donation" CTA appear at the top of the info section rather than the bottom, so mobile users don't have to scroll past QR codes to find it?
