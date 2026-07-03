---
target: Gen Data Monitoring
total_score: 16
p0_count: 0
p1_count: 3
timestamp: 2026-07-03T07-10-01Z
slug: frontend-src-pages-datamonitoringpage-tsx
---
Method: dual-agent (A: 019f26cb-1cb7-75b1-843c-d2c2b790d44b - B: 019f26cb-69cf-7321-a586-841943dfa376)

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | Kenosis has loading/error states, but local boards give no saved/unsaved or undo feedback. |
| 2 | Match System / Real World | 2 | Ministry terms such as BHS, Three F, Kenosis, ANT, OX, and MTC assume internal knowledge. |
| 3 | User Control and Freedom | 2 | Users can move items forward/back, but accidental milestone/category edits lack undo. |
| 4 | Consistency and Standards | 2 | The fixed data palette is improving, but the hero/KPI treatment diverges from the quieter product UI. |
| 5 | Error Prevention | 1 | One-click status changes are easy to trigger without review, confirmation, or recovery. |
| 6 | Recognition Rather Than Recall | 2 | Tabs and labels are visible, but acronyms and color meaning require memory. |
| 7 | Flexibility and Efficiency | 2 | Search/filter/sort exist in places, but bulk workflows and fast correction paths are limited. |
| 8 | Aesthetic and Minimalist Design | 1 | Gradients, hero metrics, KPI rows, cards, kanbans, and tables compete for attention. |
| 9 | Error Recovery | 1 | Kenosis API errors are shown, but local-state mistakes and form failures have little recovery guidance. |
| 10 | Help and Documentation | 1 | There is no inline help for ministry frameworks or local-vs-persistent data. |
| **Total** | | **16/40** | **Poor: useful foundation, but the surface needs a focused UX pass before it feels trustworthy.** |

## Anti-Patterns Verdict

**LLM assessment**: Borderline AI-dashboard. The page is functionally rich and grounded in church ministry concepts, but the visual layer leans on saturated gradients, tiny uppercase eyebrows, hero metrics, repeated KPI cards, `font-black`, and decorative multi-color progress bars. Those choices conflict with the product's "quiet confidence" and "people over data" principles.

**Deterministic scan**: The detector returned valid JSON with 0 findings for `frontend/src/pages/DataMonitoringPage.tsx`. It did not flag banned side-stripe borders, gradient text, ghost cards, or other hard anti-patterns.

**Visual overlays**: No user-visible overlay is available. Browser-control tools were not exposed to the assessment, and the local frontend reachability check was blocked by the sandbox, so this critique uses source inspection and detector output instead of screenshots.

## Overall Impression

General Data Monitoring has real utility: staff can see outreach, follow-up, discipleship health, and Kenosis admission in one place. The biggest opportunity is to make it feel less like a command-center dashboard and more like a confident pastoral workflow: calmer hierarchy, safer edits, clearer language, and category colors that support rather than carry meaning.

## What's Working

- The new fixed data-category palette is the right move. It prevents user-selected brand accents from making adjacent categories collapse into similar blue/green hues.
- The tab structure makes the four major monitoring areas discoverable, and Kenosis has stronger operational affordances: search, filter, sort, loading, error, and empty states.
- The page often foregrounds member names, leaders, relationships, and groups rather than only aggregate numbers, which supports the product principle of people over data.

## Priority Issues

**[P1] Visual register is louder than the product promise**
Why it matters: The page uses saturated gradient hero banners, radial decoration, large stats, uppercase eyebrows, and heavy typography in a product that is supposed to feel calm, warm, and trustworthy for church staff.
Fix: Replace hero banners with quieter section headers, compact summary chips, and restrained data accents. Keep brand color for actions and active state, not report decoration.
Suggested command: `$impeccable quieter Gen Data Monitoring`

**[P1] Monitoring views mutate data too casually**
Why it matters: Prayer milestones, follow-up board movement, and Three F categorization all change state on one click. Staff can misclassify someone or move a visitor with no clear undo or saved-state feedback.
Fix: Add undo toasts, explicit success feedback, and clearer state copy such as "Saved locally" or "Updated." For more sensitive moves, consider a lightweight review action instead of instant mutation.
Suggested command: `$impeccable harden Gen Data Monitoring`

**[P1] The page combines four different workflows under one vague label**
Why it matters: Prayer for 3, Follow-up, Three F, and Kenosis Admission are not just reports; some are active management boards and one is a read-only admission table. Users have to infer the mental model.
Fix: Rename or group the tabs by purpose: Outreach, Consolidation, Discipleship Health, and Training Admission. Consider separating active management from read-only reporting.
Suggested command: `$impeccable shape Gen Data Monitoring`

**[P2] Color meaning resets between tabs**
Why it matters: The fixed palette avoids hue collisions, but `data-1` can mean Praying, New Visitor, Foundational, or DOVE depending on the tab. Color still risks becoming a memory test.
Fix: Use color as secondary emphasis. Pair every category with stable labels/icons, reduce multi-hue gradients, and avoid relying on hue alone for meaning.
Suggested command: `$impeccable colorize Gen Data Monitoring`

**[P2] Small text and icon-only controls are fragile for older users**
Why it matters: Church staff and volunteers may include older adults or keyboard users. `text-[9px]`, `text-[10px]`, arrow-only move-back buttons, and hover-scale controls reduce confidence and precision.
Fix: Raise minimum label sizes, add visible text to move controls where space allows, keep focus rings on all text buttons, and ensure touch targets remain at least 44px on mobile.
Suggested command: `$impeccable audit Gen Data Monitoring`

## Persona Red Flags

**Alex (Power User)**: Alex can scan tabs quickly, but all four surfaces shout at similar intensity, so there is no clear "what needs action now" path. Bulk correction is also missing for repeated categorization or follow-up moves.

**Sam (Accessibility-Dependent User)**: Sam gets many explicit focus rings, which is good, but dense tiny labels, color-heavy chips, hover scale, and arrow-only buttons make the workflow harder to operate by keyboard or at high zoom.

**Jordan (First-Timer / New Church Staff)**: Jordan sees BHS, Three F, Kenosis, ANT, OX, LION, and MTC without explanation. The page asks them to understand internal ministry frameworks before they can confidently act.

**Church Admin / Ministry Coordinator**: This user needs trust that people records are accurate. The current local-storage boards and instant state changes may feel informal unless the UI clearly explains persistence and recovery.

## Minor Observations

- `KenossisAdmissionStatus` has a component-name typo. It is not user-facing, but it weakens craft and searchability.
- "Planted" may be meaningful internally, but "In Life Group" is clearer and already appears elsewhere in the board.
- The `Clear filter` button removes the default outline without an obvious replacement focus ring.
- The top-border category accents are acceptable here; they are not the banned side-stripe pattern.
- Contrast evidence from the data tokens looks healthy in light mode; sampled category text pairs were comfortably above WCAG body-text thresholds.

## Questions to Consider

- Should this page feel like a command center, or like a pastoral care notebook that helps staff notice people gently?
- If color were removed, would staff still understand every stage and priority?
- Is "General Data Monitoring" the right name if the page is also where ministry decisions are made?
- Which changes should be persisted to the backend, and which are only local planning aids?
