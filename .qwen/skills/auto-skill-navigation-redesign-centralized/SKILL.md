---
name: navigation-redesign-centralized
description: Redesign a monolithic inline sidebar nav into a centralized typed config + shared DepartmentPage/ListSection components — 2-layer limit, search filter, collapse-all toggle, mobile hamburger drawer, status badges for coming-soon items.
source: auto-skill
extracted_at: '2026-07-03T02:02:45.039Z'
---

# Navigation Redesign: Centralized Config + Shared Page Shells

## When This Applies

- A React SPA has a monolithic Shell component with 200+ lines of inline nav config (sections, groups, items, icons as JSX)
- Navigation depth is inconsistent (some sections 2-layer, some 3-layer) and needs flattening to a strict 2-layer limit
- Each department page reimplements its own tab bar boilerplate (header + icon tabs + content area)
- Mobile nav is a flat bottom tab bar that only exposes curated root routes, not the full tree
- Nav items lack status indicators for "coming soon" / "ongoing" pages

## Architecture

### 1. Extract inline nav config → typed module (`lib/nav.ts`)

Move all nav definitions out of the Shell component into a typed module. Icons are stored as `LucideIcon` component references (not JSX elements) so they can be rendered by consumers.

```typescript
import type { LucideIcon } from 'lucide-react'
import { BookOpen, Users, /* ... */ } from 'lucide-react'

export type NavStatus = 'active' | 'ongoing' | 'coming_soon'

export interface NavItem {
  path: string
  label: string
  icon: LucideIcon
  status?: NavStatus
  requiresPermission?: 'view_giving'
}

export interface NavSubDept {
  label: string
  subtitle?: string
  items: NavItem[]
}

export interface NavDepartment {
  key: string
  title: string
  subtitle?: string
  icon: LucideIcon
  basePath: string
  items?: NavItem[]           // flat items (no sub-departments)
  subDepartments?: NavSubDept[] // grouped items (2nd layer)
}
```

Key design choices:
- **Icons as component refs, not JSX** — `<BookOpen size={18} />` in the config couples it to a specific size; storing `BookOpen` lets each render site pick its own size
- **`items` vs `subDepartments`** — departments either have flat items OR grouped sub-departments, never both. This enforces the 2-layer limit
- **`requiresPermission`** — declarative permission gating; `getVisibleDepartments(canViewGiving)` filters at config level
- **`status`** — `ongoing` / `coming_soon` badges shown in nav and on tabs

Helper functions for the sidebar:
- `getVisibleDepartments(canViewGiving)` — filters out items the user can't see
- `getAllFlatItems()` — flattens the tree for search
- `filterFlatItems(query, canViewGiving)` — case-insensitive search across label + department title + sub-department label
- `statusLabel(status)` / `statusBadgeClass(status)` — badge rendering helpers

### 2. Shared DepartmentPage component (`lib/DepartmentPage.tsx`)

Replaces per-page tab bar boilerplate. Each department page used to have ~40 lines of header + tab bar + conditional content. Now:

```tsx
import { DepartmentPage, type DeptTabGroup } from '../lib/DepartmentPage'

const tabGroups: DeptTabGroup[] = [{
  items: [
    { key: 'presbytery', label: 'Presbytery', icon: Shield, status: 'ongoing' },
    { key: 'legalities', label: 'Church Legalities', icon: Scale, status: 'ongoing' },
  ],
}]

return (
  <DepartmentPage
    title="Church Legal Department"
    subtitle="Governance, ordinances, compliance"
    icon={Scale}
    tabGroups={tabGroups}
    activeTab={tab}
    onTabChange={(key) => navigate(`/legal/${key}`)}
  >
    {tab === 'presbytery' && <PresbyterySection />}
    {tab === 'legalities' && <LegalitiesSection />}
  </DepartmentPage>
)
```

The component renders:
- **Desktop tab bar** — `border-b-2` active state, icon + label, status badges, grouped by sub-department with dividers
- **Mobile tab bar** — horizontal scroll, icon + tiny label, `min-w-[4.5rem]` per tab, `bg-primary-light` active state
- **Department header** — icon in `rounded-xl bg-primary-light`, title + subtitle

### 3. Shell rewrite — search, collapse-all, mobile drawer

The Shell is split into a `SidebarContent` component (shared between desktop sidebar and mobile drawer) and a thin `Shell` wrapper.

**Search filter:**
- Input in sidebar header, replaces accordion view when typing
- Results show flat items with status badges
- Empty state: "No matches for '{query}'"

**Collapse-all / Expand-all:**
- Button below search input
- `allCollapsed` computed via `useMemo` checking `openSections` state
- Toggle: if all collapsed → set all open; if any open → clear all (close everything)

**Mobile hamburger drawer (replaces bottom tab bar):**
- Hamburger button in mobile top bar (`md:hidden`)
- Drawer: `fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw]`, slide-in via `drawerIn` keyframe animation
- Backdrop: `fixed inset-0 z-50 bg-ink/30`, fade-in via `fadeIn` keyframe
- `onNavigate` callback closes drawer when a NavLink is clicked
- `SidebarContent` is shared between desktop `<aside>` and mobile drawer

CSS keyframes needed in `index.css`:
```css
@keyframes drawerIn {
  from { transform: translateX(-100%); }
  to   { transform: translateX(0); }
}
@keyframes fadeIn {
  from { opacity: 0; }
  to   { opacity: 1; }
}
```

### 4. Shared ListSection component (`lib/ListSection.tsx`)

Generic `<ListSection<T>>` for standardized CRUD list sections within tab content. Provides:
- Title + subtitle header with record count
- Search input (with `searchAccessor`)
- Category filter dropdown (with `categories` + `categoryAccessor`)
- Sortable column headers (via existing `SortHeader` component)
- Pagination (prev/next + page count)
- Full row click → `onRowSelect` callback (for detail modal)
- Per-row edit/delete icon buttons
- Desktop table + mobile card layout (responsive)
- Loading skeleton, empty state, coming-soon badge

## Migration Approach

Migrating an existing department page to use `DepartmentPage`:

1. **Add imports** — `import { DepartmentPage, type DeptTabGroup } from '../lib/DepartmentPage'`
2. **Build tabGroups** — convert the existing tab buttons array to `DeptTabGroup[]` format (icon as component ref, not JSX)
3. **Replace return block** — the `<div className="space-y-6">` + header + tab bar → `<DepartmentPage ...>`. Keep the `{tab === 'x' && <Section />}` content blocks as children
4. **Fix closing tags** — the old `</div></div>` becomes `</div></DepartmentPage>`
5. **Delete local TabButton helper** — if the page had its own `TabButton` component (common pattern), delete it; `DepartmentPage` handles tab rendering internally

### Route-based vs state-based tab switching

Both patterns work with `DepartmentPage`'s `onTabChange` callback:
- **Route-based** (`useParams` + `useNavigate`): tabs change the URL (`/legal/:tab`). Pass `onTabChange={(key) => navigate(\`/legal/${key}\`)}`. Used by LegalPage, AboutPage, EconomicalDeptPage, AuxiliaryPage.
- **State-based** (`useState<Tab>`): tabs switch local state without URL changes. Pass `onTabChange={(key) => setTab(key as Tab)}`. Used by DiscipleshipPage.

No change to `DepartmentPage` is needed for either pattern — the `activeTab` and `onTabChange` props abstract the difference.

## Gotchas (learned the hard way)

### Collapse-all toggle: state initialization bug

**The trap:** Initialize `openSections = {}` (empty object), render with `isOpen = openSections[key] ?? true` (default open). Now `allCollapsed` checks `!openSections[key]` — `undefined` is falsy, so it returns `true` even though every section is visually open. Clicking "Collapse all" sets `{}`, which falls back to `?? true` = still open. The button is permanently stuck.

**The fix:** Use explicit boolean values throughout — never rely on `?? true` defaults.
```tsx
// Initialize all departments explicitly to true
const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
  const init: Record<string, boolean> = {}
  getVisibleDepartments(true).forEach(d => { init[d.key] = true })
  return init
})

// Check === false, not falsy
const allCollapsed = useMemo(
  () => departments.every(d => openSections[d.key] === false),
  [departments, openSections]
)

// Collapse sets all to false explicitly, NOT {}
function toggleAllCollapsed() {
  setOpenSections(prev => {
    const target = departments.every(d => prev[d.key] === false)
    const all: Record<string, boolean> = {}
    departments.forEach(d => { all[d.key] = !target })
    return all
  })
}

// isOpen checks !== false, not ?? true
const isOpen = openSections[dept.key] !== false
```

### memo() on SidebarContent defeated by unstable props

Wrapping `SidebarContent` in `React.memo()` is useless if the parent recreates function props or builds a fresh object literal on every render. All three must be stabilized:

```tsx
// ✅ Functions wrapped in useCallback
const toggleSection = useCallback((key: string) => {
  setOpenSections(prev => ({ ...prev, [key]: !(prev[key] ?? true) }))
}, [])

const toggleAllCollapsed = useCallback(() => {
  setOpenSections(prev => {
    const target = departments.every(d => prev[d.key] === false)
    const all: Record<string, boolean> = {}
    departments.forEach(d => { all[d.key] = !target })
    return all
  })
}, [departments])

// ✅ Props object wrapped in useMemo
const sidebarProps = useMemo(() => ({
  user, settings, theme, cycleTheme, onLogout,
  searchQuery, setSearchQuery, departments, openSections,
  toggleSection, allCollapsed, toggleAllCollapsed,
}), [user, settings, theme, cycleTheme, onLogout, searchQuery,
     departments, openSections, toggleSection, allCollapsed, toggleAllCollapsed])
```

Without `useCallback` on the toggle functions, every Shell render creates new function references → `memo()` always re-renders. Without `useMemo` on `sidebarProps`, the spread `{...sidebarProps}` passes a new object every time → same problem.

### JSX nesting when replacing return blocks

When replacing a page's `return (<div>...</div>)` with `return (<DepartmentPage>...</DepartmentPage>)`, the closing tags must match. The most common error is replacing the wrong `</div></div>` pair — pages often have multiple nested wrapper divs, and editing the wrong one breaks the file. Always:
1. Read the full return block before editing to identify all `</div>` nesting levels
2. Check that `</DepartmentPage>` replaces the outermost wrapper's closing tag
3. The inner content div (`<div className="space-y-6">`) stays as-is — it becomes children of `<DepartmentPage>`
4. If the page has helper components (like a local `TabButton`), find where those end and ensure you're not accidentally modifying their closing tags

### useEffect for pagination reset triggers lint error

The React 19 ESLint rule `react-hooks/set-state-in-effect` flags calling `setPage(0)` inside `useEffect` when search/filter changes. Use React's "adjusting state during render" pattern instead:

```tsx
// ❌ Lint error: setState in effect
useEffect(() => { setPage(0) }, [search, activeCategory])

// ✅ Render-time state adjustment (React 19 pattern)
const [prevFilters, setPrevFilters] = useState({ search: '', activeCategory: 'all' })
if (prevFilters.search !== search || prevFilters.activeCategory !== activeCategory) {
  setPrevFilters({ search, activeCategory })
  setPage(0)
}
```

This is safe because React re-runs the component immediately with the updated state before committing — no extra render visible to the user.

### ReturnType for useTheme prop typing

When extracting sidebar content into a separate component, the `theme` and `cycleTheme` props from `useTheme()` need typing. Use `ReturnType` to avoid importing the `Theme` type:

```tsx
theme: ReturnType<typeof useTheme>['theme']
cycleTheme: ReturnType<typeof useTheme>['cycleTheme']
```

## Checklist

- [ ] `lib/nav.ts` created (typed config, status flags, permission gating, search/filter helpers)
- [ ] `lib/DepartmentPage.tsx` created (desktop tabs, mobile icon tabs, header)
- [ ] `lib/ListSection.tsx` created (search, filter, sort, pagination, row actions, responsive)
- [ ] `index.css` — `drawerIn` and `fadeIn` keyframes added
- [ ] `App.tsx` Shell rewritten — `SidebarContent` extracted (memo'd), search filter, collapse toggle, mobile drawer
- [ ] `useCallback` on all toggle functions, `useMemo` on sidebarProps (otherwise memo is useless)
- [ ] `openSections` initialized with explicit `true` values (not empty `{}`)
- [ ] `allCollapsed` checks `=== false`, `isOpen` checks `!== false` (not `?? true` / falsy check)
- [ ] `npx tsc --noEmit` passes clean
- [ ] `npm run build` passes clean
- [ ] At least 2 department pages migrated as proof-of-pattern
- [ ] Remaining pages can be migrated mechanically (same import + tabGroups + return block swap)
- [ ] Local `TabButton` helpers deleted from migrated pages (DepartmentPage handles this)
