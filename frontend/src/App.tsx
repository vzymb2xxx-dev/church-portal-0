import { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  TOKEN_KEY,
  fetchUser,
  fetchMembers,
  fetchEvents,
  fetchSettings,
  canViewGiving,
  login,
  loginAsGuest,
  logout,
  type User,
  type Member,
  type Event as ApiEvent,
  type AppSettings,
} from './lib/api'
import { DEMO_TOKEN, DEMO_USER, DEMO_SETTINGS } from './lib/mock'

import introLight from './assets/intro/app_intro_transparent_for_light_ui.webp'
import introDark from './assets/intro/app_intro_transparent_for_dark_ui.webp'
import { ErrorBoundary } from './lib/ErrorBoundary'
import { Skeleton, useTheme, useAccent, ThemeToggle, CurrencyProvider } from './lib/ui'

const IS_DEMO = import.meta.env.VITE_DEMO_MODE === 'true'
import { LayoutDashboard, Settings, LogOut, LogIn, ChevronDown, ChevronRight, Menu, X, Search, ChevronsDownUp, ChevronsUpDown, BookOpen, Heart, Gift, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import { getVisibleDepartments, filterFlatItems, statusLabel, statusBadgeClass } from './lib/nav'

// Lazy-loaded page components for code splitting
const SetupMode = lazy(() =>
  import('./pages/SetupMode').then(m => ({ default: m.SetupMode }))
)
const Dashboard = lazy(() =>
  import('./pages/Dashboard').then(m => ({ default: m.Dashboard }))
)
const MembersPage = lazy(() =>
  import('./pages/MembersPage').then(m => ({ default: m.MembersPage }))
)
const HouseholdsPage = lazy(() =>
  import('./pages/HouseholdsPage').then(m => ({ default: m.HouseholdsPage }))
)
const GroupsPage = lazy(() =>
  import('./pages/GroupsPage').then(m => ({ default: m.GroupsPage }))
)
const PrayerRequestsPage = lazy(() =>
  import('./pages/PrayerRequestsPage').then(m => ({ default: m.PrayerRequestsPage }))
)
const GivingPage = lazy(() =>
  import('./pages/GivingPage').then(m => ({ default: m.GivingPage }))
)
const EventsPage = lazy(() =>
  import('./pages/EventsPage').then(m => ({ default: m.EventsPage }))
)
const HierarchyPage = lazy(() =>
  import('./pages/HierarchyPage').then(m => ({ default: m.HierarchyPage }))
)
const MinistriesPage = lazy(() =>
  import('./pages/MinistriesPage').then(m => ({ default: m.MinistriesPage }))
)
const DiscipleshipPage = lazy(() =>
  import('./pages/DiscipleshipPage').then(m => ({ default: m.DiscipleshipPage }))
)
const FinancePage = lazy(() =>
  import('./pages/FinancePage').then(m => ({ default: m.FinancePage }))
)
const FinanceReportsPage = lazy(() =>
  import('./pages/FinanceReportsPage').then(m => ({ default: m.FinanceReportsPage }))
)
const SchedulePage = lazy(() =>
  import('./pages/SchedulePage').then(m => ({ default: m.SchedulePage }))
)
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then(m => ({ default: m.AnalyticsPage }))
)
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then(m => ({ default: m.AboutPage }))
)
const MyProfilePage = lazy(() =>
  import('./pages/MyProfilePage').then(m => ({ default: m.MyProfilePage }))
)
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then(m => ({ default: m.SettingsPage }))
)
const NewLifeJourneyPage = lazy(() =>
  import('./pages/NewLifeJourneyPage').then(m => ({ default: m.NewLifeJourneyPage }))
)
const KenosisLeadershipPage = lazy(() =>
  import('./pages/KenosisLeadershipPage').then(m => ({ default: m.KenosisLeadershipPage }))
)
const DataMonitoringPage = lazy(() =>
  import('./pages/DataMonitoringPage').then(m => ({ default: m.DataMonitoringPage }))
)
const AuxiliaryPage = lazy(() =>
  import('./pages/AuxiliaryPage').then(m => ({ default: m.AuxiliaryPage }))
)
const AuxiliaryTeamPage = lazy(() =>
  import('./pages/AuxiliaryTeamPage').then(m => ({ default: m.AuxiliaryTeamPage }))
)
const LegalPage = lazy(() =>
  import('./pages/LegalPage').then(m => ({ default: m.LegalPage }))
)
const DonatePage = lazy(() =>
  import('./pages/DonatePage').then(m => ({ default: m.DonatePage }))
)
// ── Guest home landing ────────────────────────────────────────────────────────
function GuestHome() {
  const navigate = useNavigate()
  const cards: { to: string; icon: LucideIcon; label: string; sub: string }[] = [
    { to: '/about/constitution', icon: BookOpen, label: 'About the Church',      sub: 'Read our constitution and learn about Celebration Church.' },
    { to: '/prayer-requests',   icon: Heart,    label: 'Prayer Request',         sub: 'Share a prayer request with our pastoral team.' },
    { to: '/donate',             icon: Gift,     label: 'Donate / Give',          sub: 'Support the church through tithes and offerings.' },
    { to: '/ministries',         icon: Users,    label: 'Join a Ministry',        sub: 'Browse ministries and send a join request.' },
  ]
  return (
    <div className="mx-auto max-w-2xl space-y-6 py-4">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-ink">Welcome to Celebration Church</h1>
        <p className="mt-2 text-sm text-muted">You're browsing as a guest. Here's what you can do:</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map(({ to, icon: Icon, label, sub }) => (
          <button
            key={to}
            onClick={() => navigate(to)}
            className="flex items-center gap-4 rounded-2xl border border-surface-border bg-bg p-5 text-left shadow-card hover:bg-surface-hover hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring transition"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-light">
              <Icon size={24} strokeWidth={1.5} className="text-primary-text" aria-hidden="true" />
            </span>
            <div>
              <p className="font-semibold text-ink">{label}</p>
              <p className="mt-0.5 text-sm text-muted">{sub}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

// Helper to wrap lazy components with Suspense and ErrorBoundary
function withLazy(Component: React.ComponentType) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <ErrorBoundary>
        <Component />
      </ErrorBoundary>
    </Suspense>
  )
}



function LoginPage({ onLogin }: { onLogin: (token: string, user: User) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [guestLoading, setGuestLoading] = useState(false)
  const { theme } = useTheme()
  const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await login(email, password)
      localStorage.setItem(TOKEN_KEY, data.token)
      onLogin(data.token, data.user)
    } catch {
      setError('Invalid email or password.')
    } finally {
      setLoading(false)
    }
  }

  async function handleGuestLogin() {
    setError('')
    setGuestLoading(true)
    try {
      const data = await loginAsGuest()
      localStorage.setItem(TOKEN_KEY, data.token)
      onLogin(data.token, data.user)
    } catch {
      setError('Guest demo access is not available.')
    } finally {
      setGuestLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-4 py-8">
      <div className="flex w-full max-w-4xl flex-col items-center gap-8 md:flex-row md:items-center md:gap-12">
        {/* Intro image */}
        <div className="flex flex-1 items-center justify-center">
          <img
            src={isDark ? introDark : introLight}
            alt="Church Portal preview"
            className="w-full max-w-sm md:max-w-none"
          />
        </div>

        {/* Login form */}
        <div className="w-full max-w-sm flex-shrink-0 rounded-2xl border border-surface-border bg-surface p-8 shadow-card">
          <div className="mb-8 text-center">
            <img src="/logo.svg" alt="Celebration Church" className="mx-auto h-20 w-20" />
            <h1 className="mt-4 text-2xl font-semibold text-ink">Sign in</h1>
            <p className="mt-1 text-sm text-muted">Welcome back — manage your church community here</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="mb-1 block text-sm font-medium text-ink">Email</label>
              <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" required />
            </div>
            <div>
              <label htmlFor="login-password" className="mb-1 block text-sm font-medium text-ink">Password</label>
              <input id="login-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" required />
            </div>
            {error && <p role="alert" className="rounded-lg bg-error-light px-3 py-2 text-sm text-error-text">{error}</p>}
            <button type="submit" disabled={loading || guestLoading} className="inline-flex items-center justify-center gap-1.5 w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-bg transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">
              <LogIn size={18} strokeWidth={1.5} />
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
          <div className="mt-4 border-t border-surface-divider pt-4">
            <button
              type="button"
              onClick={handleGuestLogin}
              disabled={loading || guestLoading}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-input-border bg-bg px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60"
            >
              <LogIn size={18} strokeWidth={1.5} />
              {guestLoading ? 'Opening demo…' : 'Continue as guest'}
            </button>
            <p className="mt-2 text-center text-xs text-muted">Browse the demo, submit donations, and request to join ministries.</p>
          </div>
        </div>
      </div>
    </main>
  )
}

function SidebarContent({
  user, settings, theme, cycleTheme, onLogout,
  searchQuery, setSearchQuery, departments, openSections, toggleSection, allCollapsed, toggleAllCollapsed,
  onNavigate,
}: {
  user: User
  settings: AppSettings
  theme: ReturnType<typeof useTheme>['theme']
  cycleTheme: ReturnType<typeof useTheme>['cycleTheme']
  onLogout: () => void
  searchQuery: string
  setSearchQuery: (v: string) => void
  departments: ReturnType<typeof getVisibleDepartments>
  openSections: Record<string, boolean>
  toggleSection: (key: string) => void
  allCollapsed: boolean
  toggleAllCollapsed: () => void
  onNavigate?: () => void
}) {
  const searchResults = useMemo(
    () => searchQuery.trim() ? filterFlatItems(searchQuery, canViewGiving(user), user.role === 'guest') : [],
    [searchQuery, user]
  )
  const isSearching = searchQuery.trim().length > 0

  return (
    <>
      <div className="border-b border-surface-divider px-5 py-4">
        <NavLink to={user.role === 'guest' ? '/guest-home' : '/dashboard'} onClick={onNavigate} className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
          <img src="/logo.svg" alt="" className="h-8 w-8 shrink-0" />
          <span className="truncate text-base font-bold text-primary hover:text-primary-hover">{settings.church_name || 'Celebration Church'}</span>
        </NavLink>
        <p className="mt-1 truncate text-xs text-muted">{user.name} · {user.role.replace('_', ' ')}</p>
        {user.role === 'guest' && (
          <p className="mt-2 rounded-lg border border-surface-border bg-surface px-2.5 py-1.5 text-xs font-medium text-muted">
            Guest demo · read-only except donations and join requests
          </p>
        )}
      </div>

      {/* Search + Collapse toggle */}
      <div className="border-b border-surface-divider px-3 py-2.5 space-y-2">
        <div className="relative">
          <Search size={14} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search navigation…"
            className="w-full rounded-lg border border-input-border bg-bg py-1.5 pl-9 pr-3 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
          />
        </div>
        {!isSearching && (
          <button
            type="button"
            onClick={toggleAllCollapsed}
            className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-muted hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
          >
            {allCollapsed ? <ChevronsUpDown size={12} strokeWidth={1.5} /> : <ChevronsDownUp size={12} strokeWidth={1.5} />}
            {allCollapsed ? 'Expand all' : 'Collapse all'}
          </button>
        )}
      </div>

      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        {/* Dashboard / Home */}
        <NavLink
          to={user.role === 'guest' ? '/guest-home' : '/dashboard'}
          onClick={onNavigate}
          data-tour-id="nav-dashboard"
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
              isActive ? 'bg-primary-light text-primary-text' : 'text-muted hover:bg-surface-hover hover:text-ink'
            }`
          }
        >
          <LayoutDashboard size={18} strokeWidth={1.5} />
          <span>Dashboard</span>
        </NavLink>

        {/* Search Results */}
        {isSearching ? (
          <div className="space-y-0.5 pt-2">
            {searchResults.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-muted">No matches for "{searchQuery}"</p>
            ) : (
              <>
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted/70">
                  {searchResults.length} result{searchResults.length !== 1 ? 's' : ''}
                </p>
                {searchResults.map(item => {
                  const ItemIcon = item.icon
                  const badge = statusLabel(item.status)
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        `flex items-start gap-3 rounded-lg px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
                          isActive ? 'bg-primary-light text-primary-text font-semibold' : 'text-muted hover:bg-surface-hover hover:text-ink'
                        }`
                      }
                    >
                      <ItemIcon size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <span className="block truncate text-ink font-semibold">{item.label}</span>
                        <span className="block text-[10px] text-muted truncate mt-0.5">
                          {item.groupLabel ? `${item.groupLabel} · ` : ''}
                          {item.subDeptLabel ? `${item.subDeptLabel} · ` : ''}
                          {item.departmentTitle}
                        </span>
                      </div>
                      {badge && (
                        <span className={`rounded-full px-1.5 py-0.5 text-[9px] leading-none shrink-0 ${statusBadgeClass(item.status)}`}>{badge}</span>
                      )}
                    </NavLink>
                  )
                })}
              </>
            )}
          </div>
        ) : (
          /* Department Accordion */
          departments.map(dept => {
            const isOpen = openSections[dept.key] !== false
            const DeptIcon = dept.icon
            return (
              <div key={dept.key} className="border-t border-surface-divider/40 pt-1.5 first:border-0 first:pt-0">
                <button
                  type="button"
                  onClick={() => toggleSection(dept.key)}
                  className="flex w-full items-center justify-between px-3 py-1.5 text-left rounded-lg hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring group"
                >
                  <div className="min-w-0 flex-1 flex items-center gap-2">
                    <DeptIcon size={14} strokeWidth={1.5} className="text-muted shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-ink/80 group-hover:text-primary truncate">
                        {dept.title}
                      </p>
                      {dept.subtitle && (
                        <p className="text-[10px] text-muted truncate mt-0.5">{dept.subtitle}</p>
                      )}
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronDown size={14} className="text-muted shrink-0 ml-1" />
                  ) : (
                    <ChevronRight size={14} className="text-muted shrink-0 ml-1" />
                  )}
                </button>

                {isOpen && (
                  <div className="mt-0.5 pl-1 space-y-0.5">
                    {/* Sub-departments (2nd layer) */}
                    {dept.subDepartments?.map((sub, idx) => {
                      const prevGroup = idx > 0 ? dept.subDepartments![idx - 1].groupLabel : null
                      const showGroupHeader = sub.groupLabel && sub.groupLabel !== prevGroup
                      return (
                        <div key={sub.label}>
                          {showGroupHeader && (
                            <div className={`px-3 pt-2 pb-0.5 ${idx > 0 ? 'mt-2 border-t border-surface-divider/30' : ''}`}>
                              <p className="text-[9px] font-bold uppercase tracking-widest text-primary/70">{sub.groupLabel}</p>
                            </div>
                          )}
                          <div className="mt-1 pl-2">
                            <p className="px-3 text-[10px] font-semibold text-muted/90 uppercase tracking-wide">{sub.label}</p>
                            {sub.subtitle && <p className="px-3 text-[9px] text-muted/60 italic mb-0.5">{sub.subtitle}</p>}
                            <div className="space-y-0.5">
                              {sub.items.map(item => {
                                const ItemIcon = item.icon
                                const badge = statusLabel(item.status)
                                return (
                                  <NavLink
                                    key={item.path}
                                    to={item.path}
                                    onClick={onNavigate}
                                    className={({ isActive }) =>
                                      `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
                                        isActive ? 'bg-primary-light text-primary-text font-semibold' : 'text-muted hover:bg-surface-hover hover:text-ink'
                                      }`
                                    }
                                  >
                                    <ItemIcon size={16} strokeWidth={1.5} />
                                    <span className="truncate flex-1">{item.label}</span>
                                    {badge && (
                                      <span className={`rounded-full px-1.5 py-0.5 text-[9px] leading-none ${statusBadgeClass(item.status)}`}>{badge}</span>
                                    )}
                                  </NavLink>
                                )
                              })}
                            </div>
                          </div>
                        </div>
                      )
                    })}

                    {/* Flat items (no sub-departments) */}
                    {dept.items?.map(item => {
                      const ItemIcon = item.icon
                      const badge = statusLabel(item.status)
                      return (
                        <NavLink
                          key={item.path}
                          to={item.path}
                          onClick={onNavigate}
                          className={({ isActive }) =>
                            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
                              isActive ? 'bg-primary-light text-primary-text font-semibold' : 'text-muted hover:bg-surface-hover hover:text-ink'
                            }`
                          }
                        >
                          <ItemIcon size={16} strokeWidth={1.5} />
                          <span className="truncate flex-1">{item.label}</span>
                          {badge && (
                            <span className={`rounded-full px-1.5 py-0.5 text-[9px] leading-none ${statusBadgeClass(item.status)}`}>{badge}</span>
                          )}
                        </NavLink>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })
        )}
      </nav>

      <div className="border-t border-surface-divider p-3">
        <div className="mb-2 flex items-center gap-2">
          <ThemeToggle theme={theme} cycleTheme={cycleTheme} />
          <NavLink
            to="/settings"
            onClick={onNavigate}
            title="Settings"
            aria-label="Settings"
            className={({ isActive }) =>
              `rounded-lg p-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${isActive ? 'text-primary' : 'text-muted hover:bg-surface-hover hover:text-ink'}`
            }
          >
            <Settings size={16} strokeWidth={1.5} />
          </NavLink>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
        >
          <LogOut size={16} strokeWidth={1.5} />
          Log out
        </button>
      </div>
    </>
  )
}

function Shell({ user, token, settings, setSettings, onLogout }: { user: User; token: string; settings: AppSettings; setSettings: (s: AppSettings) => void; onLogout: () => void }) {
  const [members, setMembers] = useState<Member[]>([])
  const [events, setEvents] = useState<ApiEvent[]>([])
  // Demo banner: show once per session, then dismiss permanently for the tab
  const [showBanner, setShowBanner] = useState(() =>
    IS_DEMO && !sessionStorage.getItem(BANNER_KEY)
  )
  const refreshMembers = useCallback(() => {
    const fn = IS_DEMO
      ? () => import('./lib/demo').then(m => m.fetchMembers(token))
      : () => fetchMembers(token)
    fn().then(res => setMembers(res.data)).catch(() => setMembers([]))
  }, [token])
  const refreshEvents = useCallback(() => {
    const fn = IS_DEMO
      ? () => import('./lib/demo').then(m => m.fetchEvents(token))
      : () => fetchEvents(token)
    fn().then(res => setEvents(res.data)).catch(() => setEvents([]))
  }, [token])

  useEffect(() => { refreshMembers(); refreshEvents() }, [refreshMembers, refreshEvents])

  const [searchQuery, setSearchQuery] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const departments = useMemo(() => getVisibleDepartments(canViewGiving(user), user.role === 'guest'), [user])
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {}
    getVisibleDepartments(true).forEach(d => { init[d.key] = true })
    return init
  })

  const allCollapsed = useMemo(
    () => departments.every(d => openSections[d.key] === false),
    [departments, openSections]
  )

  const toggleSection = useCallback((key: string) => {
    setOpenSections(prev => ({ ...prev, [key]: !(prev[key] ?? true) }))
  }, [])

  const toggleAllCollapsed = useCallback(() => {
    setOpenSections(prev => {
      const target = departments.every(d => prev[d.key] === false)
      const all: Record<string, boolean> = {}
      departments.forEach(d => { all[d.key] = target })
      return all
    })
  }, [departments])

  const { theme, cycleTheme } = useTheme()

  const sidebarProps = useMemo(() => ({
    user, settings, theme, cycleTheme, onLogout,
    searchQuery, setSearchQuery, departments, openSections, toggleSection, allCollapsed, toggleAllCollapsed,
  }), [user, settings, theme, cycleTheme, onLogout, searchQuery, departments, openSections, toggleSection, allCollapsed, toggleAllCollapsed])

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      {/* Mobile top bar */}
      <header className="md:hidden sticky top-0 z-30 border-b border-surface-border bg-bg px-4 py-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-muted hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
        >
          <Menu size={20} strokeWidth={1.5} />
        </button>
        <NavLink to={user.role === 'guest' ? '/guest-home' : '/dashboard'} className="flex items-center gap-2">
          <img src="/logo.svg" alt="" className="h-7 w-7 shrink-0" />
          <span className="text-base font-bold text-primary">{settings.church_name || 'Celebration Church'}</span>
        </NavLink>
        <ThemeToggle theme={theme} cycleTheme={cycleTheme} />
      </header>

      {/* Main layout flex container */}
      <div className="flex flex-1 min-h-0">
        {/* Desktop sidebar */}
        <aside className="hidden w-64 min-h-0 h-screen flex-col border-r border-surface-border bg-bg md:flex">
          <SidebarContent {...sidebarProps} />
        </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="md:hidden">
          <div
            className="fixed inset-0 z-50 bg-ink/30"
            style={{ animation: 'fadeIn 150ms ease-out' }}
            onClick={() => setDrawerOpen(false)}
          />
          <aside
            className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-surface-border bg-bg"
            style={{ animation: 'drawerIn 200ms ease-out-quart' }}
          >
            <div className="flex items-center justify-between border-b border-surface-divider px-4 py-3">
              <span className="text-sm font-semibold text-ink">Navigation</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-muted hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>
            <div className="flex flex-1 flex-col overflow-hidden">
              <SidebarContent {...sidebarProps} onNavigate={() => setDrawerOpen(false)} />
            </div>
          </aside>
        </div>
      )}

      <main className={`flex-1 px-4 py-6${showBanner ? ' pb-16' : ''}`}>
        <div className="mx-auto max-w-6xl">
          <Outlet context={{ token, user, members, events, refreshMembers, refreshEvents, settings, setSettings }} />
        </div>
      </main>

      {showBanner && (
        <footer className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-between gap-4 border-t border-blue-200 bg-blue-100 px-4 py-2.5 text-sm text-blue-800 dark:border-blue-700 dark:bg-blue-900 dark:text-blue-200">
          <span><strong>Demo mode</strong> — read-only prototype with sample data. Changes are not saved.</span>
          <button
            type="button"
            aria-label="Dismiss demo mode notice"
            onClick={() => { sessionStorage.setItem(BANNER_KEY, '1'); setShowBanner(false) }}
            className="shrink-0 rounded p-0.5 opacity-60 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            <X size={14} strokeWidth={1.5} />
          </button>
        </footer>
      )}
      </div>
    </div>
  )
}

// ponytail: shown once per session in demo mode — sessionStorage gate keeps it from re-playing on nav.
const SPLASH_KEY = 'demo_splash_seen'
const BANNER_KEY = 'demo_banner_seen'

function DemoSplash({ onDone }: { onDone: () => void }) {
  const [fading, setFading] = useState(false)
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark'

  useEffect(() => {
    // 600ms fade-in + 3000ms hold + 500ms fade-out = 4100ms total
    const hold = setTimeout(() => setFading(true), 3600)
    const done = setTimeout(() => {
      sessionStorage.setItem(SPLASH_KEY, '1')
      onDone()
    }, 4100)
    return () => { clearTimeout(hold); clearTimeout(done) }
  }, [onDone])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-bg"
      style={{
        animation: fading
          ? 'splashOut 500ms ease-out forwards'
          : 'splashIn 600ms ease-out forwards',
      }}
      aria-label="Loading demo"
      role="status"
    >
      <img
        src={isDark ? introDark : introLight}
        alt=""
        className="w-full max-w-lg px-8"
      />
    </div>
  )
}

export default function App() {
  const [token, setToken] = useState<string | null>(() =>
    IS_DEMO ? DEMO_TOKEN : localStorage.getItem(TOKEN_KEY)
  )
  const [user, setUser] = useState<User | null>(() => IS_DEMO ? DEMO_USER : null)
  const [settings, setSettings] = useState<AppSettings | null>(() => IS_DEMO ? DEMO_SETTINGS : null)
  const [booting, setBooting] = useState(!IS_DEMO)
  // Demo splash: show once per session
  const [showSplash, setShowSplash] = useState(() =>
    IS_DEMO && !sessionStorage.getItem(SPLASH_KEY)
  )
  // Apply accent + theme globally so splash, login, and shell all get them
  useAccent()

  useEffect(() => {
    if (IS_DEMO) return // demo: already booted above
    if (!token) { setBooting(false); return }
    setBooting(true)
    Promise.all([fetchUser(token), fetchSettings(token)])
      .then(([u, s]) => {
        setUser(u)
        setSettings(s)
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY)
        setToken(null)
        setUser(null)
        setSettings(null)
      })
      .finally(() => setBooting(false))
  }, [token])

  async function handleLogout() {
    if (IS_DEMO) return // demo: no logout
    if (token) await logout(token).catch(() => undefined)
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setUser(null)
    setSettings(null)
  }

  if (booting) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-muted" role="status">Loading…</div>
  }

  if (showSplash) {
    return <DemoSplash onDone={() => setShowSplash(false)} />
  }

  if (!token || !user || !settings) {
    return <LoginPage onLogin={(newToken, newUser) => { setToken(newToken); setUser(newUser) }} />
  }

  if (settings.setup_completed === 'false') {
    return (
      <CurrencyProvider token={token}>
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          <ErrorBoundary>
            <SetupMode token={token} settings={settings} onSetupComplete={(newSettings) => setSettings(newSettings)} />
          </ErrorBoundary>
        </Suspense>
      </CurrencyProvider>
    )
  }

  return (
    <CurrencyProvider token={token}>
      <BrowserRouter>
          <Routes>
            <Route element={<Shell user={user} token={token} settings={settings} setSettings={setSettings} onLogout={handleLogout} />}>
              <Route path="/" element={<Navigate to={user.role === 'guest' ? '/guest-home' : '/dashboard'} replace />} />
              <Route path="/dashboard" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : withLazy(Dashboard)} />
              <Route path="/guest-home" element={<Suspense fallback={<Skeleton className="h-96 w-full" />}><ErrorBoundary><GuestHome /></ErrorBoundary></Suspense>} />
              
              {/* 1. About Celebration Church Family */}
              <Route path="/about" element={<Navigate to="/about/constitution" replace />} />
              <Route path="/about/:tab" element={withLazy(AboutPage)} />

              {/* 2. Celeb Family Tree and Life Groups — staff only */}
              <Route path="/members" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : withLazy(MembersPage)} />
              <Route path="/hierarchy" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : withLazy(HierarchyPage)} />
              <Route path="/households" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : withLazy(HouseholdsPage)} />
              <Route path="/groups" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : withLazy(GroupsPage)} />

              {/* 3. Administrative Department */}
              <Route path="/admin/economical" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : <Navigate to="/admin/nlj/monitoring" replace />} />
              <Route path="/admin/nlj/:tab" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : withLazy(NewLifeJourneyPage)} />
              <Route path="/admin/kenosis" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : <Navigate to="/admin/kenosis/timeline" replace />} />
              <Route path="/admin/kenosis/:tab" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : withLazy(KenosisLeadershipPage)} />
              <Route path="/admin/monitoring" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : <Navigate to="/admin/monitoring/prayer-3" replace />} />
              <Route path="/admin/monitoring/:tab" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : withLazy(DataMonitoringPage)} />
              <Route path="/giving" element={canViewGiving(user) ? withLazy(GivingPage) : <Navigate to="/guest-home" replace />} />
              <Route path="/finance" element={canViewGiving(user) ? withLazy(FinancePage) : <Navigate to="/guest-home" replace />} />
              <Route path="/finance-reports" element={canViewGiving(user) ? withLazy(FinanceReportsPage) : <Navigate to="/guest-home" replace />} />
              <Route path="/donate" element={withLazy(DonatePage)} />

              {/* 4. Auxiliary Department — staff only */}
              <Route path="/auxiliary" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : <Navigate to="/auxiliary/technical/worship" replace />} />
              <Route path="/auxiliary/technical/:team" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : withLazy(AuxiliaryTeamPage)} />
              <Route path="/auxiliary/environmental/:team" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : withLazy(AuxiliaryTeamPage)} />
              <Route path="/auxiliary/associations/:team" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : withLazy(AuxiliaryTeamPage)} />
              <Route path="/auxiliary/:tab" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : withLazy(AuxiliaryPage)} />

              {/* 5. Church Legal Department */}
              <Route path="/legal" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : <Navigate to="/legal/presbytery" replace />} />
              <Route path="/legal/:tab" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : withLazy(LegalPage)} />

              {/* Prayer — all authenticated users; /guest-prayer redirects to unified page */}
              <Route path="/prayer-requests" element={withLazy(PrayerRequestsPage)} />
              <Route path="/guest-prayer" element={<Navigate to="/prayer-requests" replace />} />

              {/* Ministries — guests can view + join (read-only UI already handles it) */}
              <Route path="/ministries" element={withLazy(MinistriesPage)} />

              {/* Staff-only general pages */}
              <Route path="/discipleship" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : withLazy(DiscipleshipPage)} />
              <Route path="/events" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : withLazy(EventsPage)} />
              <Route path="/schedule" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : withLazy(SchedulePage)} />
              <Route path="/analytics" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : withLazy(AnalyticsPage)} />
              <Route path="/me" element={withLazy(MyProfilePage)} />
              <Route path="/settings" element={user.role === 'guest' ? <Navigate to="/guest-home" replace /> : withLazy(SettingsPage)} />
              <Route path="*" element={
                <div className="flex flex-col items-center justify-center gap-4 p-16 text-center">
                  <p className="text-6xl font-bold text-gray-200">404</p>
                  <p className="text-lg font-medium">Page not found</p>
                  <NavLink to={user.role === 'guest' ? '/guest-home' : '/dashboard'} className="text-primary hover:underline text-sm">
                    Go to Dashboard
                  </NavLink>
                </div>
              } />
            </Route>
          </Routes>
      </BrowserRouter>
    </CurrencyProvider>
  )
}
