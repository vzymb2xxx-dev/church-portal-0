# Department Navigation — Requirements

Derived from `design.md`. Every requirement is directly traceable to a design decision.

---

## R0 — Sidebar Label Format

**What:** Remove all numeric and letter prefixes from sidebar labels. No section title starts with a number, no sub-group label starts with a letter prefix.

**Acceptance criteria:**
- [ ] Top-level section headers read: "About Celebration Church Family", "Family Tree & Life Groups", "Administrative Department", "Auxiliary Department", "Church Legal Department"
- [ ] Admin sub-group labels read: "Economical Department", "Finance Department"
- [ ] Auxiliary sub-group labels read: "Technical Department", "Environmental Department", "Church Associations"
- [ ] Legal sub-group labels read: "Presbytery Department", "Church Legalities"
- [ ] No label contains a leading number (`1.`, `2.`, etc.) or letter prefix (`A.`, `B.`, `C.`)

---

## R1 — Auxiliary Sidebar Expansion

**What:** The "4. Auxiliary Department" sidebar section must show individual team entries under each sub-department group (A. Technical, B. Environmental, C. Church Associations) instead of the three flat department links.

**Acceptance criteria:**
- [ ] Sidebar renders three group labels (A. Technical, B. Environmental, C. Church Associations) under the Auxiliary section header
- [ ] Each group label shows a subtitle with the group coordinator name where applicable
- [ ] A. Technical shows exactly 3 items: Worship Team, Media and Sound Team, Electrical Maintenance
- [ ] B. Environmental shows exactly 6 items: Ushering Team, Kitchen Team, Marshal Team, Arts and Design, Landscaping, Building Maintenance
- [ ] C. Church Associations shows exactly 5 items: Brotherhood, Women's, Young Professionals, Youth Org., Celeb Kids
- [ ] Each item links to `/auxiliary/<dept>/<team>` where dept is `technical`, `environmental`, or `associations`
- [ ] Active link is highlighted with `bg-primary-light text-primary-text` matching existing nav style
- [ ] Clicking a team link navigates to the correct route

---

## R2 — AuxiliaryTeamPage

**What:** A new page component that renders a focused view of a single auxiliary team.

**Acceptance criteria:**
- [ ] Page receives `dept` and `team` params from the URL via `useParams`
- [ ] Page displays the team's name, coordinator, and department as a header
- [ ] Page renders a roster card using the same "Initialize Link / Manage Roster" logic currently in `AuxiliaryPage`
- [ ] Page renders a "Coming Soon" section below the roster card for future team-specific tools
- [ ] If `dept` or `team` params don't match any known team, the page renders a 404-style empty state: "Team not found"
- [ ] Page is accessible at all 14 team routes (3 technical + 6 environmental + 5 associations)

---

## R3 — New Routes in App.tsx

**What:** Register the team-level routes in the router.

**Acceptance criteria:**
- [ ] Route `/auxiliary/technical/:team` renders `AuxiliaryTeamPage`
- [ ] Route `/auxiliary/environmental/:team` renders `AuxiliaryTeamPage`
- [ ] Route `/auxiliary/associations/:team` renders `AuxiliaryTeamPage`
- [ ] Existing routes `/auxiliary/:tab` still work (the department overview grid stays accessible)
- [ ] `/auxiliary` redirects to `/auxiliary/technical/worship` (first team in section)

---

## R4 — ComingSoon Component

**What:** A reusable component in `ui.tsx` for pages/sections not yet built.

**Acceptance criteria:**
- [ ] Component accepts `title: string`, `description?: string`, `coordinator?: string`, `icon?: React.ReactNode` props
- [ ] Renders a centered layout with the icon in a `bg-primary-light` rounded container
- [ ] Renders a "Coming Soon" badge with `bg-surface-hover text-muted` styling
- [ ] Title uses `text-xl font-bold text-ink`
- [ ] Description uses `text-sm text-muted`
- [ ] Coordinator line (when provided) uses `text-xs text-muted`
- [ ] Exported from `ui.tsx` as a named export

---

## R5 — TeamRosterCard Extraction

**What:** The roster card logic (Initialize Link + Manage Roster) in `AuxiliaryPage` is extracted into a reusable sub-component so `AuxiliaryTeamPage` can use it without code duplication.

**Acceptance criteria:**
- [ ] A `TeamRosterCard` component is defined (can be in `AuxiliaryPage.tsx` or a new file)
- [ ] `TeamRosterCard` accepts `team: TeamMetadata`, `dbMinistries: Ministry[]`, `token: string`, `onInitialize: () => void`, `onRosterOpen: (id: number) => void`, `initializing: string | null` as props
- [ ] `AuxiliaryPage` uses `TeamRosterCard` in its grid (behavior unchanged)
- [ ] `AuxiliaryTeamPage` uses `TeamRosterCard` for the same roster functionality
- [ ] No duplication of the initialize / manage-roster button logic

---

## R6 — Mobile Bottom Nav Update

**What:** The Auxiliary entry in the mobile bottom tab bar links to the first team page.

**Acceptance criteria:**
- [ ] Mobile nav Auxiliary item links to `/auxiliary/technical/worship`
- [ ] Auxiliary item remains active (highlighted) when on any `/auxiliary/*` sub-route

---

## R7 — Existing Pages Unaffected

**What:** All pages not mentioned in this spec continue to work exactly as before.

**Acceptance criteria:**
- [ ] `/about/:tab` still renders `AboutPage`
- [ ] `/admin/economical/:tab` still renders `EconomicalDeptPage`
- [ ] `/legal/:tab` still renders `LegalPage`
- [ ] `/giving`, `/finance`, `/finance-reports` still render their respective pages
- [ ] `/members`, `/households`, `/hierarchy`, `/groups` still render correctly
- [ ] Orphaned legacy routes (`/prayer-requests`, `/ministries`, `/discipleship`, `/events`, `/schedule`, `/analytics`) still render their pages (just not linked from nav)
