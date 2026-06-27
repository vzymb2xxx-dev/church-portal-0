---
name: progressive-disclosure-sections
description: Add reusable expand/collapse Disclosure sections to reduce scroll and cognitive load on data-heavy pages (dashboards, settings). Uses CSS grid-template-rows 0fr→1fr animation (no max-height hacks), proper ARIA, and smart default-open states based on data availability.
source: auto-skill
extracted_at: '2026-06-27T04:07:36.705Z'
---

# Progressive Disclosure via Expand/Collapse Sections

When a page dumps all sections at once — especially dashboards with mixed real data and "Coming Soon" placeholders — users scroll endlessly and can't scan the picture. Collapsible sections with summary badges let them see the headline metric without expanding, then drill in only when they want detail.

## When This Applies

- A page has 3+ content sections stacked vertically (dashboard analysis panels, settings groups, form fieldsets)
- Some sections have real data, others are empty/placeholder
- Users need to compare 2+ sections side-by-side (so single-accordion is wrong)
- The collapsed state can still inform (badge shows key metric)
- Reducing scroll/cognitive load is the goal

## The Component: Disclosure

A reusable expand/collapse section. Add to the shared UI library (`lib/ui.tsx` or equivalent):

```tsx
import { useState, useId } from 'react'
import { ChevronDown } from 'lucide-react'

export function Disclosure({ title, icon, badge, defaultOpen = false, children }: {
  title: string
  icon: React.ReactNode
  badge?: string
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  const panelId = useId()

  return (
    <section>
      <h2>
        <button
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-left transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
        >
          <span className="text-primary shrink-0">{icon}</span>
          <span className="text-sm font-semibold text-ink">{title}</span>
          {badge && (
            <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-primary-light px-2 py-0.5 text-xs font-medium text-primary-text">
              {badge}
            </span>
          )}
          <ChevronDown
            size={16}
            strokeWidth={1.5}
            className={`text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''} ${badge ? 'ml-2' : 'ml-auto'}`}
            aria-hidden="true"
          />
        </button>
      </h2>
      <div
        id={panelId}
        role="region"
        aria-label={title}
        className="grid"
        style={{
          gridTemplateRows: open ? '1fr' : '0fr',
          transition: 'grid-template-rows 200ms cubic-bezier(0.25, 1, 0.5, 1)',
        }}
      >
        <div className="overflow-hidden">
          <div className="pt-4">
            {children}
          </div>
        </div>
      </div>
    </section>
  )
}
```

### Key Design Decisions

1. **CSS `grid-template-rows: 0fr → 1fr` for height animation** — This is the modern technique that avoids the `max-height` hack (which either clips content or animates too fast/slow depending on the guessed max). The grid track goes from 0fr (collapsed, zero height) to 1fr (expanded, content height). The `overflow-hidden` wrapper clips content during the transition. Works without knowing content height. No JS measurement needed.

2. **`<button>` inside `<h2>`** — Preserves heading semantics (screen readers announce "heading level 2") while making the header keyboard-focusable and clickable. This is the WAI-ARIA disclosure pattern: `aria-expanded` on the button, `aria-controls` pointing to the panel `id`, `role="region"` + `aria-label` on the panel.

3. **`useId()` for panel ID** — React 18+ stable unique IDs. Avoids hardcoded IDs that break when the component appears multiple times on a page.

4. **Chevron rotation, not swap** — `rotate-180` on the ChevronDown icon via `transition-transform duration-200`. Transform animation is GPU-accelerated and smooth. No icon swap (which causes a flash). The chevron is `aria-hidden` since `aria-expanded` already conveys state.

5. **Badge as summary metric** — The `badge` prop shows the section's key value even when collapsed. This is the core progressive disclosure value: the collapsed state still informs. Examples: `"${totalMembers} members"`, `format(totalGiving)`, `"Coming soon"`.

6. **Chevron positioning** — `ml-auto` when no badge (chevron pushes to the right edge); `ml-2` when badge present (badge takes the `ml-auto` slot, chevron sits right after it). This keeps the chevron at the far right in both cases.

7. **Multiple open at once** — NOT a single-accordion. Each Disclosure manages its own `open` state independently. This matters when users need to compare two sections side-by-side (e.g., financial + attendance data on a dashboard).

8. **Reduced motion** — The global `prefers-reduced-motion` override (already in the project CSS) sets `transition-duration: 0.01ms !important`, so the grid animation becomes instant. No per-component handling needed if the global override exists.

## Smart Default-Open States

The most important UX decision: which sections start open vs collapsed. The principle: **open if it has data the user came to see, collapsed if it's empty/placeholder.**

```tsx
// Technical — always has member data, open by default
<Disclosure title="Technical Analysis" icon={...} badge={`${totalMembers} members`} defaultOpen>

// Financial — open only if giving records exist
<Disclosure
  title="Financial Analysis"
  icon={...}
  badge={financialMetrics ? format(financialMetrics.totalGiving) : 'Coming soon'}
  defaultOpen={!!financialMetrics}
>

// Economical — open only if event/attendance data exists
<Disclosure
  title="Economical Analysis"
  icon={...}
  badge={economicalMetrics?.attendanceGivingData?.length ? `${avgAttendance} avg` : 'Coming soon'}
  defaultOpen={!!economicalMetrics?.attendanceGivingData?.length}
>

// Placeholder sections — always collapsed, badge says "Coming soon"
<Disclosure title="Environmental Analysis" icon={...} badge="Coming soon">
<Disclosure title="Legal & Compliance" icon={...} badge="Coming soon">
```

The `defaultOpen` prop takes a boolean expression. Pass `!!data` or `data?.length > 0` so the section auto-expands when data arrives and stays collapsed when it doesn't.

## Refactoring Existing Sections

Replace the existing static section pattern:

```tsx
// BEFORE — static header + always-visible content
<section aria-labelledby="section-technical">
  <SectionHeader id="section-technical" title="Technical Analysis" icon={...} badge={`${n} members`} />
  <div className="grid gap-4 lg:grid-cols-3">
    {/* charts */}
  </div>
</section>
```

With the Disclosure wrapper, moving the badge to the Disclosure's `badge` prop and the content into `children`:

```tsx
// AFTER — collapsible, same content inside
<Disclosure title="Technical Analysis" icon={...} badge={`${n} members`} defaultOpen>
  <div className="grid gap-4 lg:grid-cols-3">
    {/* charts — unchanged */}
  </div>
</Disclosure>
```

The existing `SectionHeader` component can be deleted once all sections migrate — grep for its name to confirm zero references remain before removing.

## Import Requirements

Add `useId` to React imports and `ChevronDown` to lucide-react imports in the UI library file:

```tsx
import { useState, useId } from 'react'
import { ChevronDown } from 'lucide-react'
```

## Reusability

The component is designed for reuse beyond the initial page:
- **Dashboard analysis sections** (initial application)
- **Member detail modal** — collapsible sections for contact / growth history / giving summary / recent attendance
- **Settings page** — collapsible groups (appearance / currency / data management)
- **Form fieldsets** — "Advanced options" toggle on create/edit forms
- **Any page with 3+ vertical sections** where reducing scroll improves scannability
