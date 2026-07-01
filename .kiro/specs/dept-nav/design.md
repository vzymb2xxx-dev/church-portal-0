# Department Navigation — Design Spec

## Overview

Restructure the sidebar navigation and route tree so every item in `nav.txt` has a dedicated, reachable page. Existing pages are renamed/repositioned into the correct department slot. Missing pages get a consistent "Coming Soon" empty state.

---

## Navigation Structure (sidebar)

The sidebar already has a collapsible section per top-level department. This spec completes the tree by adding missing sub-items and expanding the Auxiliary section to show individual teams.

```
Dashboard  ← always pinned at top

About Celebration Church Family
   ├── Constitution         /about/constitution   ✅ exists
   ├── Podcast              /about/podcast         ✅ exists
   ├── Photos               /about/photos          ✅ exists
   └── Videos               /about/videos          ✅ exists

Celeb Family Tree & Life Groups
   ├── Members              /members               ✅ exists
   ├── Households           /households            ✅ exists
   ├── Family Tree          /hierarchy             ✅ exists
   └── Life Groups          /groups                ✅ exists

Administrative Department
   Dep't Head: Ralph Bucao

   Economical Department
   Coor: Ralph Bucao · Ass: Jenilyn Magadia
   ├── New Life Journey Class    /admin/economical/nlj        ✅ exists (tab in EconomicalDeptPage)
   ├── Kenosis Leadership        /admin/economical/kenosis    ✅ exists (tab)
   └── General Data Monitoring   /admin/economical/monitoring ✅ exists (tab)

   Finance Department
   Coor: Mhell Serdeña · Ass: Ailene Tumobo · Staff: Jenilyn Magadia, Alon Bantatua
   ├── Giving / Tithes           /giving             ✅ exists (role-gated)
   ├── Funds & Expenses          /finance            ✅ exists (role-gated)
   └── Finance Reports           /finance-reports    ✅ exists (role-gated)

Auxiliary Department
   Dep't Head: Ezekiel Manguerra

   Technical Department
   Coor: Jericho Recacho
   ├── Worship Team              /auxiliary/technical/worship       🆕 coming soon
   ├── Media and Sound Team      /auxiliary/technical/media         🆕 coming soon
   └── Electrical Maintenance    /auxiliary/technical/electrical    🆕 coming soon

   Environmental Department
   ├── Ushering Team             /auxiliary/environmental/ushering  🆕 coming soon
   ├── Kitchen Team              /auxiliary/environmental/kitchen   🆕 coming soon
   ├── Marshal Team              /auxiliary/environmental/marshal   🆕 coming soon
   ├── Arts and Design           /auxiliary/environmental/arts      🆕 coming soon
   ├── Landscaping               /auxiliary/environmental/landscaping 🆕 coming soon
   └── Building Maintenance      /auxiliary/environmental/building  🆕 coming soon

   Church Associations
   ├── Brotherhood               /auxiliary/associations/brotherhood  🆕 coming soon
   ├── Women's                   /auxiliary/associations/womens       🆕 coming soon
   ├── Young Professionals       /auxiliary/associations/youngpro     🆕 coming soon
   ├── Youth Org.                /auxiliary/associations/youth        🆕 coming soon
   └── Celeb Kids                /auxiliary/associations/kids         🆕 coming soon

Church Legal Department

   Presbytery Department
   Coor: Jericho Recacho
   (sub-items handled as tabs inside LegalPage — single sidebar entry)

   Church Legalities
   Coor: Church Attorney
   (sub-items handled as sections inside LegalPage — single sidebar entry)
```

**Note on Presbytery sub-tabs:** Record Keeping, Case Study, Baby Dedication, Water Baptism, and Ordination are already tabs within `LegalPage` at `/legal/presbytery`. A single sidebar entry is the right granularity — no need to explode them into separate nav links.

---

## Auxiliary Navigation Expansion (key design change)

Currently the Auxiliary sidebar section shows 3 flat items:
```
Technical Department
Environmental Department
Church Associations Department
```

After this spec, each becomes a sub-group label with individual team entries underneath:

```
Auxiliary Department
  ├─ Technical Department          [sub-group label, no link]
  │   ├── Worship Team
  │   ├── Media and Sound Team
  │   └── Electrical Maintenance
  ├─ Environmental Department      [sub-group label, no link]
  │   ├── Ushering Team
  │   ├── Kitchen Team
  │   ├── Marshal Team
  │   ├── Arts and Design
  │   ├── Landscaping
  │   └── Building Maintenance
  └─ Church Associations           [sub-group label, no link]
      ├── Brotherhood
      ├── Women's
      ├── Young Professionals
      ├── Youth Org.
      └── Celeb Kids
```

Team links navigate to `/auxiliary/<dept>/<team>`. The existing `/auxiliary/:tab` overview routes stay intact as fallback redirects.

---

## Route Architecture

### New routes added to App.tsx

```
/auxiliary/technical/:team       → AuxiliaryTeamPage (new)
/auxiliary/environmental/:team   → AuxiliaryTeamPage (new)
/auxiliary/associations/:team    → AuxiliaryTeamPage (new)
```

`AuxiliaryTeamPage` receives `dept` and `team` slug from `useParams`, looks up the matching `TeamMetadata`, and renders the team's roster card plus a Coming Soon section for future tools.

The existing `/auxiliary/:tab` routes are kept — the overview grid (`AuxiliaryPage`) remains accessible. `/auxiliary` redirects to `/auxiliary/technical/worship`.

---

## Coming Soon Component (shared)

A reusable `ComingSoon` component added to `ui.tsx`:

```tsx
<ComingSoon
  title="Worship Team"
  description="This page is under development."
  coordinator="Jericho Recacho"
  icon={<Music size={32} />}
/>
```

Visual design:
- Centered layout, large icon in a `bg-primary-light` rounded-xl container
- "Coming Soon" badge: `bg-surface-hover text-muted text-xs rounded-full px-3 py-1`
- Title: `text-xl font-bold text-ink`
- Description: `text-sm text-muted`
- Coordinator line (optional): `text-xs text-muted`
- No action button

---

## Sidebar Nav Changes in App.tsx

### Section title strings — remove all numbering

All five top-level section titles drop their numeric prefix and all sub-group labels drop their letter prefix:

| Before | After |
|--------|-------|
| `'1. About Celebration Church Family'` | `'About Celebration Church Family'` |
| `'2. Family Tree & Life Groups'` | `'Family Tree & Life Groups'` |
| `'3. Administrative Department'` | `'Administrative Department'` |
| `'A. Economical Department'` | `'Economical Department'` |
| `'B. Finance Department'` | `'Finance Department'` |
| `'4. Auxiliary Department'` | `'Auxiliary Department'` |
| `'A. Technical Department'` | `'Technical Department'` |
| `'B. Environmental Department'` | `'Environmental Department'` |
| `'C. Church Associations'` | `'Church Associations'` |
| `'5. Church Legal Department'` | `'Church Legal Department'` |
| `'A. Presbytery Department'` | `'Presbytery Department'` |
| `'B. Church Legalities'` | `'Church Legalities'` |

### Auxiliary section replacement

Replace the current flat auxiliary section with the `isComplex: true` nested structure:

```ts
{
  key: 'auxiliary',
  title: 'Auxiliary Department',
  subtitle: "Dep't Head: Ezekiel Manguerra",
  isComplex: true,
  groups: [
    {
      title: 'Technical Department',
      subtitle: 'Coor: Jericho Recacho',
      items: [
        { path: '/auxiliary/technical/worship',     label: 'Worship Team',           icon: <Music .../> },
        { path: '/auxiliary/technical/media',        label: 'Media & Sound Team',     icon: <Video .../> },
        { path: '/auxiliary/technical/electrical',   label: 'Electrical Maintenance', icon: <Zap .../> },
      ]
    },
    {
      title: 'Environmental Department',
      items: [
        { path: '/auxiliary/environmental/ushering',    label: 'Ushering Team',        icon: <HeartHandshake .../> },
        { path: '/auxiliary/environmental/kitchen',     label: 'Kitchen Team',         icon: <UtensilsCrossed .../> },
        { path: '/auxiliary/environmental/marshal',     label: 'Marshal Team',         icon: <ShieldCheck .../> },
        { path: '/auxiliary/environmental/arts',        label: 'Arts & Design',        icon: <Palette .../> },
        { path: '/auxiliary/environmental/landscaping', label: 'Landscaping',          icon: <Trees .../> },
        { path: '/auxiliary/environmental/building',    label: 'Building Maintenance', icon: <Hammer .../> },
      ]
    },
    {
      title: 'Church Associations',
      items: [
        { path: '/auxiliary/associations/brotherhood', label: 'Brotherhood',          icon: <Users .../> },
        { path: '/auxiliary/associations/womens',      label: "Women's",              icon: <Users .../> },
        { path: '/auxiliary/associations/youngpro',    label: 'Young Professionals',  icon: <Briefcase .../> },
        { path: '/auxiliary/associations/youth',       label: 'Youth Org.',           icon: <Sparkles .../> },
        { path: '/auxiliary/associations/kids',        label: 'Celeb Kids',           icon: <Star .../> },
      ]
    }
  ]
}
```

---

## AuxiliaryTeamPage — Component Design

File: `frontend/src/pages/AuxiliaryTeamPage.tsx`

```
┌──────────────────────────────────┐
│  [Icon]  Team Name               │
│          Dept · Coordinator      │
└──────────────────────────────────┘

┌──────────────────────────────────┐
│  Ministry Roster Card             │
│  [If linked]  N members · Manage Roster → │
│  [If not linked]  Initialize Link │
└──────────────────────────────────┘

┌──────────────────────────────────┐
│  🚧  Coming Soon                  │
│  Department-specific tools for   │
│  this team will be built here.   │
└──────────────────────────────────┘
```

The roster card is extracted from `AuxiliaryPage` into a `TeamRosterCard` component shared between the overview grid and this focused page.

---

## Mobile Bottom Nav

The bottom tab bar stays at 6 items. The Auxiliary entry updates its link:

```
/auxiliary/technical  →  /auxiliary/technical/worship
```

The active state still highlights for any `/auxiliary/*` sub-route.

---

## Orphaned Pages (no change)

These exist but are not in nav.txt. They stay as direct-URL-accessible routes with no sidebar entry:

- `/prayer-requests`, `/ministries`, `/discipleship`, `/events`, `/schedule`, `/analytics`

---

## Files Changed

| File | Change |
|------|--------|
| `frontend/src/App.tsx` | Strip numbering from section titles; replace auxiliary section with nested groups; add `/auxiliary/:dept/:team` routes; update mobile nav link |
| `frontend/src/pages/AuxiliaryTeamPage.tsx` | New — focused single-team page |
| `frontend/src/lib/ui.tsx` | Add `ComingSoon` named export |
| `frontend/src/pages/AuxiliaryPage.tsx` | Extract `TeamRosterCard` as reusable component |

## What Does NOT Change

- `EconomicalDeptPage`, `LegalPage`, `AboutPage`, Finance pages, Members/Households/Hierarchy/Groups
- The collapsible sidebar pattern and all existing routes
