---
name: growth-path-popover
description: Add an interactive popover to ordinal/progression badges (e.g. growth stages, ranks, levels) that reveals the full sequence with the current step highlighted — solves the hidden-progression problem where users see a label but can't discover what comes before or after. REVERSED on list views — see Reversal section.
source: auto-skill
extracted_at: '2026-06-18T22:52:57.183Z'
---

# Growth Path Popover for Ordinal/Progression Data

> ## ⚠️ REVERSAL (2026-07-01): Component deleted from list views
>
> The `GrowthPathPopover` component (~58 lines) and its `GROWTH_KEYS` constant
> were **deleted** from `ui.tsx`. The member list (both mobile cards and desktop
> table) now renders a plain stage badge identical to the status badge pattern:
>
> ```tsx
> <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${GROWTH_STAGES[m.growth_stage].bg} ${GROWTH_STAGES[m.growth_stage].text}`}>{GROWTH_STAGES[m.growth_stage].label}</span>
> ```
>
> The `latest_growth_log` inline transition row (old → new badges) was also
> removed from the list — that detail lives in the edit/detail modal's
> `GrowthHistory` timeline where it belongs.
>
> **Why reversed:** The popover solved a "hidden progression" problem that
> didn't justify ~70 lines of interactive component + event-listener overhead on
> a dense list view. Users who need the full path can open the member detail
> modal. The list badge just needs to identify the stage, same as the status
> badge next to it. This was a YAGNI reversal under ponytail ultra mode.
>
> **Lesson:** Interactive popovers on list/table rows are high-cost/low-reward.
> The full progression sequence belongs in the detail view, not inline on every
> row. Before adding a popover to a list column, ask: would a plain badge +
> detail-view deep-dive cover this?

When an interface shows ordinal progression stages as badges (e.g. "New → Connected → Growing → Serving → Leader-ready" or "Bronze → Silver → Gold → Platinum"), the *sequence* is invisible. Users see "Growing" on a badge but don't know what comes before or after. This popover surfaces the full path on hover/focus, with the current stage highlighted.

## When This Applies

- Domain data has an implicit ordinal sequence (stages, ranks, levels, tiers)
- The sequence is meaningful — order carries information users need
- Badges/labels show individual values but not the progression
- H6 (Recognition) or H10 (Help) score low because the path is hidden
- First-time users don't understand the domain terminology without seeing the sequence

## The Problem

Badge displays show: `[Growing]` — a label with no context.

The user doesn't know:
- What comes before (Connected) or after (Serving)
- Whether this is early, middle, or late in the journey
- What the full path looks like

This is especially critical for domain-specific ordinal data (church growth stages, employee levels, education milestones) where the terminology is unfamiliar to new users.

## The Fix: GrowthPathPopover Component

Replace static badge `<span>` elements with a `<GrowthPathPopover>` component that:
1. Renders the badge identically (same colors, same size)
2. On hover/focus/click, shows a popover with the full progression sequence
3. Highlights the current stage in the sequence
4. Mutes other stages as `bg-surface text-muted`
5. Is keyboard accessible (click to toggle, Escape to close, click-outside dismiss)

### Component Implementation

```tsx
import { useState, useEffect, useRef } from 'react'
import { ChevronRight } from 'lucide-react'
import { STAGES_MAP, type StageKey } from './api'  // your domain's ordinal map

const STAGE_KEYS = Object.keys(STAGES_MAP) as StageKey[]

export function GrowthPathPopover({ currentStage }: { currentStage: StageKey }) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  // Close on Escape + click-outside
  useEffect(() => {
    if (!open) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') { setOpen(false); triggerRef.current?.focus() }
    }
    function handleOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node) &&
          triggerRef.current && !triggerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handleOutside)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handleOutside)
    }
  }, [open])

  return (
    <span className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        ref={triggerRef}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring
          ${STAGES_MAP[currentStage].bg} ${STAGES_MAP[currentStage].text}`}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`${STAGES_MAP[currentStage].label} — view path`}
      >
        {STAGES_MAP[currentStage].label}
      </button>
      {open && (
        <div ref={panelRef} role="tooltip"
          className="absolute left-1/2 -translate-x-1/2 top-full mt-2 z-50
            rounded-xl border border-surface-border bg-bg px-4 py-3 shadow-card"
        >
          <p className="text-xs font-semibold text-ink mb-2">Path</p>
          <ol className="flex items-center gap-1">
            {STAGE_KEYS.map((key, i) => (
              <li key={key} className="flex items-center gap-1">
                <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap
                  ${key === currentStage
                    ? `${STAGES_MAP[key].bg} ${STAGES_MAP[key].text} ring-2 ring-input-focus-ring`
                    : 'bg-surface text-muted'}`}
                  aria-current={key === currentStage ? 'step' : undefined}
                >
                  {STAGES_MAP[key].label}
                </span>
                {i < STAGE_KEYS.length - 1 && (
                  <ChevronRight size={12} strokeWidth={1.5}
                    className="text-muted shrink-0" aria-hidden="true" />
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
    </span>
  )
}
```

### Key Design Decisions

1. **Trigger is a `<button>`, not `<span>`** — Ensures keyboard focusability. `aria-expanded` + `aria-haspopup` announces popover behavior to screen readers. `aria-label` includes "— view path" so screen readers announce the interactive purpose, not just the stage name.

2. **`aria-current="step"` on the current stage** — Screen readers announce "current step" when the popover opens, making the position in the sequence explicit.

3. **Hover + click activation** — Hover for mouse users (instant, no click needed). Click for keyboard users (focus + Enter/Space). Both paths open the popover. `onMouseLeave` closes on hover departure.

4. **Popover positioning** — `left-1/2 -translate-x-1/2 top-full mt-2` centers below the badge. `z-50` places above content. This works well for badges inside table rows and card layouts. For badges near screen edges, consider adding overflow detection (left for left-edge, right for right-edge) — but for most list/table layouts, center-below is sufficient.

5. **ChevronRight separators** — Not arrows or hyphens. Chevrons convey directional progression (left-to-right = early-to-late). Size 12px keeps them proportional to badge text. `aria-hidden="true"` because the sequence order is already conveyed by the `<ol>` structure.

6. **Current stage ring highlight** — `ring-2 ring-input-focus-ring` (the same ring used for focus states) visually marks "you are here" without introducing a new visual pattern. The domain-mapped badge colors are preserved; only the ring distinguishes current vs. muted.

7. **Other stages muted** — `bg-surface text-muted` gives them presence without emphasis. Users see the full path but the current stage dominates visually.

8. **`STAGE_KEYS` derived from `Object.keys(STAGES_MAP)`** — The ordinal order comes from the key order in the map object. **CRITICAL: Define your STAGES_MAP in the correct ordinal order** (e.g. `new`, `connected`, `growing`, `serving`, `leader_ready` — not alphabetical). The popover reads the key order as the progression sequence.

## Where to Apply

Replace every standalone growth/progression badge with `GrowthPathPopover`:

- **Dashboard hero lists** — Recent members, attention lists
- **Data tables** — Member/staff rows in list views
- **Card layouts** — Mobile card views
- **Detail modals** — Header badge area

**Do NOT replace badges inside:**
- **Timeline/history views** — Where the progression is already shown as a sequence (the GrowthHistory component shows old → new transitions — the popover would be redundant there)
- **Filter badge bars** — Where the badge is a filter indicator, not a domain data display

## TypeScript: Deriving StageKey Type

The popover needs a typed key array. Derive it from your existing map:

```tsx
// In api.ts — your stages map (define in ORDINAL order, not alphabetical)
export const GROWTH_STAGES: Record<Member['growth_stage'], { label: string; bg: string; text: string }> = {
  new:           { label: 'New',           bg: 'bg-growth-1', text: 'text-growth-1-text' },
  connected:     { label: 'Connected',     bg: 'bg-growth-2', text: 'text-growth-2-text' },
  growing:       { label: 'Growing',       bg: 'bg-growth-3', text: 'text-growth-3-text' },
  serving:       { label: 'Serving',       bg: 'bg-growth-4', text: 'text-growth-4-text' },
  leader_ready:  { label: 'Leader-ready',  bg: 'bg-growth-5', text: 'text-growth-5-text' },
}

// In ui.ts — derive the typed key array
const GROWTH_KEYS = Object.keys(GROWTH_STAGES) as Member['growth_stage'][]
```

The `as Member['growth_stage'][]` cast is safe because `Object.keys()` returns `string[]` but we know the keys match the Record's key type. This cast is needed because TypeScript's `Object.keys()` return type is intentionally loose.

## Import Requirements

Add `ChevronRight` to lucide-react imports in the component file:

```tsx
import { ChevronRight } from 'lucide-react'
```

## Contextual Helper Text for Stage Changes

When a form changes a person's stage, add a helper line explaining *why* the field appeared — this is complementary onboarding that works with the popover:

```tsx
{stageChanged && (
  <div>
    <label htmlFor="stage-note" className="mb-1 block text-sm font-medium text-primary-text">
      What changed in their journey?
    </label>
    <p className="text-xs text-muted mb-1.5">
      You moved this person from {STAGES_MAP[member!.growth_stage].label} to
      {STAGES_MAP[form.growth_stage].label}. A brief note helps others
      understand the change.
    </p>
    <textarea ... />
  </div>
)}
```

This turns a confusing conditional field ("why did this textarea appear?") into clear contextual guidance. The `!` non-null assertion on `member` is safe here because `stageChanged` is only true when `member` exists (edit mode).

## Cleanup After Replacement

After replacing all `<span>` growth badges with `<GrowthPathPopover>`:
- Remove `GROWTH_STAGES` import from pages that no longer use it directly (the popover component handles the lookup internally)
- Keep `GROWTH_STAGES` import in pages that still use it for: filter badges, growth-history timeline, form select dropdowns
- The `GROWTH_KEYS` constant should live in the popover component file (or ui.tsx), not be exported separately — it's an internal implementation detail
