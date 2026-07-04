import { useState, useEffect, useMemo } from 'react'
import { useOutletContext, useNavigate } from 'react-router-dom'
import {
  fetchDashboard,
  fetchGivingRecords,
  fetchEvents,
  type DashboardStats,
  type GivingRecord,
  type Event as ApiEvent,
  STATUSES,
} from '../lib/api'
import {
  ErrorBanner,
  Skeleton,
  useCurrency,
  Disclosure,
  type Currency,
  formatCurrency,
} from '../lib/ui'
import {
  MemberGrowthChart,
  StatusDoughnutChart,
  GrowthStageBarChart,
  GivingTypeDoughnutChart,
  GivingTrendChart,
  AttendanceGivingChart,
  GivingByTypeBarChart,
} from '../lib/charts'
import {
  Users,
  Group,
  HandCoins,
  CalendarDays,
  Heart,
  TrendingUp,
  TrendingDown,
  Minus,
  Activity,
  Clock,
  Scale,
  Leaf,
  BadgeCheck,
  ArrowUpRight,
  ChevronRight,
} from 'lucide-react'

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatMonth(key: string): string {
  const [y, mo] = key.split('-')
  return new Date(Number(y), Number(mo) - 1, 1).toLocaleDateString(undefined, {
    month: 'short',
    year: '2-digit',
  })
}

// ── Sub-components ────────────────────────────────────────────────────────────

function KpiCard({
  icon,
  label,
  value,
  sub,
  trend,
  color = 'primary',
}: {
  icon: React.ReactNode
  label: string
  value: string | number
  sub?: string
  trend?: { dir: 'up' | 'down' | 'neutral'; label: string }
  color?: 'primary' | 'teal' | 'green' | 'amber'
}) {
  const colorMap = {
    primary: 'bg-primary-light text-primary',
    teal: 'bg-accent-light text-accent',
    green: 'bg-growth-3 text-growth-3-text',
    amber: 'bg-warning-light text-warning',
  }
  const trendColor = trend?.dir === 'up'
    ? 'text-success'
    : trend?.dir === 'down'
    ? 'text-error'
    : 'text-muted'
  const trendIcon = trend
    ? trend.dir === 'up'
      ? <TrendingUp size={11} strokeWidth={2} />
      : trend.dir === 'down'
      ? <TrendingDown size={11} strokeWidth={2} />
      : <Minus size={11} strokeWidth={2} />
    : null

  return (
    <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card flex gap-4 items-start">
      <div className={`shrink-0 rounded-lg p-2.5 ${colorMap[color]}`}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted font-medium">{label}</p>
        <p className="mt-1 text-2xl font-bold text-ink tabular-nums leading-none">{value}</p>
        {sub && <p className="mt-1 text-xs text-muted truncate">{sub}</p>}
        {trend && (
          <p className={`mt-1 text-xs font-medium ${trendColor} flex items-center gap-0.5`} aria-label={`Trend: ${trend.label}`}>
            {trendIcon}
            {trend.label}
          </p>
        )}
      </div>
    </div>
  )
}

function ChartCard({ title, children, span2 = false }: { title: string; children: React.ReactNode; span2?: boolean }) {
  return (
    <div className={`rounded-xl border border-surface-border bg-bg p-5 shadow-card ${span2 ? 'lg:col-span-2' : ''}`}>
      <p className="text-xs font-medium text-muted mb-3">{title}</p>
      {children}
    </div>
  )
}

function ComingSoonCard({ title, description, icon }: { title: string; description: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card flex flex-col items-center justify-center text-center gap-3 min-h-[180px]">
      <div className="rounded-lg bg-surface p-3 text-muted">{icon}</div>
      <div>
        <p className="text-sm font-semibold text-ink">{title}</p>
        <p className="mt-1 text-xs text-muted max-w-[18rem]">{description}</p>
      </div>
      <span className="inline-flex items-center gap-1 rounded-full bg-warning-light px-2.5 py-1 text-xs font-medium text-warning-text">
        <Clock size={11} strokeWidth={2} />
        Coming soon
      </span>
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="rounded-xl border border-surface-border bg-bg p-5 shadow-card flex gap-4 items-start">
            <Skeleton className="h-10 w-10 rounded-lg shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-7 w-16" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        ))}
      </div>
      {/* Charts row */}
      <div className="grid gap-4 lg:grid-cols-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
            <Skeleton className="h-3 w-28 mb-4" />
            <Skeleton className="h-48 w-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Main Dashboard ────────────────────────────────────────────────────────────

// ── Main Dashboard ────────────────────────────────────────────────────────────
import { useTour, TOURS } from '../lib/tour'
import { Play } from 'lucide-react'

export function Dashboard() {
  const { token } = useOutletContext<{ token: string }>()
  const navigate = useNavigate()
  const { format, currency, convert } = useCurrency()
  const { startTour, seenTours, dismissTour } = useTour()

  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [givingRecords, setGivingRecords] = useState<GivingRecord[]>([])
  const [events, setEvents] = useState<ApiEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      fetchDashboard(token),
      fetchGivingRecords(token),
      fetchEvents(token),
    ])
      .then(([s, g, e]) => {
        setStats(s)
        setGivingRecords(g.data)
        setEvents(e.data)
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load dashboard'))
      .finally(() => setLoading(false))
  }, [token])

  // ── Derived financial metrics ────────────────────────────────────────────
  const financialMetrics = useMemo(() => {
    if (!givingRecords.length) return null

    // ponytail: group by currency_iso — cross-currency sums are meaningless.
    // Main totals use the church's default currency; foreign-currency records
    // are tracked separately for display.
    const inCurrency = givingRecords.filter(r => (r.currency_iso || 'USD') === currency)

    const totalGiving = inCurrency.reduce((s, r) => s + r.amount, 0)

    // By type
    const byType: Record<string, number> = {}
    for (const r of inCurrency) {
      byType[r.type] = (byType[r.type] || 0) + r.amount
    }

    // Monthly trend
    const monthMap: Record<string, number> = {}
    for (const r of inCurrency) {
      const key = r.given_at.slice(0, 7)
      monthMap[key] = (monthMap[key] || 0) + r.amount
    }
    const sortedMonths = Object.keys(monthMap).sort()
    const monthlyTrend = sortedMonths.map(k => ({
      label: formatMonth(k),
      total: monthMap[k],
    }))

    const avgPerRecord = inCurrency.length ? totalGiving / inCurrency.length : 0
    const uniqueGivers = new Set(inCurrency.map(r => r.member_id).filter(Boolean)).size
    const hasForeign = givingRecords.some(r => (r.currency_iso || 'USD') !== currency)

    return { totalGiving, byType, monthlyTrend, avgPerRecord, uniqueGivers, hasForeign }
  }, [givingRecords, currency])

  // ── Per-currency breakdown with conversion to default currency ──────────
  const currencyBreakdown = useMemo(() => {
    if (!givingRecords.length) return null

    const byIso = givingRecords.reduce<Record<string, number>>((acc, r) => {
      const iso = r.currency_iso || 'USD'
      acc[iso] = (acc[iso] || 0) + r.amount
      return acc
    }, {})

    const rows = Object.entries(byIso).map(([iso, raw]) => ({
      iso: iso as Currency,
      raw,
      converted: convert(raw, iso as Currency, currency),
    }))

    const grandTotal = rows.reduce((s, r) => s + r.converted, 0)
    const hasMultiple = rows.length > 1

    return { rows, grandTotal, hasMultiple }
  }, [givingRecords, convert, currency])

  // ── Derived economical metrics ───────────────────────────────────────────
  const economicalMetrics = useMemo(() => {
    if (!events.length) return null

    const recentEvents = [...events]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 8)

    const attendanceGivingData = recentEvents.map(e => ({
      label: e.name.length > 12 ? e.name.slice(0, 12) + '…' : e.name,
      attendance: e.attendees_count,
      giving: e.givers_count ?? 0,
    }))

    const totalAttendance = events.reduce((s, e) => s + e.attendees_count, 0)
    const avgAttendance = events.length ? Math.round(totalAttendance / events.length) : 0
    const totalGivingFromEvents = events.reduce((s, e) => s + (e.total_giving ?? 0), 0)

    return { attendanceGivingData, avgAttendance, totalGivingFromEvents }
  }, [events])

  // ── KPI summary numbers ──────────────────────────────────────────────────
  const activeMembers = stats?.by_status['member'] ?? 0
  const totalMembers = stats?.total_members ?? 0
  const leaderReady = stats?.by_growth_stage['leader_ready'] ?? 0

  const visibleTours = TOURS.filter(t => !seenTours.includes(t.id))

  if (loading) return <DashboardSkeleton />
  if (error) return <ErrorBanner message={error} onDismiss={() => setError('')} />
  if (!stats) return <ErrorBanner message="Failed to load dashboard." />

  return (
    <div className="space-y-10">
      {/* Getting Started Widget */}
      {visibleTours.length > 0 && (
        <section className="rounded-2xl border border-primary-light bg-primary-light p-6 shadow-card transition-all">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-base font-bold text-primary-text">Welcome to your Church Portal</h2>
              <p className="text-xs text-muted mt-0.5">Let's walk you through the core features with quick interactive guides.</p>
            </div>
            <button
              onClick={() => visibleTours.forEach(t => dismissTour(t.id))}
              className="text-xs text-muted hover:text-ink font-semibold"
            >
              Dismiss checklist
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {visibleTours.map(t => (
              <div key={t.id} className="rounded-xl border border-surface-border bg-bg p-4 flex justify-between items-center shadow-sm">
                <div>
                  <h3 className="text-sm font-semibold text-ink">{t.title}</h3>
                  <p className="text-xs text-muted mt-1 max-w-[18rem]">{t.description}</p>
                </div>
                <button
                  onClick={() => startTour(t.id)}
                  className="inline-flex items-center gap-1 bg-primary hover:bg-primary-hover text-bg text-xs font-semibold px-3 py-1.5 rounded-lg transition"
                >
                  <Play size={12} fill="currentColor" />
                  Start
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Page Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-ink">Dashboard</h1>
          <p className="mt-1 text-sm text-muted max-w-prose">
            Your church at a glance — members, giving, and upcoming events.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => navigate('/members', { state: { openForCreate: true } })}
            aria-label="Add member"
            className="sm:hidden inline-flex items-center justify-center rounded-lg bg-primary p-2 text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
          >
            <Users size={16} strokeWidth={2} />
          </button>
          <button
            onClick={() => navigate('/members', { state: { openForCreate: true } })}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
          >
            <Users size={14} strokeWidth={2} />
            Add member
          </button>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <section aria-label="Key performance indicators">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div data-tour-id="kpi-members" className="contents">
            <KpiCard
              icon={<Users size={18} strokeWidth={1.5} />}
              label="Total members"
              value={totalMembers}
              sub={`${activeMembers} active · ${stats.by_status['visitor'] ?? 0} visitors`}
              color="primary"
            />
          </div>
          <KpiCard
            icon={<Group size={18} strokeWidth={1.5} />}
            label="Groups"
            value={stats.total_groups}
            sub={leaderReady > 0 ? `${leaderReady} leader-ready` : 'Manage cell groups'}
            color="green"
          />
          <KpiCard
            icon={<HandCoins size={18} strokeWidth={1.5} />}
            label="Total giving"
            value={financialMetrics ? format(financialMetrics.totalGiving) : '—'}
            sub={financialMetrics ? `${financialMetrics.uniqueGivers} unique givers` : 'No records yet'}
            color="teal"
          />
          <KpiCard
            icon={<CalendarDays size={18} strokeWidth={1.5} />}
            label="Events"
            value={events.length}
            sub={economicalMetrics ? `Avg ${economicalMetrics.avgAttendance} attendees` : 'No events yet'}
            color="amber"
          />
          <KpiCard
            icon={<Heart size={18} strokeWidth={1.5} />}
            label="Prayer Requests"
            value={stats.active_prayer_requests ?? 0}
            sub={[
              stats.answered_prayer_requests != null ? `${stats.answered_prayer_requests} answered` : null,
              stats.closed_prayer_requests != null    ? `${stats.closed_prayer_requests} closed`    : null,
            ].filter(Boolean).join(' · ') || 'Active requests'}
            color="primary"
          />
        </div>
      </section>

      {/* ── Technical ── */}
      <Disclosure
        title="Technical Analysis"
        icon={<Activity size={15} strokeWidth={2} />}
        badge={`${totalMembers} members`}
        defaultOpen
      >
        <div className="grid gap-4 lg:grid-cols-3">
          <ChartCard title="Member stage transitions over time" span2={false}>
            {Object.keys(stats.monthly_transitions).length > 0 ? (
              <MemberGrowthChart monthly={stats.monthly_transitions} />
            ) : (
              <div className="flex items-center justify-center h-48 text-xs text-muted">
                No transition data yet — stage changes will appear here.
              </div>
            )}
          </ChartCard>

          <div data-tour-id="chart-status">
            <ChartCard title="Member status breakdown">
              {totalMembers > 0 ? (
                <StatusDoughnutChart counts={stats.by_status} />
              ) : (
                <div className="flex items-center justify-center h-48 text-xs text-muted">
                  Add members to see status breakdown.
                </div>
              )}
            </ChartCard>
          </div>

          <ChartCard title="Growth stage pipeline">
            {totalMembers > 0 ? (
              <GrowthStageBarChart counts={stats.by_growth_stage} />
            ) : (
              <div className="flex items-center justify-center h-48 text-xs text-muted">
                Add members to see growth pipeline.
              </div>
            )}
          </ChartCard>
        </div>

        {/* Recent Members quick list */}
        {stats.recent_members.length > 0 && (
          <div className="mt-4 rounded-xl border border-surface-border bg-bg shadow-card">
            <div className="flex items-center justify-between px-5 py-3 border-b border-surface-divider">
              <p className="text-xs font-medium text-muted">Recent members</p>
              <button
                onClick={() => navigate('/members')}
                aria-label="View all members"
                className="inline-flex items-center gap-0.5 text-xs text-primary hover:text-primary-hover font-medium"
              >
                View all <ArrowUpRight size={12} strokeWidth={2} />
              </button>
            </div>
            <ul className="divide-y divide-surface-divider">
              {stats.recent_members.slice(0, 5).map(m => (
                <li key={m.id}>
                  <button
                    onClick={() => navigate('/members')}
                    aria-label={`View member ${m.name}`}
                    className="w-full flex items-center justify-between px-5 py-3 hover:bg-surface-hover text-left transition"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink">{m.name}</p>
                      <p className="text-xs text-muted">{m.phone}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUSES[m.status].bg} ${STATUSES[m.status].text}`}>
                        {STATUSES[m.status].label}
                      </span>
                      <ChevronRight size={14} strokeWidth={1.5} className="text-muted" />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Disclosure>

      {/* ── Financial ── */}
      <Disclosure
        title="Financial Analysis"
        icon={<HandCoins size={15} strokeWidth={2} />}
        badge={financialMetrics ? format(financialMetrics.totalGiving) : 'Coming soon'}
        defaultOpen={!!financialMetrics}
      >
        {financialMetrics ? (
          <>
            {/* Financial KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
              <div className="rounded-xl border border-surface-border bg-bg p-4 shadow-card">
                <p className="text-xs text-muted font-medium">Total giving</p>
                <p className="mt-1 text-xl font-bold text-ink">
                  {currencyBreakdown?.hasMultiple ? format(currencyBreakdown.grandTotal) : format(financialMetrics.totalGiving)}
                </p>
                <p className="text-xs text-muted mt-1">
                  {givingRecords.length} records{currencyBreakdown?.hasMultiple ? ' (all currencies converted)' : financialMetrics.hasForeign ? ' (default currency only)' : ''}
                </p>
              </div>
              <div className="rounded-xl border border-surface-border bg-bg p-4 shadow-card">
                <p className="text-xs text-muted font-medium">Avg per record</p>
                <p className="mt-1 text-xl font-bold text-ink">{format(financialMetrics.avgPerRecord)}</p>
                <p className="text-xs text-muted mt-1">across all types</p>
              </div>
              <div className="rounded-xl border border-surface-border bg-bg p-4 shadow-card">
                <p className="text-xs text-muted font-medium">Unique givers</p>
                <p className="mt-1 text-xl font-bold text-ink">{financialMetrics.uniqueGivers}</p>
                <p className="text-xs text-muted mt-1">
                  {totalMembers > 0
                    ? `${Math.round((financialMetrics.uniqueGivers / totalMembers) * 100)}% of members`
                    : 'of total members'}
                </p>
              </div>
            </div>

            {/* Currency Breakdown */}
            {currencyBreakdown && currencyBreakdown.hasMultiple && (
              <div className="mb-4 rounded-xl border border-surface-border bg-bg p-4 shadow-card">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-medium text-muted">Giving by currency</h4>
                  <p className="text-xs text-muted">Grand total: <span className="font-bold text-ink">{format(currencyBreakdown.grandTotal)}</span></p>
                </div>
                <div className="space-y-2">
                  {currencyBreakdown.rows.map(r => (
                    <div key={r.iso} className="flex items-center justify-between gap-x-2 gap-y-1 text-sm flex-wrap">
                      <span className="text-muted">{r.iso}</span>
                      <span className="font-medium text-ink">{formatCurrency(r.raw, r.iso)}</span>
                      <span className="text-muted" aria-hidden="true">→</span>
                      <span className="font-medium text-ink">{format(r.converted)}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted">Converted to {currency} using live rates. Individual records remain in their original currency.</p>
              </div>
            )}

            <div className="grid gap-4 lg:grid-cols-3">
              <ChartCard title="Giving by type (amount)">
                <GivingByTypeBarChart byType={financialMetrics.byType} formatAmount={format} />
              </ChartCard>
              <ChartCard title="Giving type distribution">
                <GivingTypeDoughnutChart byType={financialMetrics.byType} />
              </ChartCard>
              <ChartCard title="Giving trend over time">
                {financialMetrics.monthlyTrend.length > 1 ? (
                  <GivingTrendChart monthly={financialMetrics.monthlyTrend} />
                ) : (
                  <div className="flex items-center justify-center h-48 text-xs text-muted text-center px-4">
                    At least 2 months of data needed to show a trend.
                  </div>
                )}
              </ChartCard>
            </div>
          </>
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            <ComingSoonCard
              title="Giving trend"
              description="Record your first giving entry in the Giving section to start seeing financial charts."
              icon={<TrendingUp size={22} strokeWidth={1.5} />}
            />
            <ComingSoonCard
              title="Type breakdown"
              description="Tithe, offering, pledge and donation summaries will appear once records exist."
              icon={<HandCoins size={22} strokeWidth={1.5} />}
            />
            <ComingSoonCard
              title="Monthly giving trend"
              description="A month-by-month line chart showing financial growth over time."
              icon={<Activity size={22} strokeWidth={1.5} />}
            />
          </div>
        )}
      </Disclosure>

      {/* ── Economical ── */}
      <Disclosure
        title="Economical Analysis"
        icon={<TrendingUp size={15} strokeWidth={2} />}
        badge={economicalMetrics?.attendanceGivingData?.length ? `${economicalMetrics.avgAttendance} avg` : 'Coming soon'}
        defaultOpen={!!economicalMetrics?.attendanceGivingData?.length}
      >
        {economicalMetrics && economicalMetrics.attendanceGivingData.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard title="Attendance vs givers per event">
              <AttendanceGivingChart data={economicalMetrics.attendanceGivingData} />
            </ChartCard>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-surface-border bg-bg p-4 shadow-card">
                  <p className="text-xs text-muted font-medium">Avg attendance</p>
                  <p className="mt-1 text-xl font-bold text-ink">{economicalMetrics.avgAttendance}</p>
                  <p className="text-xs text-muted mt-1">per event</p>
                </div>
                <div className="rounded-xl border border-surface-border bg-bg p-4 shadow-card">
                  <p className="text-xs text-muted font-medium">Event giving total</p>
                  <p className="mt-1 text-xl font-bold text-ink">{format(economicalMetrics.totalGivingFromEvents)}</p>
                  <p className="text-xs text-muted mt-1">across {events.length} events</p>
                </div>
              </div>
              <ComingSoonCard
                title="Cost-per-head analysis"
                description="Track event costs to calculate cost efficiency and economic feasibility per attendee."
                icon={<TrendingUp size={22} strokeWidth={1.5} />}
              />
            </div>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            <ComingSoonCard
              title="Attendance vs giving correlation"
              description="Create events and record attendance to see how participation relates to giving."
              icon={<CalendarDays size={22} strokeWidth={1.5} />}
            />
            <ComingSoonCard
              title="Cost-per-head analysis"
              description="Track event costs to calculate cost efficiency and economic feasibility per attendee."
              icon={<TrendingUp size={22} strokeWidth={1.5} />}
            />
          </div>
        )}
      </Disclosure>

      {/* ── Environmental ── */}
      <Disclosure
        title="Environmental Analysis"
        icon={<Leaf size={15} strokeWidth={2} />}
        badge="Coming soon"
      >
        <div className="grid gap-4 lg:grid-cols-3">
          <ComingSoonCard
            title="Community impact map"
            description="Geographic distribution of members and outreach zones across your city."
            icon={<Leaf size={22} strokeWidth={1.5} />}
          />
          <ComingSoonCard
            title="Outreach activity tracker"
            description="Log community service events, volunteer hours, and social impact metrics."
            icon={<Activity size={22} strokeWidth={1.5} />}
          />
          <ComingSoonCard
            title="Environmental footprint"
            description="Track physical space usage, utility metrics, and sustainability initiatives."
            icon={<TrendingUp size={22} strokeWidth={1.5} />}
          />
        </div>
      </Disclosure>

      {/* ── Legal ── */}
      <Disclosure
        title="Legal & Compliance"
        icon={<Scale size={15} strokeWidth={2} />}
        badge="Coming soon"
      >
        <div className="grid gap-4 lg:grid-cols-3">
          <ComingSoonCard
            title="Registration status"
            description="Track church registration documents, renewal dates, and government compliance status."
            icon={<BadgeCheck size={22} strokeWidth={1.5} />}
          />
          <ComingSoonCard
            title="Financial compliance"
            description="Audit logs, giving receipts, and tax-exemption documentation for legal filings."
            icon={<Scale size={22} strokeWidth={1.5} />}
          />
          <ComingSoonCard
            title="Governance records"
            description="Board resolutions, leadership accountability records, and organizational bylaws."
            icon={<Users size={22} strokeWidth={1.5} />}
          />
        </div>
      </Disclosure>
    </div>
  )
}
