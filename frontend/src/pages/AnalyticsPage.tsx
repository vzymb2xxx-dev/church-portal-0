import { useState, useEffect } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  fetchPastoralAnalytics,
  GROWTH_STAGES, STATUSES,
  type PastoralAnalytics,
} from '../lib/api'
import { ErrorBanner, fmtDate } from '../lib/ui'
import { Activity, AlertTriangle, Users, GitBranch, CalendarCheck, TrendingUp } from 'lucide-react'

type OutletCtx = { token: string }

export function AnalyticsPage() {
  const { token } = useOutletContext<OutletCtx>()
  const [data, setData] = useState<PastoralAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchPastoralAnalytics(token)
      .then(setData)
      .catch(() => setError('Failed to load analytics'))
      .finally(() => setLoading(false))
  }, [token])

  if (loading) return <div className="py-8 text-sm text-muted">Loading analytics…</div>

  return (
    <div className="space-y-6">
      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      <div className="flex items-center gap-2">
        <Activity size={20} className="text-primary" />
        <h1 className="text-xl font-bold text-ink">Pastoral Analytics</h1>
      </div>

      {data && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-surface-border bg-surface p-3">
              <div className="flex items-center gap-1 text-xs text-muted"><Users size={12} /> Total Members</div>
              <p className="mt-1 text-lg font-bold text-ink">{Object.values(data.by_status).reduce((a, b) => a + b, 0)}</p>
            </div>
            <div className="rounded-xl border border-surface-border bg-surface p-3">
              <div className="flex items-center gap-1 text-xs text-muted"><AlertTriangle size={12} /> Care Gaps</div>
              <p className="mt-1 text-lg font-bold text-error-text">{data.care_gaps_count}</p>
            </div>
            <div className="rounded-xl border border-surface-border bg-surface p-3">
              <div className="flex items-center gap-1 text-xs text-muted"><CalendarCheck size={12} /> Pending Assignments</div>
              <p className="mt-1 text-lg font-bold text-ink">{data.service_assignments.pending}</p>
            </div>
            <div className="rounded-xl border border-surface-border bg-surface p-3">
              <div className="flex items-center gap-1 text-xs text-muted"><TrendingUp size={12} /> Confirmed</div>
              <p className="mt-1 text-lg font-bold text-success-text">{data.service_assignments.confirmed}</p>
            </div>
          </div>

          {/* Growth funnel */}
          <section>
            <h2 className="mb-2 text-sm font-semibold text-ink">Growth Funnel</h2>
            <div className="space-y-1">
              {Object.entries(GROWTH_STAGES).map(([stage, info]) => {
                const count = data.growth_funnel[stage] ?? 0
                const total = Object.values(data.growth_funnel).reduce((a, b) => a + b, 0) || 1
                const pct = (count / total) * 100
                return (
                  <div key={stage} className="flex items-center gap-3">
                    <span className="w-28 text-xs text-muted">{info.label}</span>
                    <div className="flex-1 h-6 overflow-hidden rounded-full bg-surface-border">
                      <div className={`h-full rounded-full ${info.bg} ${info.text} flex items-center justify-end pr-2 text-xs font-medium`} style={{ width: `${Math.max(8, pct)}%` }}>
                        {count > 0 && count}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Status distribution */}
          <section>
            <h2 className="mb-2 text-sm font-semibold text-ink">Status Distribution</h2>
            <div className="grid grid-cols-3 gap-3">
              {Object.entries(STATUSES).map(([status, info]) => (
                <div key={status} className={`rounded-xl p-3 ${info.bg}`}>
                  <p className={`text-xs ${info.text}`}>{info.label}</p>
                  <p className={`mt-1 text-lg font-bold ${info.text}`}>{data.by_status[status] ?? 0}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Attendance trend */}
          <section>
            <h2 className="mb-2 text-sm font-semibold text-ink">Attendance Trend (Recent Worship Services)</h2>
            <div className="flex items-end gap-2">
              {data.attendance_trend.map(ev => {
                const maxAtt = Math.max(...data.attendance_trend.map(e => e.attendees_count), 1)
                return (
                  <div key={ev.id} className="flex flex-1 flex-col items-center gap-1">
                    <span className="text-xs font-semibold text-ink">{ev.attendees_count}</span>
                    <div className="w-full rounded-t bg-primary" style={{ height: `${(ev.attendees_count / maxAtt) * 80}px` }} />
                    <span className="text-[10px] text-muted">{fmtDate(ev.date).slice(0, 6)}</span>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Leader multiplication */}
          <section>
            <h2 className="mb-2 text-sm font-semibold text-ink">Leader Multiplication (Disciples per Leader)</h2>
            {data.leader_multiplication.length === 0 ? (
              <p className="text-xs text-muted">No leader-disciple relationships found.</p>
            ) : (
              <div className="space-y-1">
                {data.leader_multiplication.map(leader => (
                  <div key={leader.id} className="flex items-center justify-between rounded-lg border border-surface-border bg-surface px-3 py-2">
                    <div className="flex items-center gap-2">
                      <GitBranch size={14} className="text-primary" />
                      <span className="text-sm text-ink">{leader.name}</span>
                      {leader.church_role && <span className="text-xs text-muted">{leader.church_role}</span>}
                    </div>
                    <span className="rounded-full bg-primary-light px-2 py-0.5 text-xs font-medium text-primary-text">{leader.disciples_count} disciples</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Care gaps */}
          <section>
            <h2 className="mb-2 text-sm font-semibold text-ink">Care Gaps — No attendance in 4+ weeks</h2>
            {data.care_gaps.length === 0 ? (
              <p className="text-xs text-success-text">All active members have attended recently. 🎉</p>
            ) : (
              <div className="space-y-1">
                {data.care_gaps.slice(0, 20).map(m => (
                  <div key={m.id} className="flex items-center justify-between rounded-lg border border-surface-border bg-surface px-3 py-2">
                    <div>
                      <p className="text-sm text-ink">{m.name}</p>
                      <p className="text-xs text-muted">{[m.group?.name, m.leader?.name && `Leader: ${m.leader.name}`].filter(Boolean).join(' · ')}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-xs ${STATUSES[m.status as keyof typeof STATUSES]?.bg} ${STATUSES[m.status as keyof typeof STATUSES]?.text}`}>{STATUSES[m.status as keyof typeof STATUSES]?.label}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs ${GROWTH_STAGES[m.growth_stage as keyof typeof GROWTH_STAGES]?.bg} ${GROWTH_STAGES[m.growth_stage as keyof typeof GROWTH_STAGES]?.text}`}>{GROWTH_STAGES[m.growth_stage as keyof typeof GROWTH_STAGES]?.label}</span>
                    </div>
                  </div>
                ))}
                {data.care_gaps.length > 20 && <p className="text-xs text-muted">+ {data.care_gaps.length - 20} more…</p>}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
