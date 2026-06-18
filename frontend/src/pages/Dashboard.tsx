import { useState, useEffect } from 'react'
import { useOutletContext } from 'react-router-dom'
import { fetchDashboard, type DashboardStats, STATUSES, GROWTH_STAGES } from '../lib/api'
import { ErrorBanner, Skeleton } from '../lib/ui'
import { StatusDonut, GrowthDonut, TransitionsChart } from '../lib/charts'
import { Users, LayoutGrid, Star, Activity, UserPlus } from 'lucide-react'

export function Dashboard() {
  const { token } = useOutletContext<{ token: string }>()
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
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className="rounded-xl border border-surface-border bg-bg p-5 shadow-card"><Skeleton className="h-4 w-16 mb-2" /><Skeleton className="h-8 w-20" /></div>)}
      </div>
      <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
        <Skeleton className="h-4 w-32 mb-3" />
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-4 w-full" />)}
        </div>
      </div>
    </div>
  )
  if (error) return <ErrorBanner message={error} onDismiss={() => setError('')} />
  if (!stats) return <ErrorBanner message="Failed to load dashboard." />

  const leaderReady = stats.by_growth_stage.leader_ready ?? 0
  const visitors = stats.by_status.visitor ?? 0
  const activeMembers = stats.by_status.member ?? 0

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-ink">Dashboard</h1>

      {/* Overview stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
          <p className="flex items-center gap-1.5 text-sm text-muted"><Users size={14} strokeWidth={1.5} />Members</p>
          <p className="mt-1 text-[length:var(--font-size-stat-number)] font-[weight:var(--font-weight-stat-number)] tracking-[var(--letter-spacing-stat-number)] leading-[var(--line-height-stat-number)] text-ink">{stats.total_members}</p>
        </div>
        <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
          <p className="flex items-center gap-1.5 text-sm text-muted"><LayoutGrid size={14} strokeWidth={1.5} />Small groups</p>
          <p className="mt-1 text-[length:var(--font-size-stat-number)] font-[weight:var(--font-weight-stat-number)] tracking-[var(--letter-spacing-stat-number)] leading-[var(--line-height-stat-number)] text-ink">{stats.total_groups}</p>
        </div>
        <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
          <p className="flex items-center gap-1.5 text-sm text-muted"><Activity size={14} strokeWidth={1.5} />Active members</p>
          <p className="mt-1 text-[length:var(--font-size-stat-number)] font-[weight:var(--font-weight-stat-number)] tracking-[var(--letter-spacing-stat-number)] leading-[var(--line-height-stat-number)] text-ink">{activeMembers}</p>
        </div>
        <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card bg-accent-light">
          <p className="flex items-center gap-1.5 text-sm text-accent-text"><Star size={14} strokeWidth={1.5} />Ready to lead</p>
          <p className="mt-1 text-[length:var(--font-size-stat-number)] font-[weight:var(--font-weight-stat-number)] tracking-[var(--letter-spacing-stat-number)] leading-[var(--line-height-stat-number)] text-accent">{leaderReady}</p>
        </div>
      </div>

      {/* People snapshot — recent members as the primary content */}
      <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-ink">Recent members</h2>
          <p className="text-sm text-muted">{visitors} visitors this period</p>
        </div>
        {stats.recent_members.length === 0 ? (
          <p className="text-sm text-muted">No members yet. Add your first member to get started.</p>
        ) : (
          <ul className="divide-y divide-surface-divider">
            {stats.recent_members.map((m) => (
              <li key={m.id} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="shrink-0 inline-flex items-center justify-center rounded-full h-8 w-8 bg-primary-light text-primary-text">
                    <UserPlus size={14} strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">{m.name}</p>
                    <p className="text-xs text-muted">{m.phone}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUSES[m.status].bg} ${STATUSES[m.status].text}`}>{STATUSES[m.status].label}</span>
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${GROWTH_STAGES[m.growth_stage].bg} ${GROWTH_STAGES[m.growth_stage].text}`}>{GROWTH_STAGES[m.growth_stage].label}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Chart panels */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
          <h2 className="mb-2 text-sm font-semibold text-ink">By Status</h2>
          <StatusDonut counts={stats.by_status} />
        </div>
        <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
          <h2 className="mb-2 text-sm font-semibold text-ink">Growth Path</h2>
          <GrowthDonut counts={stats.by_growth_stage} />
        </div>
      </div>

      {/* Growth activity chart */}
      <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
        <h2 className="mb-2 text-sm font-semibold text-ink">Growth Activity</h2>
        <TransitionsChart monthly={stats.monthly_transitions} />
      </div>
    </div>
  )
}
