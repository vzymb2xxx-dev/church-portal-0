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
import { GroupsPage } from './pages/GroupsPage'
import { GivingPage } from './pages/GivingPage'
import { EventsPage } from './pages/EventsPage'
import { SettingsPage } from './pages/SettingsPage'
import { LayoutDashboard, Users, LayoutGrid, HandCoins, CalendarDays, Settings, LogOut, LogIn, HelpCircle } from 'lucide-react'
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
      >
        <HelpCircle size={16} strokeWidth={1.5} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-56 rounded-xl border border-surface-border bg-bg p-3 shadow-xl z-50 animate-tourFadeIn">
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

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', tourId: 'nav-dashboard', icon: <LayoutDashboard size={20} strokeWidth={1.5} /> },
    { path: '/members', label: 'Members', tourId: 'nav-members', icon: <Users size={20} strokeWidth={1.5} /> },
    { path: '/groups', label: 'Groups', tourId: 'nav-groups', icon: <LayoutGrid size={20} strokeWidth={1.5} /> },
    ...(canViewGiving(user) ? [{ path: '/giving', label: 'Giving', tourId: 'nav-giving', icon: <HandCoins size={20} strokeWidth={1.5} /> }] : []),
    { path: '/events', label: 'Events', tourId: 'nav-events', icon: <CalendarDays size={20} strokeWidth={1.5} /> },
  ]

  const { theme, cycleTheme } = useTheme()
  useAccent() // apply persisted accent on mount

  return (
    <div className="min-h-screen bg-surface pb-16 md:pb-0">
      {/* Desktop header */}
      <header className="hidden md:block border-b border-surface-border bg-bg">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-6">
            <NavLink to="/dashboard" className="text-base font-bold text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded-lg">
              {settings.church_name || 'Church Portal'}
            </NavLink>
            <nav aria-label="Main navigation" className="flex gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  data-tour-id={item.tourId}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${isActive ? 'bg-primary-light text-primary-text' : 'text-muted hover:bg-surface-hover'}`
                  }
                >
                  {item.icon}
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle theme={theme} cycleTheme={cycleTheme} />
            <HelpMenu />
            {/* User info group */}
            <div className="flex items-center gap-1 rounded-xl border border-surface-border bg-surface px-1 py-1">
              <span className="pl-2 pr-1 text-sm font-medium text-ink">{user.name}</span>
              <span className="hidden rounded-md bg-bg px-2 py-1 text-xs font-medium text-muted lg:inline">{user.role.replace('_', ' ')}</span>
              <NavLink
                to="/settings"
                title="Settings"
                aria-label="Settings"
                className={({ isActive }) =>
                  `rounded-lg p-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${isActive ? 'text-primary' : 'text-muted hover:text-ink hover:bg-surface-hover'}`
                }
              >
                <Settings size={16} strokeWidth={1.5} />
              </NavLink>
              <button
                type="button"
                onClick={onLogout}
                title="Log out"
                aria-label="Log out"
                className="rounded-lg p-2 text-muted transition hover:text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
              >
                <LogOut size={16} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile top bar */}
      <header className="md:hidden border-b border-surface-border bg-bg px-4 py-3 flex items-center justify-between">
        <NavLink to="/dashboard" className="text-base font-bold text-primary">{settings.church_name || 'Church Portal'}</NavLink>
        <div className="flex items-center gap-2">
          <ThemeToggle theme={theme} cycleTheme={cycleTheme} />
          <button type="button" onClick={onLogout} aria-label="Log out" className="rounded-lg p-2.5 text-muted hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><LogOut size={20} strokeWidth={1.5} /></button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet context={{ token, user, members, events, refreshMembers, refreshEvents, settings, setSettings }} />
      </main>

      {/* Mobile bottom tab bar */}
      <nav aria-label="Mobile navigation" className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-surface-border bg-bg flex justify-around py-1 safe-area-pb">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-3 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${isActive ? 'text-primary-text' : 'text-muted'}`
            }
          >
            {item.icon}
            {item.label}
          </NavLink>
        ))}
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-3 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${isActive ? 'text-primary-text' : 'text-muted'}`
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
              <Route path="/groups" element={<GroupsPage />} />
              <Route path="/giving" element={canViewGiving(user) ? <GivingPage /> : <Navigate to="/dashboard" replace />} />
              <Route path="/events" element={<EventsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </TourProvider>
    </CurrencyProvider>
  )
}
