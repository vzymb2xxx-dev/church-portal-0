---
name: react-router-outlet-context-auth
description: Migrate from useState routing to React Router with Outlet context for sharing auth token and common data (members list etc.) across nested route components — no prop drilling needed.
source: auto-skill
extracted_at: '2026-06-18T07:39:15.976Z'
---

# React Router Outlet Context for Auth Token Sharing

When migrating a React app from `useState<Page>` routing to React Router, the challenge is sharing the auth token with nested page components without prop drilling. The cleanest pattern: pass token through `<Outlet context>` in a layout route, and have pages read it via `useOutletContext()`.

## The Wrong Approach (Avoid)

Do NOT duplicate routes in both an auth wrapper and the top-level App. This leads to `<Routes>` rendered twice and React Router conflicts:

```tsx
// BROKEN — routes in both RequireAuth AND App
function RequireAuth() {
  // ... auth check ...
  return <Shell>
    <Routes>
      <Route path="/dashboard" element={<Dashboard />} />  // duplicate!
    </Routes>
  </Shell>
}

export default function App() {
  return <BrowserRouter>
    <Routes>
      <Route path="/" element={<RequireAuth />}>
        <Route path="/dashboard" element={<Dashboard />} />  // duplicate!
      </Route>
    </Routes>
  </BrowserRouter>
}
```

## The Correct Approach

### 1. App manages auth state, renders routes with Shell as layout route

```tsx
export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY))
  const [user, setUser] = useState<User | null>(null)
  const [booting, setBooting] = useState(true)

  useEffect(() => {
    if (!token) { setBooting(false); return }
    fetchUser(token).then(setUser).catch(() => { setToken(null) }).finally(() => setBooting(false))
  }, [token])

  if (booting) return <LoadingSpinner />
  if (!token || !user) return <LoginPage onLogin={(t, u) => { setToken(t); setUser(u) }} />

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Shell user={user} token={token} onLogout={handleLogout} />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/members" element={<MembersPage />} />
          <Route path="/groups" element={<GroupsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
```

Key: `<Route element={<Shell ... />}>` without a `path` makes Shell a **layout route** — it always renders, and child routes render inside its `<Outlet>`.

### 2. Shell renders nav + Outlet with context

```tsx
function Shell({ user, token, onLogout }: { user: User; token: string; onLogout: () => void }) {
  return (
    <div className="min-h-screen bg-surface">
      <header>
        <nav>
          <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'active' : ''}>Dashboard</NavLink>
          <NavLink to="/members" className={({ isActive }) => isActive ? 'active' : ''}>Members</NavLink>
          <NavLink to="/groups" className={({ isActive }) => isActive ? 'active' : ''}>Groups</NavLink>
        </nav>
      </header>
      <main>
        <Outlet context={{ token }} />
      </main>
    </div>
  )
}
```

`<Outlet context={{ token }} />` passes the token to all child route elements. Use `<NavLink>` with `isActive` callback for nav highlighting (replaces manual `page === item.key` logic).

### 3. Page components read token from Outlet context

Before (prop drilling):
```tsx
export function Dashboard({ token }: { token: string }) { ... }
```

After (Outlet context):
```tsx
import { useOutletContext } from 'react-router-dom'

export function Dashboard() {
  const { token } = useOutletContext<{ token: string }>()
  // ... rest of component unchanged ...
}
```

Every page component that previously received `token` as a prop needs this one-line change at the top. The rest of the component logic stays identical.

### 4. Toasts and other shared state

If pages need toast functionality or other shared UI, the Shell can also render toast elements:

```tsx
function Shell({ user, token, onLogout }) {
  // ... each page uses its own useToast() instance, Shell doesn't need to coordinate
  return (
    <div>
      <header>...</header>
      <main><Outlet context={{ token }} /></main>
    </div>
  )
}
```

Each page manages its own `useToast()` — toasts render inside the page's DOM tree with `fixed` positioning, so they float correctly regardless of which route is active.

### 5. Sharing common data across pages via Outlet context

When multiple pages independently fetch the same data (e.g., a member list used by Groups and Giving forms), the fetch runs on every navigation — wasting network requests and causing loading states. Lift the shared data to Outlet context so it's fetched once and persists across page switches:

```tsx
// Shell: add shared data state + refresh callback
function Shell({ user, token, onLogout }: { user: User; token: string; onLogout: () => void }) {
  const [members, setMembers] = useState<Member[]>([])
  const refreshMembers = useCallback(() => {
    fetchMembers(token).then(setMembers).catch(() => setMembers([]))
  }, [token])

  useEffect(() => { refreshMembers() }, [refreshMembers])

  return (
    <div>
      <header>...</header>
      <main><Outlet context={{ token, members, refreshMembers }} /></main>
    </div>
  )
}
```

```tsx
// Page: use context instead of fetching independently
export function GivingPage() {
  const { token, members } = useOutletContext<{ token: string; members: Member[] }>()
  // No more: const [members, setMembers] = useState<Member[]>([])
  // No more: useEffect(() => { fetchMembers(token).then(setMembers) }, [token])
}
```

**When to lift vs. keep local**:
- **Lift** when: the data is used by 2+ pages; the data changes rarely; the data is needed for form selects (member dropdowns) where stale data is acceptable
- **Keep local** when: the data is page-specific (e.g., a filtered member list); the data changes frequently and stale data would cause errors; the fetch has page-specific params (search, filters)

**Refreshing after mutations**: If a page creates/deletes a member, call `refreshMembers()` from context to update the shared list. This ensures all pages see fresh data after mutations without each page refetching independently.

```tsx
const { token, members, refreshMembers } = useOutletContext<{ token: string; members: Member[]; refreshMembers: () => void }>()

async function handleSave(payload: MemberPayload) {
  await createMember(token, payload)
  refreshMembers()  // update shared member list for other pages
}
```

### 6. Navigation changes

Before:
```tsx
<button onClick={() => setPage('members')} className={page === 'members' ? 'active' : ''}>Members</button>
```

After:
```tsx
<NavLink to="/members" className={({ isActive }) => isActive ? 'bg-primary-light text-primary-text' : 'text-muted hover:bg-surface-hover'}>
  Members
</NavLink>
```

NavLink auto-detects active state from the URL. No `setPage` needed. No `page` state variable needed. URLs change on navigation, enabling browser history, bookmarking, and back/forward.

### 7. Login page redirect

After login, the user lands on `/` which `<Navigate to="/dashboard" replace />` redirects to the dashboard. The `replace` flag prevents `/` from appearing in browser history — back button goes to the previous external site, not to a blank `/` route.

## Checklist for the migration

1. Install `react-router-dom`
2. Remove `useState<Page>` and `setPage` from App
3. Remove `Page` type and `page`/`setPage` props from Shell
4. Add `<BrowserRouter>`, `<Routes>`, `<Route>` in App
5. Wrap authenticated routes in a layout `<Route element={<Shell ... />}>`
6. Shell: replace `<button onClick={setPage}>` nav with `<NavLink>` 
7. Shell: replace conditional `{page === 'x' && <Page />}` rendering with `<Outlet context={{ token }} />`
8. Shell: remove `page`/`setPage` from props, add `token` to props
9. Each page: replace `({ token }: { token: string })` with `()`, add `const { token } = useOutletContext<{ token: string }>()`
10. Each page: add `import { useOutletContext } from 'react-router-dom'`
11. Login: remove `setPage('dashboard')` from `handleLogout` (React Router handles redirect)
12. Add `<Navigate to="/dashboard" replace />` for the root `/` path
13. Run build — verify TypeScript compiles and all pages render at their routes
