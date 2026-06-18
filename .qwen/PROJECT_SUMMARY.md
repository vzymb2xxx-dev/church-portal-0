# Project Summary

## Overall Goal
Build a polished, people-first church management portal (Laravel + React) that replaces clunky legacy church CRMs, tracking members, small groups, and spiritual growth — with bolder visual identity and pastor-focused UX.

## Key Knowledge
- **Tech stack**: Laravel backend (PHP), React frontend (Vite + TypeScript + Tailwind CSS v4 with OKLCH custom properties), Chart.js for donut/bar charts
- **Design system**: OKLCH color tokens defined in `frontend/src/index.css` `@theme` block; warm coral primary (`oklch(0.500 0.151 40)`), teal accent for growth stages (`oklch(0.520 0.120 165)`), restrained color strategy
- **Routing**: Currently state-based (`useState<Page>`), transitioning to React Router (react-router-dom now installed)
- **Brand register**: Product (design serves the product) — product UI, not brand/landing page
- **Anti-references**: ChurchCRM (clunky PHP), generic SaaS dashboards, legacy church apps
- **Design principles**: People over data, quiet confidence, light by default, spiritual warmth without sentimentality, one task one screen
- **Accessibility**: WCAG 2.1 AA minimum, older-adult vision impairment focus, `prefers-reduced-motion`, `role="alert"` on errors, `<dialog>` for modals, 44px touch targets on mobile
- **Component patterns**: `<dialog>` native elements for modals, `useConfirm()` hook for delete confirmations, skeleton loading states, `FormModal` + `MemberDetailModal` + `ConfirmDialog` in `ui.tsx`
- **Build**: `npm run build` in frontend directory; no test runner identified yet
- **User preference**: Sequential one-at-a-time execution for multi-step fixes; values design quality and thorough verification

## Recent Actions
- **Impeccable critique completed** on the full app (all frontend surfaces): score **24/40** (Needs Improvement)
- **Critique snapshot persisted** to `.impeccable/critique/2026-06-18T06-21-30Z__app.md` and `2026-06-18T06-41-49Z__app.md`
- **Detector scan**: Exit code 0, zero anti-pattern findings — no banned patterns detected
- **User chose**: People-first UX priority, everything scope, bolder & more distinct tone
- **react-router-dom installed** in frontend
- **CSS changes started**: muted contrast raised from `oklch(0.550)` to `oklch(0.580)` (light mode), `oklch(0.700)` to `oklch(0.720)` (dark mode); stat-number type scale tokens added to `@theme`

### Critique findings (P1/P2):
- **[P1] Muted text contrast insufficient** — `text-muted` on tinted surfaces below 4.5:1; badge `text-[11px]` compounds problem
- **[P1] Dashboard stat strip drifts toward hero-metric template** — numbers-first, not people-first
- **[P1] No confirmation toast after destructive/save actions** — silent success erodes trust
- **[P2] State-based routing** — no URL persistence, browser history, or shareable URLs
- **[P2] Login form hardcoded default credentials** — `admin@church.local` / `password` pre-filled

## Current Plan
1. [DONE] Install react-router-dom
2. [IN PROGRESS] Update index.css — muted contrast raised, stat-number tokens added
3. [TODO] Add Toast component + theme tooltip to ui.tsx
4. [TODO] Update charts.tsx — replace hardcoded hex colors with OKLCH token resolution
5. [TODO] Restructure Dashboard.tsx — people-first layout, use stat-number design token (1.875rem/700/-0.02em), pastoral narrative instead of hero-metric strip
6. [TODO] Refactor App.tsx — React Router (/dashboard, /members, /groups), remove login defaults, add `<main>` landmark on login page, bolder brand mark
7. [TODO] Update MembersPage.tsx — eliminate `text-[11px]`, increase badge min to 12px, add table sorting, success toast after delete/save, improve empty search with "clear filters" suggestion
8. [TODO] Update GroupsPage.tsx — better search placeholder ("Search by group name…"), success toast after actions, consistent delete messaging explaining data loss
9. [TODO] Run build to verify all changes

---

## Summary Metadata
**Update time**: 2026-06-18T07:13:54.407Z 
