import { useState, useEffect, useCallback } from 'react'
import { BrowserRouter, Routes, Route, Navigate, NavLink, Outlet } from 'react-router-dom'
import {
  TOKEN_KEY,
  fetchUser,
  fetchMembers,
  fetchEvents,
  fetchSettings,
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  canViewGiving,
  login,
  logout,
  type User,
  type Member,
  type Event as ApiEvent,
  type AppSettings,
  type AppNotification,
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
import { MyProfilePage } from './pages/MyProfilePage'
import { SettingsPage } from './pages/SettingsPage'
import { LayoutDashboard, Users, LayoutGrid, HandCoins, CalendarDays, Settings, LogOut, LogIn, HelpCircle, Home, HeartHandshake, GitBranch, Shield, GraduationCap, Wallet, CalendarClock, BarChart3, Bell, UserCircle } from 'lucide-react'
import { useTheme, useAccent, ThemeToggle, CurrencyProvider } from './lib/ui'
import { TourProvider, useTour, TOURS } from './lib/tour'

function NotificationBell({ token }: { token: string }) {
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [open, setOpen] = useState(false)

  const load = useCallback(() => {
    fetchNotifications(token)
      .then(res => { setNotifications(res.notifications); setUnreadCount(res.unread_count) })
      .catch(() => {})
  }, [token])

  useEffect(() => {
    load()
    const interval = setInterval(load, 30000)
    return () => clearInterval(interval)
  }, [load])

  async function handleMarkRead(id: number) {
    await markNotificationRead(token, id)
    load()
  }

  async function handleMarkAllRead() {
    await markAllNotificationsRead(token)
    load()
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative rounded-lg p-2 text-muted hover:text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
        title="Notifications"
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell size={16} strokeWidth={1.5} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-error px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute bottom-full right-0 mb-2 w-80 rounded-xl border border-surface-border bg-bg p-3 shadow-xl z-50 animate-dropdown-in max-h-[400px] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-surface-divider pb-2 mb-2">
              <h4 className="text-xs font-bold text-ink">Notifications</h4>
              {unreadCount > 0 && (
                <button onClick={handleMarkAllRead} className="text-xs text-primary hover:text-primary-hover font-medium">Mark all read</button>
              )}
            </div>
            {notifications.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted">No notifications</p>
            ) : (
              <div className="space-y-1">
                {notifications.map(n => (
                  <button
                    key={n.id}
                    onClick={() => !n.read_at && handleMarkRead(n.id)}
                    className={`w-full text-left rounded-lg px-2 py-2 transition hover:bg-surface-hover ${!n.read_at ? 'bg-primary-light/30' : ''}`}
                  >
                    <p className="text-xs font-medium text-ink">{n.title}</p>
                    {n.body && <p className="text-xs text-muted">{n.body}</p>}
                    <p className="text-[10px] text-muted">{new Date(n.created_at).toLocaleDateString()}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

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

  const navSections = [
    {
      title: 'Overview', items: [
        { path: '/dashboard', label: 'Dashboard', tourId: 'nav-dashboard', icon: <LayoutDashboard size={20} strokeWidth={1.5} /> },
        { path: '/analytics', label: 'Analytics', tourId: 'nav-analytics', icon: <BarChart3 size={20} strokeWidth={1.5} /> },
      ]
    },
    {
      title: 'Community', items: [
        { path: '/members', label: 'Members', tourId: 'nav-members', icon: <Users size={20} strokeWidth={1.5} /> },
        { path: '/households', label: 'Households', tourId: 'nav-households', icon: <Home size={20} strokeWidth={1.5} /> },
        { path: '/hierarchy', label: 'Family Tree', tourId: 'nav-hierarchy', icon: <GitBranch size={20} strokeWidth={1.5} /> },
        { path: '/groups', label: 'Life Groups', tourId: 'nav-groups', icon: <LayoutGrid size={20} strokeWidth={1.5} /> },
      ]
    },
    {
      title: 'Discipleship', items: [
        { path: '/discipleship', label: 'Discipleship', tourId: 'nav-discipleship', icon: <GraduationCap size={20} strokeWidth={1.5} /> },
        { path: '/prayer-requests', label: 'Prayer', tourId: 'nav-prayer', icon: <HeartHandshake size={20} strokeWidth={1.5} /> },
      ]
    },
    {
      title: 'Finance', items: canViewGiving(user) ? [
        { path: '/giving', label: 'Giving', tourId: 'nav-giving', icon: <HandCoins size={20} strokeWidth={1.5} /> },
        { path: '/finance', label: 'Finance', tourId: 'nav-finance', icon: <Wallet size={20} strokeWidth={1.5} /> },
        { path: '/finance-reports', label: 'Reports', tourId: 'nav-reports', icon: <BarChart3 size={20} strokeWidth={1.5} /> },
      ] : []
    },
    {
      title: 'Ministries', items: [
        { path: '/ministries', label: 'Ministries', tourId: 'nav-ministries', icon: <Shield size={20} strokeWidth={1.5} /> },
        { path: '/events', label: 'Events', tourId: 'nav-events', icon: <CalendarDays size={20} strokeWidth={1.5} /> },
        { path: '/schedule', label: 'Schedule', tourId: 'nav-schedule', icon: <CalendarClock size={20} strokeWidth={1.5} /> },
      ]
    },
    {
      title: 'Account', items: [
        { path: '/me', label: 'My Profile', tourId: 'nav-me', icon: <UserCircle size={20} strokeWidth={1.5} /> },
      ]
    },
  ]
  const navItems = navSections.flatMap(s => s.items)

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
        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4">
          {navSections.map(section => section.items.length === 0 ? null : (
            <div key={section.title} className="mb-1">
              <p className="px-3 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">{section.title}</p>
              <div className="space-y-1">
                {section.items.map(item => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    data-tour-id={item.tourId}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${isActive ? 'bg-primary-light text-primary-text' : 'text-muted hover:bg-surface-hover hover:text-ink'}`
                    }
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="border-t border-surface-divider p-3">
          <div className="mb-2 flex items-center gap-2">
            <ThemeToggle theme={theme} cycleTheme={cycleTheme} />
            <NotificationBell token={token} />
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
              <Route path="/members" element={<MembersPage />} />
              <Route path="/hierarchy" element={<HierarchyPage />} />
              <Route path="/households" element={<HouseholdsPage />} />
              <Route path="/groups" element={<GroupsPage />} />
              <Route path="/prayer-requests" element={<PrayerRequestsPage />} />
              <Route path="/ministries" element={<MinistriesPage />} />
              <Route path="/discipleship" element={<DiscipleshipPage />} />
              <Route path="/giving" element={canViewGiving(user) ? <GivingPage /> : <Navigate to="/dashboard" replace />} />
              <Route path="/finance" element={canViewGiving(user) ? <FinancePage /> : <Navigate to="/dashboard" replace />} />
              <Route path="/finance-reports" element={canViewGiving(user) ? <FinanceReportsPage /> : <Navigate to="/dashboard" replace />} />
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
