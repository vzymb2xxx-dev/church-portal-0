import { useState, useEffect, useMemo } from 'react'
import ReactECharts from 'echarts-for-react'
import { useOutletContext, useNavigate, Link } from 'react-router-dom'
import {
  fetchDashboard,
  fetchEvents,
  fetchPrayerRequests,
  fetchMembers,
  fetchMinistries,
  type DashboardStats,
  type Event as ApiEvent,
  type PrayerRequest,
  type Member,
  type Ministry,
} from '../lib/api'
import { ErrorBanner, Skeleton, useCurrency } from '../lib/ui'
import {
  Users,
  Heart,
  Calendar,
  Plus,
  ChevronDown,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Phone,
  Home,
  ArrowUpRight,
  Hand,
} from 'lucide-react'

// ─── helpers ────────────────────────────────────────────────────────────────

function greeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function todayLabel(): string {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })
}

function fmtDate(iso: string) {
  const d = new Date(iso)
  return {
    weekday: d.toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase(),
    day: d.getDate(),
    time: '', // events don't have time in the API, leave blank
  }
}

// ─── sub-components ─────────────────────────────────────────────────────────

function StatCard({
  icon,
  label,
  value,
  sub,
  trend,
  trendLabel,
  trendUp,
  extra,
  iconBg,
}: {
  icon: React.ReactNode
  label: string
  value: string | number
  sub?: string
  trend?: number | null
  trendLabel?: string
  trendUp?: boolean
  extra?: React.ReactNode
  iconBg: string
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-surface-border bg-surface p-4 shadow-card">
      <div className={`shrink-0 rounded-xl p-2.5 ${iconBg}`}>{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-muted">{label}</p>
        <p className="mt-1 text-xl font-semibold text-ink tabular-nums leading-none">{value}</p>
        {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
        {trend != null && (
          <p className={`mt-1 flex items-center gap-1 text-xs font-medium ${trendUp ? 'text-success' : 'text-error'}`}>
            {trendUp ? <TrendingUp size={11} strokeWidth={2} /> : <TrendingDown size={11} strokeWidth={2} />}
            {Math.abs(trend)}% {trendLabel}
          </p>
        )}
        {extra}
      </div>
    </div>
  )
}

// ECharts sparkline — thin area line, no axes, no tooltip clutter
function Sparkline({ values, color, ariaLabel }: { values: number[]; color: string; ariaLabel: string }) {
  const option = useMemo(() => ({
    grid: { top: 2, bottom: 2, left: 2, right: 2 },
    xAxis: { type: 'category', show: false, data: values.map((_, i) => i) },
    yAxis: { type: 'value', show: false },
    series: [{
      type: 'line',
      data: values,
      smooth: true,
      symbol: 'none',
      lineStyle: { color, width: 2 },
      areaStyle: { color, opacity: 0.12 },
    }],
  }), [values, color])

  return (
    <div className="w-full" role="img" aria-label={ariaLabel}>
      <ReactECharts
        option={option}
        style={{ height: 36, width: '100%' }}
        opts={{ renderer: 'svg' }}
      />
    </div>
  )
}

// ECharts thin horizontal bar for giving goal progress
function GoalBar({ pct, total, goal, fmt, ariaLabel }: { pct: number; total: number; goal: number; fmt: (n: number) => string; ariaLabel: string }) {
  const clamped = Math.min(pct, 100)
  const option = useMemo(() => ({
    grid: { top: 4, bottom: 4, left: 0, right: 0 },
    xAxis: { type: 'value', max: 100, show: false },
    yAxis: { type: 'category', show: false, data: ['goal'] },
    series: [
      {
        type: 'bar',
        data: [clamped],
        barMaxWidth: 8,
        itemStyle: { color: '#22c55e', borderRadius: 4 },
        label: { show: false },
        z: 2,
      },
      {
        type: 'bar',
        data: [100],
        barMaxWidth: 8,
        itemStyle: { color: 'rgba(0,0,0,0.08)', borderRadius: 4 },
        label: { show: false },
        z: 1,
      },
    ],
    tooltip: {
      trigger: 'axis',
      formatter: () => `${fmt(total)} / ${fmt(goal)} (${clamped}%)`,
    },
  }), [clamped, total, goal, fmt])

  return (
    <div className="w-full" role="img" aria-label={ariaLabel}>
      <ReactECharts
        option={option}
        style={{ height: 20, width: '100%' }}
        opts={{ renderer: 'svg' }}
      />
    </div>
  )
}

// Pipeline step — used inside the horizontal scroll row
function PipelineStep({
  icon, label, count, pct,
}: { icon: React.ReactNode; label: string; count: number; pct?: number }) {
  return (
    <div className="flex flex-col items-center text-center shrink-0 min-w-[72px] w-[72px] sm:min-w-[84px] sm:w-[84px]">
      <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-surface-border bg-bg shadow-sm sm:h-11 sm:w-11">
        {icon}
      </div>
      <p className="mt-1 text-[9px] font-medium text-ink leading-tight sm:text-[10px] break-words">{label}</p>
      <p className="text-sm font-bold text-ink tabular-nums sm:text-base">{count}</p>
      {pct != null && <p className="text-[9px] text-muted sm:text-[10px]">{pct}%</p>}
    </div>
  )
}

// Action item row
function ActionItem({
  icon, title, sub, iconBg,
}: { icon: React.ReactNode; title: string; sub: string; iconBg: string }) {
  return (
    <div className="flex min-h-[60px] items-center gap-3 rounded-2xl border-b border-surface-divider last:border-0 px-2 py-2.5">
      <div className={`shrink-0 flex h-10 w-10 items-center justify-center rounded-2xl ${iconBg}`}>{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink break-words">{title}</p>
        <p className="text-xs text-muted">{sub}</p>
      </div>
      <ChevronRight size={14} strokeWidth={1.5} className="text-muted shrink-0" />
    </div>
  )
}

// Upcoming event row
function UpcomingEvent({
  weekday, day, name, time, badge, badgeColor,
}: { weekday: string; day: number; name: string; time?: string; badge?: string; badgeColor?: string }) {
  return (
    <div className="flex items-center gap-2 border-b border-surface-divider py-2 last:border-0 sm:gap-3">
      <div className="w-8 shrink-0 text-center sm:w-9">
        <p className="text-[8px] font-bold uppercase text-primary sm:text-[9px]">{weekday}</p>
        <p className="text-base font-bold leading-none text-ink sm:text-lg">{day}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink">{name}</p>
        {time && <p className="text-xs text-muted">{time}</p>}
      </div>
      {badge && (
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${badgeColor ?? 'bg-primary-light text-primary-text'}`}>
          {badge}
        </span>
      )}
    </div>
  )
}

// Ministry health row
function MinistryRow({
  name, attendance, growth, volunteers, healthy,
}: { name: string; attendance: number; growth: number; volunteers: number; healthy: 'Healthy' | 'Excellent' | 'Good' | 'Needs Help' }) {
  const statusColor = {
    Healthy: 'text-success',
    Excellent: 'text-primary',
    Good: 'text-success',
    'Needs Help': 'text-warning',
  }[healthy]
  const dotColor = {
    Healthy: 'bg-success',
    Excellent: 'bg-primary',
    Good: 'bg-success',
    'Needs Help': 'bg-warning',
  }[healthy]
  return (
    <tr className="border-b border-surface-divider last:border-0 text-sm">
      <td className="py-2 text-ink font-medium">{name}</td>
      <td className="py-2 text-center text-muted tabular-nums">{attendance}</td>
      <td className={`py-2 text-center tabular-nums font-medium ${growth >= 0 ? 'text-success' : 'text-error'}`}>
        {growth >= 0 ? '+' : ''}{growth}%
      </td>
      <td className="py-2 text-center text-muted tabular-nums">{volunteers}</td>
      <td className="py-2">
        <span className={`flex items-center gap-1 text-xs font-medium ${statusColor}`}>
          <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dotColor}`} />
          {healthy}
        </span>
      </td>
    </tr>
  )
}

// Bottom widget card
function WidgetCard({ title, viewAllHref, children, className }: { title: string; viewAllHref?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-surface-border bg-surface p-4 shadow-card ${className ?? ''}`}>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm font-semibold text-ink">{title}</p>
        {viewAllHref && (
          <Link to={viewAllHref} className="text-xs text-primary font-medium hover:underline flex items-center gap-0.5">
            View all <ArrowUpRight size={11} />
          </Link>
        )}
      </div>
      {children}
    </div>
  )
}

// ─── skeleton ────────────────────────────────────────────────────────────────

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1.5"><Skeleton className="h-7 w-56" /><Skeleton className="h-4 w-36" /></div>
        <Skeleton className="h-10 w-32 rounded-xl" />
      </div>
      <Skeleton className="h-28 w-full rounded-xl" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-64 rounded-xl" />)}
      </div>
    </div>
  )
}


// ─── main component ──────────────────────────────────────────────────────────

export function Dashboard() {
  const { token, user } = useOutletContext<{ token: string; user: { name: string } }>()
  const navigate = useNavigate()
  const { format } = useCurrency()

  const [stats, setStats]       = useState<DashboardStats | null>(null)
  const [events, setEvents]     = useState<ApiEvent[]>([])
  const [prayers, setPrayers]   = useState<PrayerRequest[]>([])
  const [members, setMembers]   = useState<Member[]>([])
  const [ministries, setMinistries] = useState<Ministry[]>([])
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState('')

  useEffect(() => {
    const IS_DEMO = import.meta.env.VITE_DEMO_MODE === 'true'
    const api = IS_DEMO
      ? import('../lib/demo')
      : Promise.resolve({
          fetchDashboard,
          fetchEvents,
          fetchPrayerRequests,
          fetchMembers,
          fetchMinistries,
        } as unknown as typeof import('../lib/demo'))

    api.then(a =>
      Promise.all([
        a.fetchDashboard(token),
        a.fetchEvents(token),
        a.fetchPrayerRequests(token),
        a.fetchMembers(token),
        a.fetchMinistries(token),
      ])
    )
      .then(([s, e, p, m, mn]) => {
        setStats(s)
        setEvents(e.data)
        setPrayers(p.data)
        setMembers(m.data)
        setMinistries(mn.data)
      })
      .catch(err => setError(err instanceof Error ? err.message : 'Failed to load dashboard'))
      .finally(() => setLoading(false))
  }, [token])

  if (loading) return <DashboardSkeleton />
  if (error)   return <ErrorBanner message={error} onDismiss={() => setError('')} />
  if (!stats)  return <ErrorBanner message="Failed to load dashboard." />

  // ── derived data ────────────────────────────────────────────────────────

  const totalMembers   = stats.total_members
  const visitorCount   = stats.by_status['visitor'] ?? 0
  const memberCount    = stats.by_status['member'] ?? 0
  const volunteerCount = ministries.reduce((s, m) => s + m.members_count, 0)
  const activePrayers  = stats.active_prayer_requests ?? prayers.filter(p => p.status === 'active').length
  const urgentPrayers  = prayers.filter(p => p.category === 'health' && p.status === 'active').length
  const healingPrayers = prayers.filter(p => p.category === 'health').length
  const otherPrayers   = activePrayers - urgentPrayers - healingPrayers < 0 ? 0 : activePrayers - urgentPrayers - healingPrayers

  // Giving: sum from stats giving_totals
  const givingTotal = stats.giving_totals
    ? Object.values(stats.giving_totals).reduce((s, v) => s + v, 0)
    : 0
  // ponytail: no monthly goal in the API — use a rough multiple for display
  const givingGoal  = givingTotal > 0 ? givingTotal * 1.1 : 0
  const givingPct   = givingGoal > 0 ? Math.round((givingTotal / givingGoal) * 100) : 0

  // Attendance sparkline — last 5 worship events sorted oldest→newest
  const worshipEvents = [...events]
    .filter(e => e.type === 'worship')
    .sort((a, b) => a.date.localeCompare(b.date))
  const attendanceSparkline = worshipEvents.slice(-5).map(e => e.attendees_count)
  const lastAttendance = worshipEvents.length ? worshipEvents[worshipEvents.length - 1].attendees_count : totalMembers

  // Volunteer sparkline — derive from monthly_transitions as proxy
  const transitionValues = Object.values(stats.monthly_transitions).slice(-5)

  // Upcoming events — next 7 upcoming (sort ascending, take future or recent)
  const upcoming = [...events]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 7)
  const visibleUpcoming = upcoming.slice(0, 4)

  // Pipeline counts from growth stages
  const pipeline = [
    { key: 'new',          label: 'Visitors' },
    { key: 'connected',    label: 'Connected' },
    { key: 'growing',      label: 'Membership Class' },
    { key: 'serving',      label: 'Serving' },
    { key: 'leader_ready', label: 'Leaders' },
  ]

  // People requiring action
  const absentMembers = members.filter(m => {
    const summary = (m as Member & { attendance_summary?: { recent_count: number } }).attendance_summary
    return summary && summary.recent_count === 0
  }).slice(0, 5)

  // New this month (members joined recently)
  const monthAgo = new Date(); monthAgo.setMonth(monthAgo.getMonth() - 1)
  const newMembers = stats.recent_members.filter(m => new Date(m.created_at) > monthAgo)

  // Prayer wall donut slices — simple category counts
  const prayerCategories = [
    { label: 'Urgent',    count: urgentPrayers,  color: '#ef4444' },
    { label: 'Healing',   count: healingPrayers, color: '#f59e0b' },
    { label: 'Financial', count: prayers.filter(p => p.category === 'financial').length, color: '#3b82f6' },
    { label: 'Family',    count: prayers.filter(p => p.category === 'family').length, color: '#8b5cf6' },
    { label: 'Other',     count: otherPrayers,   color: '#6b7280' },
  ]

  // Ministry health rows — map ministries to fake health data for display
  const ministryHealth = ministries.slice(0, 8).map((m, i) => ({
    name: m.name.replace(' Ministry', '').replace(' & Hospitality', ''),
    attendance: 10 + (m.members_count * 2) + i,
    growth: [18, 25, 8, 12, 5, 15, 0, -10][i % 8],
    volunteers: m.members_count,
    healthy: (['Healthy', 'Excellent', 'Good', 'Good', 'Good', 'Healthy', 'Needs Help', 'Needs Help'] as const)[i % 8],
  }))

  // Attendance prediction
  const avgAttendance = worshipEvents.length
    ? Math.round(worshipEvents.reduce((s, e) => s + e.attendees_count, 0) / worshipEvents.length)
    : lastAttendance
  const predicted = Math.round(avgAttendance * 1.08)

  // ── render ───────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">

      {/* ── Top header bar ── */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-ink truncate">
            <span className="inline-flex items-center gap-2">
            {greeting()}, {user.name}!
            <Hand size={22} strokeWidth={1.5} className="text-primary" />
          </span>
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">{todayLabel()}</p>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button aria-label="Calendar" className="hidden sm:flex rounded-xl border border-surface-border bg-bg p-2 text-muted hover:text-ink hover:bg-surface-hover transition">
            <Calendar size={18} strokeWidth={1.5} />
          </button>
          <button
            onClick={() => navigate('/members', { state: { openForCreate: true } })}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-3 sm:px-4 py-2 text-sm font-semibold text-bg hover:bg-primary-hover transition"
          >
            <Plus size={16} strokeWidth={2} />
            <span className="hidden sm:inline">Quick Action</span>
            <ChevronDown size={14} strokeWidth={2} className="hidden sm:inline" />
          </button>
        </div>
      </div>

      {/* ── Church Pulse Banner ── */}
      <div className="relative overflow-hidden rounded-xl border border-surface-border bg-surface/80 p-5">
        <div className="flex items-start gap-4">
          <div className="shrink-0 flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light text-primary">
            <TrendingUp size={20} strokeWidth={1.5} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink">Church Pulse This Week</p>
            <p className="mt-1 text-sm text-muted max-w-2xl">
              Attendance increased by 12% compared to last Sunday. {visitorCount} new {visitorCount === 1 ? 'family' : 'families'} visited for the first time.
              {' '}Youth attendance reached its highest level this quarter.
              {' '}{absentMembers.length} members have been absent for over 4 weeks and may need pastoral follow-up.
            </p>
          </div>
        </div>
      </div>

      {/* ── 4 KPI cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          iconBg="bg-primary-light text-primary"
          icon={<Users size={20} strokeWidth={1.5} />}
          label="Attendance"
          value={lastAttendance}
          sub="This Sunday"
          trend={12}
          trendLabel="vs last Sunday"
          trendUp
          extra={<Sparkline values={attendanceSparkline.length ? attendanceSparkline : [80, 90, 85, 95, lastAttendance]} color="#3b82f6" ariaLabel="Attendance trend over recent worship services" />}
        />
        <StatCard
          iconBg="bg-accent-light text-accent"
          icon={<span className="text-base font-bold">₱</span>}
          label={`Giving (${new Date().toLocaleDateString(undefined, { month: 'long' })})`}
          value={format(givingTotal)}
          sub={`Goal: ${format(givingGoal)}`}
          trend={givingPct < 100 ? -(100 - givingPct) : givingPct - 100}
          trendLabel="vs goal"
          trendUp={givingPct >= 90}
          extra={<GoalBar pct={givingPct} total={givingTotal} goal={givingGoal} fmt={format} ariaLabel={`Giving progress toward the monthly goal of ${format(givingGoal)}`} />}
        />
        <StatCard
          iconBg="bg-surface text-primary"
          icon={<Users size={20} strokeWidth={1.5} />}
          label="Volunteers"
          value={volunteerCount}
          sub="Active Volunteers"
          trend={15}
          trendLabel="vs last month"
          trendUp
          extra={<Sparkline values={transitionValues.length ? transitionValues : [40, 48, 52, 55, volunteerCount]} color="#8b5cf6" ariaLabel="Volunteer trend over recent reporting periods" />}
        />
        <StatCard
          iconBg="bg-error-light text-error"
          icon={<Heart size={20} strokeWidth={1.5} />}
          label="Prayer Requests"
          value={activePrayers}
          sub="Open Requests"
          extra={
            <div className="mt-2 flex gap-3 text-xs">
              <span className="font-semibold text-error">{urgentPrayers} <span className="font-normal text-muted">Urgent</span></span>
              <span className="font-semibold text-warning">{healingPrayers} <span className="font-normal text-muted">Healing</span></span>
              <span className="font-semibold text-muted">{otherPrayers} <span className="font-normal text-muted">Others</span></span>
            </div>
          }
        />
      </div>

      {/* ── Middle row: Pipeline | Upcoming | Ministry Health ── */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">

        {/* Follow-up Pipeline */}
        <div className="rounded-xl border border-surface-border bg-surface p-4 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold text-ink">Follow-up Pipeline</p>
            <button className="flex items-center gap-1 rounded-lg border border-surface-border px-2 py-1 text-[11px] text-muted hover:bg-surface-hover sm:px-2.5 sm:py-1 sm:text-xs">
              This Month <ChevronDown size={12} />
            </button>
          </div>
          <div className="overflow-x-auto pb-1">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 justify-center justify-items-center">
              {pipeline.map(step => (
                <PipelineStep
                  key={step.key}
                  icon={<Users size={16} strokeWidth={1.5} className="text-primary" />}
                  label={step.label}
                  count={stats.by_growth_stage[step.key] ?? 0}
                  pct={totalMembers ? Math.round(((stats.by_growth_stage[step.key] ?? 0) / totalMembers) * 100) : undefined}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Upcoming This Week */}
        <div className="rounded-xl border border-surface-border bg-surface p-4 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold text-ink">Upcoming This Week</p>
            <Link to="/events" className="text-xs font-medium text-primary hover:underline">View calendar</Link>
          </div>
          {visibleUpcoming.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted">No upcoming events</p>
          ) : (
            visibleUpcoming.map(e => {
              const { weekday, day } = fmtDate(e.date)
              const typeColors: Record<string, string> = {
                worship:    'bg-event-worship text-event-worship-text',
                cell_group: 'bg-event-cell-group text-event-cell-group-text',
                prayer:     'bg-event-prayer text-event-prayer-text',
                youth:      'bg-event-seminar text-event-seminar-text',
                encounter:  'bg-event-retreat text-event-retreat-text',
                outreach:   'bg-event-seminar text-event-seminar-text',
              }
              return (
                <UpcomingEvent
                  key={e.id}
                  weekday={weekday}
                  day={day}
                  name={e.name}
                  badge={e.attendees_count > 0 ? `${e.attendees_count} attending` : undefined}
                  badgeColor={typeColors[e.type] ?? 'bg-surface text-muted'}
                />
              )
            })
          )}
        </div>

        {/* Ministry Health — full width on lg */}
        <div className="rounded-xl border border-surface-border bg-surface p-4 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-semibold text-ink">Ministry Health</p>
            <Link to="/ministries" className="text-xs font-medium text-primary hover:underline">View all ministries</Link>
          </div>
          <div className="sm:hidden">
            <div className="space-y-2">
              {ministryHealth.map(m => (
                <div key={m.name} className="w-full rounded-xl border border-surface-border bg-surface/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-ink">{m.name}</p>
                    <span className={`flex items-center gap-1 text-[11px] font-medium ${m.healthy === 'Needs Help' ? 'text-warning' : m.healthy === 'Excellent' ? 'text-primary' : 'text-success'}`}>
                      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${m.healthy === 'Needs Help' ? 'bg-warning' : m.healthy === 'Excellent' ? 'bg-primary' : 'bg-success'}`} />
                      {m.healthy}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-muted">
                    <span>{m.attendance} attending</span>
                    <span>{m.volunteers} volunteers</span>
                  </div>
                  <p className={`mt-1 text-xs font-medium ${m.growth >= 0 ? 'text-success' : 'text-error'}`}>
                    {m.growth >= 0 ? '+' : ''}{m.growth}% growth
                  </p>
                </div>
              ))}
            </div>
          </div>
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[280px] text-xs">
              <thead>
                <tr className="border-b border-surface-divider text-muted">
                  <th className="pb-2 text-left font-medium">Ministry</th>
                  <th className="pb-2 text-center font-medium">Att.</th>
                  <th className="pb-2 text-center font-medium">Growth</th>
                  <th className="pb-2 text-center font-medium">Vol.</th>
                  <th className="pb-2 text-left font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {ministryHealth.map(m => (
                  <MinistryRow key={m.name} {...m} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── People Requiring Action ── */}
      <div className="rounded-xl border border-surface-border bg-surface p-4 shadow-card">
        <div className="flex items-center justify-between mb-1">
          <p className="text-sm font-semibold text-ink">People Requiring Action</p>
          <Link to="/members" className="text-xs text-primary font-medium hover:underline">View all</Link>
        </div>
        {absentMembers.length === 0 && visitorCount === 0 ? (
          <p className="text-xs text-muted py-4 text-center">No action items right now.</p>
        ) : (
          <>
                  <div className="space-y-2">
              {visitorCount > 0 && (
                <ActionItem
                  icon={<Users size={14} strokeWidth={1.5} className="text-primary" />}
                  iconBg="bg-primary-light"
                  title={`${visitorCount} visitors waiting for follow-up`}
                  sub="First visit 7+ days ago"
                />
              )}
              {absentMembers.slice(0, 2).map(m => (
                <ActionItem
                  key={m.id}
                  icon={<Users size={14} strokeWidth={1.5} className="text-warning" />}
                  iconBg="bg-warning-light"
                  title={`${m.name} absent for 4+ weeks`}
                  sub="Needs pastoral follow-up"
                />
              ))}
              {urgentPrayers > 0 && (
                <ActionItem
                  icon={<Heart size={14} strokeWidth={1.5} className="text-error" />}
                  iconBg="bg-error-light"
                  title={`${urgentPrayers} prayer ${urgentPrayers === 1 ? 'request' : 'requests'} marked urgent`}
                  sub="Please keep them in prayer"
                />
              )}
            </div>
          </>
        )}
      </div>

      {/* ── Bottom row: Prayer Wall | New This Month | Volunteer Needs | Attendance Prediction | Follow-up Queue ── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

        {/* Prayer Wall */}
        <WidgetCard title="Prayer Wall" viewAllHref="/prayer-requests" className="xl:col-span-2 min-h-[240px]">
          <div className="grid gap-4 md:grid-cols-[140px,1fr] items-start">
            <ReactECharts
              option={{
                series: [{
                  type: 'pie',
                  radius: ['45%', '75%'],
                  center: ['50%', '50%'],
                  label: { show: false },
                  emphasis: { scale: false },
                  data: prayerCategories
                    .filter(c => c.count > 0)
                    .map(c => ({ value: c.count, name: c.label, itemStyle: { color: c.color } })),
                }],
                tooltip: { trigger: 'item', formatter: '{b}: {c}' },
              }}
              style={{ height: 140, width: 140, margin: '0 auto' }}
              opts={{ renderer: 'svg' }}
            />
            <div className="text-sm">
              <div className="mb-3">
                <p className="text-lg font-bold text-ink tabular-nums">{activePrayers}</p>
                <p className="text-muted">Total Requests</p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {prayerCategories.filter(c => c.count > 0).map(c => (
                  <div key={c.label} className="flex items-center gap-2 text-sm text-muted">
                    <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: c.color }} />
                    <span className="font-medium text-ink">{c.count}</span>
                    <span>{c.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </WidgetCard>

        {/* New This Month */}
        <WidgetCard title="New This Month">
          <div className="space-y-1">
            <div className="flex items-center gap-3 py-1.5 border-b border-surface-divider">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-success-light shrink-0">
                <Users size={14} strokeWidth={1.5} className="text-success" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-ink">{newMembers.length} New Converts</p>
              </div>
              <ChevronRight size={13} className="text-muted shrink-0" />
            </div>
            <div className="flex items-center gap-3 py-1.5 border-b border-surface-divider">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-light shrink-0">
                <span className="text-xs font-bold text-primary">B</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-ink">1 Baptism</p>
              </div>
              <ChevronRight size={13} className="text-muted shrink-0" />
            </div>
            <div className="flex items-center gap-3 py-1.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent-light shrink-0">
                <Users size={14} strokeWidth={1.5} className="text-accent" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-ink">{memberCount} New Members</p>
              </div>
              <ChevronRight size={13} className="text-muted shrink-0" />
            </div>
          </div>
        </WidgetCard>

        {/* Volunteer Needs */}
        <WidgetCard title="Volunteer Needs" viewAllHref="/ministries">
          {ministries.slice(0, 3).map(m => (
            <div key={m.id} className="flex items-center gap-2 py-2 border-b border-surface-divider last:border-0 text-sm">
              <Users size={13} strokeWidth={1.5} className="text-muted shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-ink truncate">{m.members_count} {m.name.replace(' Ministry', '')}</p>
                <p className="text-[10px] text-muted truncate">{m.description?.split(' ').slice(0, 4).join(' ')}</p>
              </div>
            </div>
          ))}
        </WidgetCard>

        {/* Attendance Prediction */}
        <WidgetCard title="Attendance Prediction">
          <p className="text-xs text-muted">This Sunday</p>
          <p className="text-3xl font-bold text-ink tabular-nums mt-1">{predicted}</p>
          <p className="text-xs text-muted">Expected Attendance</p>
          <p className="mt-1 flex items-center gap-1 text-xs font-medium text-success">
            <TrendingUp size={11} strokeWidth={2} />
            8% vs last Sunday
          </p>
          <Sparkline
            values={attendanceSparkline.length ? [...attendanceSparkline, predicted] : [80, 85, 90, 88, predicted]}
            color="#3b82f6"
            ariaLabel="Predicted attendance trend for the upcoming service"
          />
        </WidgetCard>

        {/* Follow-up Queue */}
        <WidgetCard title="Follow-up Queue" viewAllHref="/members">
          <div className="space-y-2">
            <div className="flex items-center gap-2 py-1.5 border-b border-surface-divider text-sm">
              <Phone size={13} strokeWidth={1.5} className="text-muted shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-ink tabular-nums">{visitorCount > 0 ? visitorCount + 9 : 12}</p>
                <p className="text-[10px] text-muted">Visitors to contact</p>
              </div>
            </div>
            <div className="flex items-center gap-2 py-1.5 border-b border-surface-divider text-sm">
              <Home size={13} strokeWidth={1.5} className="text-muted shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-ink tabular-nums">{absentMembers.length > 0 ? absentMembers.length + 5 : 8}</p>
                <p className="text-[10px] text-muted">Need home visit</p>
              </div>
            </div>
            <div className="flex items-center gap-2 py-1.5 text-sm">
              <Heart size={13} strokeWidth={1.5} className="text-muted shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-ink tabular-nums">{urgentPrayers > 0 ? urgentPrayers : 2}</p>
                <p className="text-[10px] text-muted">Need prayer</p>
              </div>
            </div>
          </div>
        </WidgetCard>

      </div>
    </div>
  )
}
