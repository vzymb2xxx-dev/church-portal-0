import { useState, useEffect } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  fetchMyProfile,
  GROWTH_STAGES, STATUSES,
  type MyProfile,
} from '../lib/api'
import { ErrorBanner, formatCurrency, fmtDate } from '../lib/ui'
import { User, CalendarDays, GraduationCap, CalendarClock, HandCoins, GitBranch } from 'lucide-react'

type OutletCtx = { token: string }

export function MyProfilePage() {
  const { token } = useOutletContext<OutletCtx>()
  const [profile, setProfile] = useState<MyProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchMyProfile(token)
      .then(setProfile)
      .catch(() => setError('No member profile linked to your account.'))
      .finally(() => setLoading(false))
  }, [token])

  if (loading) return <div className="py-8 text-sm text-muted">Loading your profile…</div>
  if (error || !profile) return (
    <div className="space-y-4">
      {error && <ErrorBanner message={error} />}
    </div>
  )

  const m = profile.member

  return (
    <div className="space-y-6">
      {/* Profile header */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-light">
          <User size={24} className="text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-ink">{m.name}</h1>
          <div className="mt-1 flex items-center gap-2">
            <span className={`rounded-full px-2 py-0.5 text-xs ${STATUSES[m.status].bg} ${STATUSES[m.status].text}`}>{STATUSES[m.status].label}</span>
            <span className={`rounded-full px-2 py-0.5 text-xs ${GROWTH_STAGES[m.growth_stage].bg} ${GROWTH_STAGES[m.growth_stage].text}`}>{GROWTH_STAGES[m.growth_stage].label}</span>
            {m.church_role && <span className="text-xs text-muted">{m.church_role}</span>}
          </div>
        </div>
      </div>

      {/* Contact info */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-surface-border bg-surface p-3">
          <p className="text-xs text-muted">Phone</p>
          <p className="text-sm text-ink">{m.phone}</p>
        </div>
        <div className="rounded-xl border border-surface-border bg-surface p-3">
          <p className="text-xs text-muted">Email</p>
          <p className="text-sm text-ink">{m.email ?? '—'}</p>
        </div>
        {m.group && (
          <div className="rounded-xl border border-surface-border bg-surface p-3">
            <p className="text-xs text-muted">Cell Group</p>
            <p className="text-sm text-ink">{m.group.name}</p>
          </div>
        )}
        {m.leader && (
          <div className="rounded-xl border border-surface-border bg-surface p-3">
            <p className="text-xs text-muted">Leader</p>
            <p className="text-sm text-ink">{m.leader.name}</p>
          </div>
        )}
        {m.household && (
          <div className="rounded-xl border border-surface-border bg-surface p-3">
            <p className="text-xs text-muted">Household</p>
            <p className="text-sm text-ink">{m.household.name}</p>
          </div>
        )}
        {m.evangelism_date && (
          <div className="rounded-xl border border-surface-border bg-surface p-3">
            <p className="text-xs text-muted">Evangelism Date</p>
            <p className="text-sm text-ink">{fmtDate(m.evangelism_date)}</p>
          </div>
        )}
      </div>

      {/* Growth history */}
      {profile.growth_logs.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-2">
            <GitBranch size={16} className="text-primary" />
            <h2 className="text-sm font-semibold text-ink">Growth Journey</h2>
          </div>
          <div className="space-y-1">
            {profile.growth_logs.map(log => (
              <div key={log.id} className="rounded-lg border border-surface-border bg-surface px-3 py-2">
                <p className="text-sm text-ink">{log.old_stage ?? '—'} → {log.new_stage}</p>
                <p className="text-xs text-muted">{fmtDate(log.created_at)}{log.notes ? ` · ${log.notes}` : ''}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recent events */}
      {profile.recent_events.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-2">
            <CalendarDays size={16} className="text-primary" />
            <h2 className="text-sm font-semibold text-ink">Recent Events Attended</h2>
          </div>
          <div className="space-y-1">
            {profile.recent_events.map(ev => (
              <div key={ev.id} className="rounded-lg border border-surface-border bg-surface px-3 py-2">
                <p className="text-sm text-ink">{ev.name}</p>
                <p className="text-xs text-muted">{fmtDate(ev.date)} · {ev.type}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Giving history */}
      {profile.giving_records && profile.giving_records.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-2">
            <HandCoins size={16} className="text-primary" />
            <h2 className="text-sm font-semibold text-ink">Recent Giving</h2>
          </div>
          <div className="space-y-1">
            {profile.giving_records.map(r => (
              <div key={r.id} className="flex items-center justify-between rounded-lg border border-surface-border bg-surface px-3 py-2">
                <span className="text-sm text-ink capitalize">{r.type}</span>
                <div className="text-right">
                  <p className="text-sm font-semibold text-ink">{formatCurrency(r.amount, r.currency_iso)}</p>
                  <p className="text-xs text-muted">{fmtDate(r.given_at)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Lesson progress */}
      <section>
        <div className="flex items-center gap-2 mb-2">
          <GraduationCap size={16} className="text-primary" />
          <h2 className="text-sm font-semibold text-ink">Discipleship Progress</h2>
        </div>
        <div className="rounded-xl border border-surface-border bg-surface p-3">
          <p className="text-sm text-ink">{profile.completed_lessons.length} lessons completed</p>
        </div>
      </section>

      {/* Service assignments */}
      {profile.service_assignments.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-2">
            <CalendarClock size={16} className="text-primary" />
            <h2 className="text-sm font-semibold text-ink">Service Assignments</h2>
          </div>
          <div className="space-y-1">
            {profile.service_assignments.map(a => (
              <div key={a.id} className="flex items-center justify-between rounded-lg border border-surface-border bg-surface px-3 py-2">
                <div>
                  <p className="text-sm text-ink">{a.event?.name ?? '—'}</p>
                  <p className="text-xs text-muted">{a.ministry?.name ?? '—'} · {a.role}</p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs ${a.status === 'confirmed' ? 'bg-success-light text-success-text' : a.status === 'declined' ? 'bg-error-light text-error-text' : 'bg-status-2 text-status-2-text'}`}>{a.status}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
