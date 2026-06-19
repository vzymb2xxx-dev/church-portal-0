---
timestamp: 2026-06-19T00-02-37Z
slug: charts-displays-and-colors
---
# Design Critique — charts-displays-and-colors

## Design Health Score (Charts & Color Subsystem)

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3 | Donut slices hard to distinguish without hovering |
| 2 | Match System / Real World | 3 | Domain colors ✓; donut doesn't match church staff mental model |
| 3 | User Control and Freedom | 2 | No click-to-filter or drill-down |
| 4 | Consistency and Standards | 4 | Badge→chart color continuity; dark mode seamless |
| 5 | Recognition Rather Than Recall | 2 | Adjacent slices L within 0.04 indistinguishable |
| 6 | Flexibility and Efficiency | 1 | No click-to-filter, zoom, or export |
| 7 | Aesthetic and Minimalist Design | 3 | Clean donuts; but donut is AI reflex for breakdowns |
| 8 | Help and Documentation | 3 | sr-only tables excellent; no color guide for visual users |
| **Total (8/32)** | | **21/32** | **Moderate** |

(H5 Error Prevention and H9 Error Recovery n/a for read-only displays.)

## Anti-Patterns Verdict

**LLM assessment**: Two AI reflexes: (1) donut/pie for categorical breakdown — saturated AI default; church staff think in lists, not pie slices. (2) side-by-side donut pair — standard AI composition for "two breakdowns."

Color system is genuinely well-crafted and NOT AI reflex: pure white bg (no cream trap), coral primary, teal growth progression, proper dark mode contrast.

**Deterministic scan**: Clean — 0 findings.

**Visual overlays**: Browser visual inspection unavailable.

## Overall Impression

Color system excellent — OKLCH throughout, identity-preserving, no cream trap. Accessibility architecture thorough. But chart format (donut) is AI reflex, and badge colors lack perceptual distance for chart segments. Biggest opportunity: replace donuts with more readable format.

## What's Working

1. **OKLCH color system** — pure white bg, coral primary h=40, teal growth h=165, dark mode properly tuned, tinted neutrals at 0.010-0.015 chroma.
2. **Accessibility architecture** — ChartFigure + sr-only figcaption + CountTable with caption/thead. Screen readers get complete data.
3. **Theme-aware color resolution** — useChartTheme resolves CSS vars at runtime, re-memos on data-theme change.

## Priority Issues

### [P1] Donut charts are AI-first-reflex for categorical breakdowns
- Church staff think in lists. Donuts require hovering for exact counts. AI reflex.
- Fix: Replace with horizontal bar list (thin bars with labels + counts inline). Keep domain colors.
- Suggested command: /impeccable craft or /impeccable bolder

### [P1] Badge colors lack perceptual distance for chart segments
- Status slices L within 0.04 (0.960 vs 0.920) nearly indistinguishable. Growth first two steps same problem.
- Fix: If keeping donuts, increase chroma spread for chart-specific colors. If switching to bar lists, badge colors work fine with text labels.
- Suggested command: /impeccable colorize

### [P2] Dark mode growth-5 badge contrast borderline
- growth-5-text L=0.600 on growth-5-bg L=0.350. L diff 0.250 ≈ 4.5:1 — borderline for 12px text.
- Fix: Increase growth-5-text L to 0.650 or decrease bg L to 0.300.
- Suggested command: /impeccable audit

### [P2] No click-to-filter from chart slices
- Charts purely decorative. Clicking "Visitor" slice should filter member list.
- Fix: Add onClick handlers to donut segments → navigate to /members?status=visitor.
- Suggested command: /impeccable craft

### [P3] resolveCSSColor probe approach fragile
- Returns empty string if CSS vars not loaded at mount time. useMemo only triggers on data-theme change.
- Fix: Add hardcoded fallback colors for each segment. Or MutationObserver for style changes.
- Suggested command: /impeccable harden

## Cognitive Load

3 failures = Moderate. Two donuts present 8 data points simultaneously. Must remember color→category mapping from legend. Basic counts hidden behind tooltip.

## Persona Red Flags

**Pastor Maria**: Can't quickly answer "how many visitors?" without hovering ✗. Legend below chart requires eye travel ✗. Warm-tinted segments blend together ✗.
**Admin Jordan**: No click-to-filter ✗. Charts show raw counts not actionable info ✗. Can't export chart data ✗.

## Minor Observations

- ChartFigure + CountTable accessibility textbook-correct
- sr-only prose summary ("Visitor: 2, Attendee: 13, Member: 100") excellent — provides exact numbers in readable format
- Themed tooltips match app visual language
- borderRadius: 4 on donut segments — modern feel
- cutout: 65% proper donut but center is empty (could show total count)
- Bar chart uses single color (growth-3) — clean
- stepSize: 1 prevents fractional Y-axis labels
- @media prefers-color-scheme: dark fallback thorough
- formatMonthKey creates readable "June 2026" for sr-only, "Jun" for visual — dual-format serves both audiences

## Questions to Consider

- What if status breakdown were inline list "2 visitors · 13 attendees · 100 members" with colored dots?
- What if clicking donut slice navigated to filtered member list?
- What if donut center showed total count ("115") with contextual label?
- Is "Restrained" color strategy right for charts, or should charts use more saturated categorical colors?
