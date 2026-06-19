import { useState, useEffect } from 'react'
import { useOutletContext, useNavigate } from 'react-router-dom'
import { fetchDashboard, fetchMember, type DashboardStats, type Member, STATUSES } from '../lib/api'
import { ErrorBanner, Skeleton, MemberDetailModal, GrowthPathPopover } from '../lib/ui'
import { StatusBreakdown, GrowthBreakdown, TransitionsChart } from '../lib/charts'
import { Loader2 } from 'lucide-react'

export function Dashboard() {
  const { token } = useOutletContext<{ token: string }>()
  const navigate = useNavigate()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [viewing, setViewing] = useState<Member | null>(null)
  const [showDetail, setShowDetail] = useState(false)
  const [loadingId, setLoadingId] = useState<number | null>(null)

  useEffect(() => {
    fetchDashboard(token)
      .then(setStats)
      .catch((err) => { setError(err instanceof Error ? err.message : 'Failed to load dashboard') })
      .finally(() => setLoading(false))
  }, [token])

  async function startViewing(m: Member) {
    if (loadingId) return
    setLoadingId(m.id)
    try {
      const full = await fetchMember(token, m.id)
      setViewing(full)
      setShowDetail(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load member details')
    } finally {
      setLoadingId(null)
    }
  }

  if (loading) return (
    <div>
      <Skeleton className="h-6 w-24" />
      <Skeleton className="h-4 w-full max-w-prose mt-2" />
      <div className="mb-12">
        <div className="flex items-baseline justify-between mb-4">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-16" />
        </div>
        <div className="rounded-xl border border-surface-border bg-bg px-6 py-4 shadow-card">
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-4 w-full" />)}
          </div>
        </div>
      </div>
    </div>
  )
  if (error) return <ErrorBanner message={error} onDismiss={() => setError('')} />
  if (!stats) return <ErrorBanner message="Failed to load dashboard." />

  const leaderReady = stats.by_growth_stage.leader_ready ?? 0
  const visitors = stats.by_status.visitor ?? 0
  const activeMembers = stats.by_status.member ?? 0
  const recentCount = stats.recent_members.length

  function buildSummary(s: DashboardStats, active: number, leaders: number, visiting: number): string {
    const parts: string[] = []
    parts.push(`${s.total_members} member${s.total_members === 1 ? '' : 's'}`)
    if (s.total_groups > 0) parts.push(`across ${s.total_groups} group${s.total_groups === 1 ? '' : 's'}`)
    if (active > 0) parts.push(`${active} active`)
    if (leaders > 0) parts.push(`${leaders} ready to lead`)
    if (visiting > 0) parts.push(`${visiting} visiting`)
    if (parts.length <= 2) return `Your church: ${parts.join(' · ')}.`
    const head = parts.slice(0, -1).join(', ')
    const tail = parts[parts.length - 1]
    return `Your church of ${head}, and ${tail}.`
  }

  return (
    <div>
      {showDetail && viewing && (
        <MemberDetailModal
          member={viewing}
          onClose={() => { setViewing(null); setShowDetail(false) }}
          onEdit={() => {
            const memberId = viewing.id
            setShowDetail(false)
            setViewing(null)
            navigate('/members', { state: { openMemberId: memberId, openForEdit: true } })
          }}
        />
      )}

      {/* Page heading + warm summary */}
      <div className="mb-10">
        <h1 className="text-xl font-semibold text-ink">Dashboard</h1>
        <p className="mt-2 text-sm text-muted max-w-prose">{buildSummary(stats, activeMembers, leaderReady, visitors)}</p>
      </div>

      {/* People snapshot — hero section */}
      <section className="mb-12">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="text-sm font-semibold text-ink">
            {recentCount === 0 ? 'Get started' : 'Recent members'}
          </h2>
          {recentCount > 0 && (
            <span className="text-xs text-muted">{recentCount} recently added</span>
          )}
        </div>
        {stats.recent_members.length === 0 ? (
          <div className="rounded-xl border border-surface-border bg-bg px-6 py-8 shadow-card text-center">
            <p className="text-sm text-muted">No members yet. Add your first member to start tracking your church community.</p>
            <button
              onClick={() => navigate('/members', { state: { openForCreate: true } })}
              className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
            >Add your first member</button>
          </div>
        ) : (
          <div className="rounded-xl border border-surface-border bg-bg px-6 py-4 shadow-card">
            <ul className="divide-y divide-surface-divider">
              {stats.recent_members.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => startViewing(m)}
                    disabled={loadingId === m.id}
                    className="flex w-full items-center justify-between py-3.5 text-left hover:bg-surface-hover -mx-3 px-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">{m.name}</p>
                      <p className="text-xs text-muted mt-0.5">{m.phone}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {loadingId === m.id ? (
                        <Loader2 size={16} strokeWidth={1.5} className="animate-spin text-muted" />
                      ) : (
                        <>
                          <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUSES[m.status].bg} ${STATUSES[m.status].text}`}>{STATUSES[m.status].label}</span>
                          <GrowthPathPopover currentStage={m.growth_stage} />
                        </>
                      )}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Chart panels — supporting data */}
      <section className="space-y-8">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
            <h2 id="dashboard-status-chart" className="mb-2 text-sm font-semibold text-ink">Where people are</h2>
            <StatusBreakdown counts={stats.by_status} labelledBy="dashboard-status-chart" />
          </div>
          <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
            <h2 id="dashboard-growth-chart" className="mb-2 text-sm font-semibold text-ink">Growth Path</h2>
            <GrowthBreakdown counts={stats.by_growth_stage} labelledBy="dashboard-growth-chart" />
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
          <h2 id="dashboard-activity-chart" className="mb-2 text-sm font-semibold text-ink">Growth over time</h2>
          <TransitionsChart monthly={stats.monthly_transitions} labelledBy="dashboard-activity-chart" />
        </div>
      </section>
    </div>
  )
}
