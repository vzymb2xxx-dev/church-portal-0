import { useState, useEffect } from 'react'
import { fetchDashboard, type DashboardStats, STATUSES, GROWTH_STAGES } from '../lib/api'
import { ErrorBanner, Skeleton } from '../lib/ui'
import { Users, LayoutGrid, Star, Activity } from 'lucide-react'

export function Dashboard({ token }: { token: string }) {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchDashboard(token)
      .then(setStats)
      .catch((err) => { setError(err instanceof Error ? err.message : 'Failed to load dashboard') })
      .finally(() => setLoading(false))
  }, [token])

  if (loading) return (
    <div className="space-y-6">
      <Skeleton className="h-6 w-24" />
      <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
        <div className="flex flex-wrap gap-x-8 gap-y-2">
          {Array.from({ length: 4 }).map((_, i) => <div key={i}><Skeleton className="h-3 w-16 mb-1" /><Skeleton className="h-5 w-12" /></div>)}
        </div>
      </div>
    </div>
  )
  if (error) return <ErrorBanner message={error} onDismiss={() => setError('')} />
  if (!stats) return <ErrorBanner message="Failed to load dashboard." />

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-ink">Dashboard</h1>

      {/* Compact stat strip — inline labeled values, no oversized numbers */}
      <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
        <div className="flex flex-wrap gap-x-8 gap-y-2">
          <div>
            <p className="flex items-center gap-1 text-sm text-muted"><Users size={14} strokeWidth={1.5} />Members</p>
            <p className="text-lg font-semibold text-ink">{stats.total_members}</p>
          </div>
          <div>
            <p className="flex items-center gap-1 text-sm text-muted"><LayoutGrid size={14} strokeWidth={1.5} />Groups</p>
            <p className="text-lg font-semibold text-ink">{stats.total_groups}</p>
          </div>
          <div>
            <p className="flex items-center gap-1 text-sm text-muted"><Activity size={14} strokeWidth={1.5} />Active members</p>
            <p className="text-lg font-semibold text-ink">{stats.by_status.member ?? 0}</p>
          </div>
          <div>
            <p className="flex items-center gap-1 text-sm text-accent-text"><Star size={14} strokeWidth={1.5} />Leaders ready</p>
            <p className="text-lg font-semibold text-accent">{stats.by_growth_stage.leader_ready ?? 0}</p>
          </div>
        </div>
      </div>

      {/* Breakdown panels */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
          <h2 className="text-sm font-semibold text-ink">By Status</h2>
          <ul className="mt-3 space-y-2">
            {Object.entries(STATUSES).map(([key, { label, bg }]) => (
              <li key={key} className="flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-2">
                  <span className={`inline-block h-2 w-2 rounded-full ${bg}`} />
                  <span className="text-muted">{label}</span>
                </span>
                <span className="font-medium text-ink">{stats.by_status[key] ?? 0}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
          <h2 className="text-sm font-semibold text-ink">Growth Path</h2>
          <ul className="mt-3 space-y-2">
            {Object.entries(GROWTH_STAGES).map(([key, { label, bg }]) => (
              <li key={key} className="flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-2">
                  <span className={`inline-block h-2 w-2 rounded-full ${bg}`} />
                  <span className="text-muted">{label}</span>
                </span>
                <span className="font-medium text-ink">{stats.by_growth_stage[key] ?? 0}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Recent members */}
      <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
        <h2 className="text-sm font-semibold text-ink">Recent Members</h2>
        {stats.recent_members.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No members yet. Add your first member to get started.</p>
        ) : (
          <ul className="mt-3 divide-y divide-surface-divider">
            {stats.recent_members.map((m) => (
              <li key={m.id} className="flex items-center justify-between py-2 text-sm">
                <span className="text-ink">{m.name}</span>
                <span className="text-muted">{STATUSES[m.status].label} · {GROWTH_STAGES[m.growth_stage].label}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
