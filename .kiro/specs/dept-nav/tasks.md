# Implementation Plan: Department Navigation

## Overview

Restructure sidebar navigation and route tree so every auxiliary team has a dedicated page. Adds a `ComingSoon` component, extracts `TeamRosterCard`, creates `AuxiliaryTeamPage`, registers new routes, updates sidebar labels and Auxiliary section to nested groups, and updates the mobile nav link.

## Tasks

- [x] 1. Add ComingSoon component to ui.tsx
  - Add a `ComingSoon` named export to `frontend/src/lib/ui.tsx`
  - Props: `title: string`, `description?: string`, `coordinator?: string`, `icon?: React.ReactNode`
  - Layout: centered, icon in `bg-primary-light` rounded-xl container, "Coming Soon" badge (`bg-surface-hover text-muted text-xs rounded-full px-3 py-1`), title (`text-xl font-bold text-ink`), description (`text-sm text-muted`), optional coordinator line (`text-xs text-muted`)
  - No action button
  - Exported as named export from `ui.tsx`
  - Requirements: R4

- [x] 2. Extract TeamRosterCard from AuxiliaryPage
  - Depends on: 1
  - In `frontend/src/pages/AuxiliaryPage.tsx`, extract the roster card UI (Initialize Link / Manage Roster button + metadata display) into a named `TeamRosterCard` component
  - Props: `team: TeamMetadata`, `dbMinistries: Ministry[]`, `token: string`, `initializing: string | null`, `onInitialize: (team: TeamMetadata) => void`, `onRosterOpen: (id: number) => void`
  - Replace the existing inline card rendering in `AuxiliaryPage`'s grid with `<TeamRosterCard .../>` — behavior must be identical
  - Export `TeamRosterCard` from `AuxiliaryPage.tsx` so `AuxiliaryTeamPage` can import it
  - Requirements: R5

- [x] 3. Create AuxiliaryTeamPage
  - Depends on: 1, 2
  - Create `frontend/src/pages/AuxiliaryTeamPage.tsx`
  - Uses `useParams<{ dept: string; team: string }>()` and `useOutletContext`
  - Build a slug-to-TeamMetadata lookup map from `TECHNICAL_TEAMS`, `ENVIRONMENTAL_TEAMS`, `ASSOCIATION_TEAMS` using the slug mapping: worship, media, electrical, ushering, kitchen, marshal, arts, landscaping, building, brotherhood, womens, youngpro, youth, kids
  - If team not found: render `<EmptyState title="Team not found" description="This team does not exist." actionLabel="Go to Auxiliary" onAction={() => navigate('/auxiliary/technical/worship')} />`
  - Page header: icon in `bg-primary-light` box, team name, subtitle with coordinator
  - Renders `<TeamRosterCard>` for the matched team with the same initialize/manage-roster logic
  - Below roster card, renders `<ComingSoon title={team.name} description="Department-specific tools for this team will be built here." coordinator={team.coordinator} />`
  - Loads ministry list on mount via `fetchMinistries` (same as `AuxiliaryPage`)
  - Requirements: R2

- [x] 4. Update App.tsx — new routes
  - Depends on: 3
  - Import `AuxiliaryTeamPage` in `App.tsx`
  - Add three routes inside the Shell route:
    - `<Route path="/auxiliary/technical/:team" element={<AuxiliaryTeamPage />} />`
    - `<Route path="/auxiliary/environmental/:team" element={<AuxiliaryTeamPage />} />`
    - `<Route path="/auxiliary/associations/:team" element={<AuxiliaryTeamPage />} />`
  - Change `/auxiliary` redirect from `/auxiliary/technical` to `/auxiliary/technical/worship`
  - Keep the existing `/auxiliary/:tab` route intact (department overview grid stays accessible)
  - Requirements: R3

- [x] 5. Update App.tsx — sidebar section titles and Auxiliary section
  - Depends on: 4
  - Strip all numeric and letter prefixes from section/group title strings in the `sections` array:
    - `'1. About Celebration Church Family'` → `'About Celebration Church Family'`
    - `'2. Family Tree & Life Groups'` → `'Family Tree & Life Groups'`
    - `'3. Administrative Department'` → `'Administrative Department'`
    - `'4. Auxiliary Department'` → `'Auxiliary Department'`
    - `'5. Church Legal Department'` → `'Church Legal Department'`
    - `'A. Economical Department'` → `'Economical Department'`, `'B. Finance Department'` → `'Finance Department'`
    - `'A. Presbytery Department'` → `'Presbytery Department'`, `'B. Church Legalities'` → `'Church Legalities'`
  - Replace the flat auxiliary section (3 items) with the `isComplex: true` nested structure with sub-groups: Technical Department (worship/media/electrical), Environmental Department (ushering/kitchen/marshal/arts/landscaping/building), Church Associations (brotherhood/womens/youngpro/youth/kids)
  - Use Lucide icons: Music (Worship), Video (Media & Sound), Zap (Electrical), HeartHandshake (Ushering), UtensilsCrossed (Kitchen), ShieldCheck (Marshal), Palette (Arts & Design), Trees (Landscaping), Hammer (Building), Users (Brotherhood + Women's), Briefcase (Young Professionals), Sparkles (Youth), Star (Celeb Kids)
  - Import any new icons needed from `lucide-react`
  - Technical sub-group subtitle: `'Coor: Jericho Recacho'`; Auxiliary section subtitle: `"Dep't Head: Ezekiel Manguerra"`
  - Each team path must match the slug mapping from Task 3
  - Requirements: R0, R1

- [x] 6. Update App.tsx — mobile nav Auxiliary link
  - Depends on: 5
  - Change the mobile bottom nav Auxiliary item path from `/auxiliary/technical` to `/auxiliary/technical/worship`
  - Verify the active-match still highlights for any `/auxiliary/*` sub-route using React Router's `isActive` behavior with nested routes
  - Requirements: R6

## Task Dependency Graph

```json
{
  "waves": [
    { "wave": 1, "tasks": ["1"] },
    { "wave": 2, "tasks": ["2"] },
    { "wave": 3, "tasks": ["3"] },
    { "wave": 4, "tasks": ["4"] },
    { "wave": 5, "tasks": ["5"] },
    { "wave": 6, "tasks": ["6"] }
  ]
}
```

## Notes

- All existing routes and pages not listed in this spec must remain unaffected (R7)
- The existing `/auxiliary/:tab` overview grid routes stay intact alongside the new team routes
- `TeamRosterCard` can live in `AuxiliaryPage.tsx` or a separate file — either is acceptable as long as it is exported and importable by `AuxiliaryTeamPage`
- Slug mapping is the source of truth for both sidebar paths (Task 5) and team lookup (Task 3) — they must stay in sync
