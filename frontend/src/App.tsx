import { useState, useEffect, useCallback } from 'react'
import { BrowserRouter, Routes, Route, Navigate, NavLink, Outlet } from 'react-router-dom'
import {
  TOKEN_KEY,
  fetchUser,
  fetchMembers,
  fetchEvents,
  fetchSettings,
  canViewGiving,
  login,
  logout,
  type User,
  type Member,
  type Event as ApiEvent,
  type AppSettings,
} from './lib/api'
import { SetupMode } from './pages/SetupMode'
import { Dashboard } from './pages/Dashboard'
import { MembersPage } from './pages/MembersPage'
import { HouseholdsPage } from './pages/HouseholdsPage'
import { GroupsPage } from './pages/GroupsPage'
import { PrayerRequestsPage } from './pages/PrayerRequestsPage'
import { GivingPage } from './pages/GivingPage'
import { EventsPage } from './pages/EventsPage'
import { HierarchyPage } from './pages/HierarchyPage'
import { MinistriesPage } from './pages/MinistriesPage'
import { DiscipleshipPage } from './pages/DiscipleshipPage'
import { FinancePage } from './pages/FinancePage'
import { FinanceReportsPage } from './pages/FinanceReportsPage'
import { SchedulePage } from './pages/SchedulePage'
import { AnalyticsPage } from './pages/AnalyticsPage'
import { AboutPage } from './pages/AboutPage'
import { MyProfilePage } from './pages/MyProfilePage'
import { SettingsPage } from './pages/SettingsPage'
import { EconomicalDeptPage } from './pages/EconomicalDeptPage'
import { AuxiliaryPage } from './pages/AuxiliaryPage'
import { AuxiliaryTeamPage } from './pages/AuxiliaryTeamPage'
import { LegalPage } from './pages/LegalPage'
import { LayoutDashboard, Users, LayoutGrid, HandCoins, Settings, LogOut, LogIn, HelpCircle, Home, HeartHandshake, GitBranch, Shield, GraduationCap, Wallet, BarChart3, BookOpen, Mic, Image, Video, Scale, ChevronDown, ChevronRight, Music, Zap, UtensilsCrossed, ShieldCheck, Palette, Trees, Briefcase, Sparkles, Star, Hammer } from 'lucide-react'
import { useTheme, useAccent, ThemeToggle, CurrencyProvider } from './lib/ui'
import { TourProvider, useTour, TOURS } from './lib/tour'

function HelpMenu() {
  const { startTour } = useTour()
  const [open, setOpen] = useState(false)

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="rounded-lg p-2 text-muted hover:text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
        title="Help & Guides"
        aria-label="Help & Guides"
        aria-expanded={open}
      >
        <HelpCircle size={16} strokeWidth={1.5} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute bottom-full right-0 mb-2 w-56 rounded-xl border border-surface-border bg-bg p-3 shadow-xl z-50 animate-dropdown-in">
            <h4 className="text-xs font-bold text-ink px-2 pb-2 border-b border-surface-divider">Interactive Guides</h4>
            <div className="mt-1 space-y-1">
              {TOURS.map(t => (
                <button
                  key={t.id}
                  onClick={() => {
                    setOpen(false)
                    startTour(t.id)
                  }}
                  className="w-full text-left rounded-lg px-2 py-1.5 text-xs text-muted hover:text-ink hover:bg-surface-hover transition font-medium"
                >
                  {t.title}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function LoginPage({ onLogin }: { onLogin: (token: string, user: User) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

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

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-surface-border bg-surface p-8 shadow-card">
        <div className="mb-8 text-center">
          <p className="text-base font-semibold text-primary">Church Portal</p>
          <h1 className="mt-2 text-2xl font-semibold text-ink">Sign in</h1>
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
          <button type="submit" disabled={loading} className="inline-flex items-center justify-center gap-1.5 w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-bg transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">
            <LogIn size={18} strokeWidth={1.5} />
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </main>
  )
}

function Shell({ user, token, settings, setSettings, onLogout }: { user: User; token: string; settings: AppSettings; setSettings: (s: AppSettings) => void; onLogout: () => void }) {
  const [members, setMembers] = useState<Member[]>([])
  const [events, setEvents] = useState<ApiEvent[]>([])
  const refreshMembers = useCallback(() => {
    fetchMembers(token).then(setMembers).catch(() => setMembers([]))
  }, [token])
  const refreshEvents = useCallback(() => {
    fetchEvents(token).then(setEvents).catch(() => setEvents([]))
  }, [token])

  useEffect(() => { refreshMembers(); refreshEvents() }, [refreshMembers, refreshEvents])

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    about: true,
    community: true,
    admin: true,
    auxiliary: true,
    legal: true,
  })

  const toggleSection = (key: string) => {
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const sections = [
    {
      key: 'about',
      title: 'About Celebration Church Family',
      items: [
        { path: '/about/constitution', label: 'Constitution', icon: <BookOpen size={18} strokeWidth={1.5} /> },
        { path: '/about/podcast', label: 'Podcast', icon: <Mic size={18} strokeWidth={1.5} /> },
        { path: '/about/photos', label: 'Photos', icon: <Image size={18} strokeWidth={1.5} /> },
        { path: '/about/videos', label: 'Videos', icon: <Video size={18} strokeWidth={1.5} /> },
      ]
    },
    {
      key: 'community',
      title: 'Family Tree & Life Groups',
      items: [
        { path: '/members', label: 'Members', icon: <Users size={18} strokeWidth={1.5} /> },
        { path: '/households', label: 'Households', icon: <Home size={18} strokeWidth={1.5} /> },
        { path: '/hierarchy', label: 'Family Tree', icon: <GitBranch size={18} strokeWidth={1.5} /> },
        { path: '/groups', label: 'Life Groups', icon: <LayoutGrid size={18} strokeWidth={1.5} /> },
      ]
    },
    {
      key: 'admin',
      title: 'Administrative Department',
      subtitle: "Dep't Head: Ralph Bucao",
      isComplex: true,
      groups: [
        {
          title: 'Economical Department',
          subtitle: 'Coor: Ralph Bucao · Ass: Jenilyn Magadia',
          items: [
            { path: '/admin/economical/nlj', label: 'New Life Journey Class', icon: <GraduationCap size={18} strokeWidth={1.5} /> },
            { path: '/admin/economical/kenosis', label: 'Kenosis Leadership', icon: <GraduationCap size={18} strokeWidth={1.5} /> },
            { path: '/admin/economical/monitoring', label: 'General Data Monitoring', icon: <BarChart3 size={18} strokeWidth={1.5} /> },
          ]
        },
        {
          title: 'Finance Department',
          subtitle: 'Coor: Mhell Serdeña · Ass: Ailene Tumobo',
          items: canViewGiving(user) ? [
            { path: '/giving', label: 'Giving / Tithes', icon: <HandCoins size={18} strokeWidth={1.5} /> },
            { path: '/finance', label: 'Funds & Expenses', icon: <Wallet size={18} strokeWidth={1.5} /> },
            { path: '/finance-reports', label: 'Finance Reports', icon: <BarChart3 size={18} strokeWidth={1.5} /> },
          ] : []
        }
      ]
    },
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
            { path: '/auxiliary/technical/worship',     label: 'Worship Team',           icon: <Music size={18} strokeWidth={1.5} /> },
            { path: '/auxiliary/technical/media',        label: 'Media & Sound Team',     icon: <Video size={18} strokeWidth={1.5} /> },
            { path: '/auxiliary/technical/electrical',   label: 'Electrical Maintenance', icon: <Zap size={18} strokeWidth={1.5} /> },
          ]
        },
        {
          title: 'Environmental Department',
          items: [
            { path: '/auxiliary/environmental/ushering',    label: 'Ushering Team',        icon: <HeartHandshake size={18} strokeWidth={1.5} /> },
            { path: '/auxiliary/environmental/kitchen',     label: 'Kitchen Team',         icon: <UtensilsCrossed size={18} strokeWidth={1.5} /> },
            { path: '/auxiliary/environmental/marshal',     label: 'Marshal Team',         icon: <ShieldCheck size={18} strokeWidth={1.5} /> },
            { path: '/auxiliary/environmental/arts',        label: 'Arts & Design',        icon: <Palette size={18} strokeWidth={1.5} /> },
            { path: '/auxiliary/environmental/landscaping', label: 'Landscaping',          icon: <Trees size={18} strokeWidth={1.5} /> },
            { path: '/auxiliary/environmental/building',    label: 'Building Maintenance', icon: <Hammer size={18} strokeWidth={1.5} /> },
          ]
        },
        {
          title: 'Church Associations',
          items: [
            { path: '/auxiliary/associations/brotherhood', label: 'Brotherhood',          icon: <Users size={18} strokeWidth={1.5} /> },
            { path: '/auxiliary/associations/womens',      label: "Women's",              icon: <Users size={18} strokeWidth={1.5} /> },
            { path: '/auxiliary/associations/youngpro',    label: 'Young Professionals',  icon: <Briefcase size={18} strokeWidth={1.5} /> },
            { path: '/auxiliary/associations/youth',       label: 'Youth Org.',           icon: <Sparkles size={18} strokeWidth={1.5} /> },
            { path: '/auxiliary/associations/kids',        label: 'Celeb Kids',           icon: <Star size={18} strokeWidth={1.5} /> },
          ]
        }
      ]
    },
    {
      key: 'legal',
      title: 'Church Legal Department',
      items: [
        { path: '/legal/presbytery', label: 'Presbytery Department', icon: <Shield size={18} strokeWidth={1.5} /> },
        { path: '/legal/legalities', label: 'Church Legalities', icon: <Scale size={18} strokeWidth={1.5} /> },
      ]
    }
  ]

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} strokeWidth={1.5} /> },
    { path: '/about/constitution', label: 'About', icon: <BookOpen size={20} strokeWidth={1.5} /> },
    { path: '/members', label: 'Community', icon: <Users size={20} strokeWidth={1.5} /> },
    { path: '/admin/economical/nlj', label: 'Admin', icon: <GraduationCap size={20} strokeWidth={1.5} /> },
    { path: '/auxiliary/technical/worship', label: 'Auxiliary', icon: <Shield size={20} strokeWidth={1.5} /> },
    { path: '/legal/presbytery', label: 'Legal', icon: <Scale size={20} strokeWidth={1.5} /> }
  ]

  const { theme, cycleTheme } = useTheme()
  useAccent() // apply persisted accent on mount

  return (
    <div className="min-h-screen bg-surface pb-16 md:pb-0">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-surface-border bg-bg md:flex md:flex-col">
        <div className="border-b border-surface-divider px-5 py-5">
          <NavLink to="/dashboard" className="block rounded-lg text-base font-bold text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
            {settings.church_name || 'Church Portal'}
          </NavLink>
          <p className="mt-1 truncate text-xs text-muted">{user.name} · {user.role.replace('_', ' ')}</p>
        </div>
        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-2">
          {/* Dashboard (always visible at top) */}
          <NavLink
            to="/dashboard"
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

          {sections.map(section => {
            const isOpen = openSections[section.key]
            return (
              <div key={section.key} className="border-t border-surface-divider/40 pt-2 first:border-0 first:pt-0">
                {/* Collapsible Header */}
                <button
                  type="button"
                  onClick={() => toggleSection(section.key)}
                  className="flex w-full items-center justify-between px-3 py-1.5 text-left rounded-lg hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring group"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-ink/80 group-hover:text-primary">
                      {section.title}
                    </p>
                    {section.subtitle && (
                      <p className="text-[10px] text-muted truncate mt-0.5">{section.subtitle}</p>
                    )}
                  </div>
                  {isOpen ? (
                    <ChevronDown size={14} className="text-muted shrink-0 ml-1" />
                  ) : (
                    <ChevronRight size={14} className="text-muted shrink-0 ml-1" />
                  )}
                </button>

                {/* Section Items */}
                {isOpen && (
                  <div className="mt-1 pl-1 space-y-0.5">
                    {section.isComplex ? (
                      // Handle complex nesting like Admin Department
                      section.groups?.map(group => {
                        if (group.items.length === 0) return null
                        return (
                          <div key={group.title} className="mt-2 pt-2 border-t border-surface-divider/20 first:mt-0 first:pt-0 first:border-0">
                            <p className="px-3 text-[10px] font-semibold text-muted/90 uppercase tracking-wide">
                              {group.title}
                            </p>
                            {group.subtitle && (
                              <p className="px-3 text-[9px] text-muted/70 italic mb-1">{group.subtitle}</p>
                            )}
                            <div className="space-y-0.5">
                              {group.items.map(item => (
                                <NavLink
                                  key={item.path}
                                  to={item.path}
                                  className={({ isActive }) =>
                                    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
                                      isActive ? 'bg-primary-light text-primary-text font-semibold' : 'text-muted hover:bg-surface-hover hover:text-ink'
                                    }`
                                  }
                                >
                                  {item.icon}
                                  <span className="truncate">{item.label}</span>
                                </NavLink>
                              ))}
                            </div>
                          </div>
                        )
                      })
                    ) : (
                      // Handle normal departments
                      section.items?.map(item => (
                        <NavLink
                          key={item.path}
                          to={item.path}
                          className={({ isActive }) =>
                            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
                              isActive ? 'bg-primary-light text-primary-text font-semibold' : 'text-muted hover:bg-surface-hover hover:text-ink'
                            }`
                          }
                        >
                          {item.icon}
                          <span className="truncate">{item.label}</span>
                        </NavLink>
                      ))
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </nav>
        <div className="border-t border-surface-divider p-3">
          <div className="mb-2 flex items-center gap-2">
            <ThemeToggle theme={theme} cycleTheme={cycleTheme} />
            <HelpMenu />
            <NavLink
              to="/settings"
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
      </aside>

      {/* Mobile top bar */}
      <header className="md:hidden border-b border-surface-border bg-bg px-4 py-3 flex items-center justify-between">
        <NavLink to="/dashboard" className="text-base font-bold text-primary">{settings.church_name || 'Church Portal'}</NavLink>
        <div className="flex items-center gap-2">
          <ThemeToggle theme={theme} cycleTheme={cycleTheme} />
          <button type="button" onClick={onLogout} aria-label="Log out" className="rounded-lg p-2.5 text-muted hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><LogOut size={20} strokeWidth={1.5} /></button>
        </div>
      </header>

      <main className="px-4 py-6 md:ml-64">
        <div className="mx-auto max-w-6xl">
          <Outlet context={{ token, user, members, events, refreshMembers, refreshEvents, settings, setSettings }} />
        </div>
      </main>

      {/* Mobile bottom tab bar */}
      <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-40 flex gap-1 overflow-x-auto border-t border-surface-border bg-bg px-2 py-1 safe-area-pb md:hidden">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex min-w-[4.5rem] flex-col items-center gap-0.5 rounded-lg px-3 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${isActive ? 'bg-primary-light text-primary-text' : 'text-muted'}`
            }
          >
            {item.icon}
            {item.label}
          </NavLink>
        ))}
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex min-w-[4.5rem] flex-col items-center gap-0.5 rounded-lg px-3 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${isActive ? 'bg-primary-light text-primary-text' : 'text-muted'}`
          }
        >
          <Settings size={20} strokeWidth={1.5} />
          Settings
        </NavLink>
      </nav>
    </div>
  )
}

export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY))
  const [user, setUser] = useState<User | null>(null)
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [booting, setBooting] = useState(true)

  useEffect(() => {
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
    if (token) await logout(token).catch(() => undefined)
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setUser(null)
    setSettings(null)
  }

  if (booting) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-muted" role="status">Loading…</div>
  }

  if (!token || !user || !settings) {
    return <LoginPage onLogin={(newToken, newUser) => { setToken(newToken); setUser(newUser) }} />
  }

  if (settings.setup_completed === 'false') {
    return (
      <CurrencyProvider token={token}>
        <SetupMode token={token} settings={settings} onSetupComplete={(newSettings) => setSettings(newSettings)} />
      </CurrencyProvider>
    )
  }

  return (
    <CurrencyProvider token={token}>
      <TourProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Shell user={user} token={token} settings={settings} setSettings={setSettings} onLogout={handleLogout} />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              
              {/* 1. About Celebration Church Family */}
              <Route path="/about" element={<Navigate to="/about/constitution" replace />} />
              <Route path="/about/:tab" element={<AboutPage />} />

              {/* 2. Celeb Family Tree and Life Groups */}
              <Route path="/members" element={<MembersPage />} />
              <Route path="/hierarchy" element={<HierarchyPage />} />
              <Route path="/households" element={<HouseholdsPage />} />
              <Route path="/groups" element={<GroupsPage />} />

              {/* 3. Administrative Department */}
              <Route path="/admin/economical" element={<Navigate to="/admin/economical/nlj" replace />} />
              <Route path="/admin/economical/:tab" element={<EconomicalDeptPage />} />
              <Route path="/giving" element={canViewGiving(user) ? <GivingPage /> : <Navigate to="/dashboard" replace />} />
              <Route path="/finance" element={canViewGiving(user) ? <FinancePage /> : <Navigate to="/dashboard" replace />} />
              <Route path="/finance-reports" element={canViewGiving(user) ? <FinanceReportsPage /> : <Navigate to="/dashboard" replace />} />

              {/* 4. Auxiliary Department */}
              <Route path="/auxiliary" element={<Navigate to="/auxiliary/technical/worship" replace />} />
              <Route path="/auxiliary/technical/:team" element={<AuxiliaryTeamPage />} />
              <Route path="/auxiliary/environmental/:team" element={<AuxiliaryTeamPage />} />
              <Route path="/auxiliary/associations/:team" element={<AuxiliaryTeamPage />} />
              <Route path="/auxiliary/:tab" element={<AuxiliaryPage />} />

              {/* 5. Church Legal Department */}
              <Route path="/legal" element={<Navigate to="/legal/presbytery" replace />} />
              <Route path="/legal/:tab" element={<LegalPage />} />

              {/* Legacy/General */}
              <Route path="/prayer-requests" element={<PrayerRequestsPage />} />
              <Route path="/ministries" element={<MinistriesPage />} />
              <Route path="/discipleship" element={<DiscipleshipPage />} />
              <Route path="/events" element={<EventsPage />} />
              <Route path="/schedule" element={<SchedulePage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/me" element={<MyProfilePage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </TourProvider>
    </CurrencyProvider>
  )
}
