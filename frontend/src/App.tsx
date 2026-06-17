import { useState, useEffect } from 'react'
import {
  TOKEN_KEY,
  fetchUser,
  login,
  logout,
  type User,
} from './lib/api'
import { Dashboard } from './pages/Dashboard'
import { MembersPage } from './pages/MembersPage'
import { GroupsPage } from './pages/GroupsPage'

type Page = 'dashboard' | 'members' | 'groups'

function LoginPage({ onLogin }: { onLogin: (token: string, user: User) => void }) {
  const [email, setEmail] = useState('admin@church.local')
  const [password, setPassword] = useState('password')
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
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-surface-border bg-bg p-8 shadow-card">
        <div className="mb-8 text-center">
          <p className="text-sm font-medium text-primary">Church Portal</p>
          <h1 className="mt-2 text-2xl font-semibold text-ink">Sign in</h1>
          <p className="mt-1 text-sm text-muted">Manage members and small groups</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1 block text-sm font-medium text-ink">Email</label>
            <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" required />
          </div>
          <div>
            <label htmlFor="login-password" className="mb-1 block text-sm font-medium text-ink">Password</label>
            <input id="login-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" required />
          </div>
          {error && <p className="rounded-lg bg-error-light px-3 py-2 text-sm text-error-text">{error}</p>}
          <button type="submit" disabled={loading} className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-bg transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  )
}

function Shell({ user, token, onLogout, page, setPage }: {
  user: User; token: string; onLogout: () => void; page: Page; setPage: (p: Page) => void
}) {
  const navItems: { key: Page; label: string }[] = [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'members', label: 'Members' },
    { key: 'groups', label: 'Groups' },
  ]

  return (
    <div className="min-h-screen bg-surface">
      <header className="border-b border-surface-border bg-bg">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-6">
            <p className="text-sm font-medium text-primary">Church Portal</p>
            <nav className="flex gap-1">
              {navItems.map((item) => (
                <button
                  key={item.key}
                  onClick={() => setPage(item.key)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${page === item.key ? 'bg-primary-light text-primary-text' : 'text-muted hover:bg-surface-hover'}`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted">{user.name}</span>
            <button type="button" onClick={onLogout} className="rounded-lg border border-surface-border px-3 py-1.5 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Log out</button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        {page === 'dashboard' && <Dashboard token={token} />}
        {page === 'members' && <MembersPage token={token} />}
        {page === 'groups' && <GroupsPage token={token} />}
      </main>
    </div>
  )
}

export default function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY))
  const [user, setUser] = useState<User | null>(null)
  const [booting, setBooting] = useState(true)
  const [page, setPage] = useState<Page>('dashboard')

  useEffect(() => {
    if (!token) { setBooting(false); return }
    fetchUser(token)
      .then(setUser)
      .catch(() => { localStorage.removeItem(TOKEN_KEY); setToken(null) })
      .finally(() => setBooting(false))
  }, [token])

  async function handleLogout() {
    if (token) await logout(token).catch(() => undefined)
    localStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setUser(null)
    setPage('dashboard')
  }

  if (booting) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-muted">Loading…</div>
  }

  if (!token || !user) {
    return <LoginPage onLogin={(newToken, newUser) => { setToken(newToken); setUser(newUser) }} />
  }

  return <Shell user={user} token={token} onLogout={handleLogout} page={page} setPage={setPage} />
}
