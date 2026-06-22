# Project Summary

## Overall Goal
Build a lightweight church management portal (Laravel + React + Tailwind) replacing legacy ChurchCRM — tracking members, groups, spiritual growth, giving (tithes/offerings), and event attendance with explicit attendance tracking and cross-module binding.

## Key Knowledge
- **Stack**: Laravel backend (PHP), React frontend (TypeScript), Tailwind CSS v4 with OKLCH tokens, Vite bundler, Docker for local dev
- **Architecture**: React Router with Outlet context sharing `token`, `members`, `events`, `refreshMembers`, `refreshEvents` across pages. No Redux — local state + context.
- **Design system**: Restrained color strategy — tinted neutrals via `--hue-primary` (default 40/coral), one saturated accent ≤10%. Dynamic hue presets on Settings page. Growth badges (hue 165) and event type badges (distinct OKLCH hues) are domain-specific, not brand tokens.
- **Shared UI components**: `SearchableSelect`, `SortHeader`, `FormModal`, `ErrorBanner`, `FieldError`, `EmptyState`, `MemberTableSkeleton`, `fmtDate`, `useConfirm`, `useToast`, `useUndoToast` — all in `frontend/src/lib/ui.tsx`
- **CRUD pattern**: Every module follows the same pattern — list with search/filter/sort/pagination, FormModal for create/edit, confirm-delete with undo toast, optimistic updates where appropriate.
- **Auth**: Token-based (localStorage `church_portal_token`), login/logout via `/api/login` / `/api/logout`.
- **Build commands**: `npx tsc --noEmit` for type-check, `npm run dev` for Vite dev server. No test runner configured yet.
- **User preference**: Ponytail (lazy senior dev) mode at full intensity. YAGNI-first, stdlib/native before new deps, shortest diff wins, `ponytail:` comments for deliberate shortcuts.
- **Feedback memories**: `replace_all` can double-apply fixes creating broken compound tokens — use targeted single-instance edits for sequential fixes on the same pattern. User prefers flexible execution (sequential or batch) — always ask which mode.

## Recent Actions
- **Gap analysis**: User identified two gaps in event attendance workflow: (1) no post-save action to log attendance after creating an event, (2) giving form didn't filter members to attendees when event selected.
- **Gap fix 1 — Post-save attendance flow**: After `createEvent`, the detail modal auto-opens (`setDetailId(created.id)`) so user can immediately log attendance. Toast changed to "Event created — log attendance now".
- **Gap fix 2 — Giving form member filter**: When `eventId` is set in GivingForm, `fetchEvent` fetches the attendee list, `filteredMembers` limits the SearchableSelect to attendees only. "Attendees only" hint shown; "No attendees yet — mark attendance in Events first" when empty. Date already locked to event date (`readOnly` when `eventId !== null`).
- **Harden pass (13 items fixed)**:
  - **P0**: Optimistic attendance toggle with rollback on failure + toast (replaces silent catch). `aria-pressed` + descriptive `aria-label` on each toggle. AbortController on `fetchEvent` in both detail modal and giving form. Optimistic update eliminates rapid-click race condition.
  - **P1**: `maxLength={255}` on event name input. Search filter in attendance list (>8 members). Empty state messages. `min-w-0 truncate` on member names in toggle buttons. Fixed giving type badges in detail modal — had been using `TYPE_COLORS` (event colors) instead of `GIVING_TYPE_COLORS` (giving colors). Event name overflow in detail modal header (`truncate` + `min-w-0`). Backend `validateAttendee()` — when `member_id + event_id` both set, validates member is in event's attendance pivot (applied to store + update).
- **Memory updates**: Corrected events-module.md and event-monitoring-design-brief.md from "implicit attendance" to "explicit attendance via `event_member` pivot table", reflecting the actual implementation.

## Current Plan
1. [DONE] Members CRUD + Groups CRUD + Growth stage tracking + Dashboard + Auth + Dark mode
2. [DONE] Giving module (tithes + offerings + shared SearchableSelect + sorting + filter badges + pagination)
3. [DONE] Events module (CRUD + explicit attendance via `event_member` pivot + giving binding + date lock + member filter)
4. [DONE] Post-save attendance flow (auto-open detail modal after event creation)
5. [DONE] Harden attendance log (13 items: optimistic toggle, a11y, AbortControllers, overflow, validation, color fix)
6. [TODO] Phase 2: Leader hierarchy tree visualization, advanced growth tracking
7. [TODO] Settings page (accent color presets already implemented, may need more settings)
8. [TODO] Skipped from harden review: partial-save rollback on multi-record giving creation, per-toggle debounce — add when real user complaints surface

---

## Summary Metadata
**Update time**: 2026-06-21T21:54:10.574Z 
