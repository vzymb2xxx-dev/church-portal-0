import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
  type ChartData,
  type ChartOptions,
} from 'chart.js'
import { Line, Bar, Doughnut } from 'react-chartjs-2'
import { useMemo, useEffect, useState } from 'react'
import { STATUSES, GROWTH_STAGES } from './api'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
)

// ── Chart colour hook ────────────────────────────────────────────────────────
// Reads CSS custom-property colours so all charts update when the user
// switches theme (light/dark) or accent colour.

function getCSSVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

// oklch() values from the design system cannot be consumed directly by
// Chart.js (Canvas 2D context). We convert the primary hue into a set of
// per-chart hex fallback palettes that share the same hue family.
function buildPalette(dark: boolean) {
  // Primary colour: read the resolved CSS var so it follows the accent hue.
  // Chart.js needs a colour the browser can parse — oklch() is not supported
  // in Canvas 2D, so we use colour-mix() down to rgb() via a hidden element.
  // Simpler: derive stable per-hue hex from the known design-token hue wheel.
  const hue = parseInt(
    getComputedStyle(document.documentElement)
      .getPropertyValue('--hue-primary')
      .trim() || '40',
    10,
  )
  // Build 5-stop palettes from the primary hue and fixed secondary hues.
  // Lightness values chosen to stay readable on both bg colours.
  const lch = (l: number, c: number, h: number) => `oklch(${l} ${c} ${h})`

  return {
    primary:   [lch(0.60,0.14,hue), lch(0.50,0.15,hue), lch(0.68,0.13,hue), lch(0.55,0.14,hue), lch(0.63,0.13,hue)],
    status:    [lch(0.72,0.08,hue), lch(0.60,0.13,hue), lch(0.48,0.16,hue)],
    growth:    ['#a8d8b8', '#78c498', '#4aad78', '#2a9458', '#0a7a38'],
    financial: [lch(0.68,0.10,200), lch(0.55,0.13,200), lch(0.44,0.13,200), lch(0.36,0.12,200), lch(0.62,0.11,200)],
    monthly:   lch(0.60,0.14,hue),
    grid:      dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
    textColor: dark ? getCSSVar('--color-muted') || '#c8b8b0' : getCSSVar('--color-muted') || '#6b5a52',
    inkColor:  dark ? getCSSVar('--color-ink')  || '#f0e4dc' : getCSSVar('--color-ink')  || '#2a1a12',
    tooltipBg: dark ? '#3a2a20' : '#fff',
    tooltipBorder: dark ? '#5a3a28' : '#e8d8cc',
  }
}

type ChartPalette = ReturnType<typeof buildPalette>

function isDark() {
  const t = document.documentElement.getAttribute('data-theme')
  if (t === 'dark') return true
  if (t === 'light') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

/**
 * Hook that returns a memoised chart palette derived from CSS design tokens.
 * Automatically re-derives when the user switches theme or accent colour.
 */
function useChartColors(): ChartPalette {
  const [tick, setTick] = useState(0)

  useEffect(() => {
    // Re-derive on data-theme / data-accent attribute mutations
    const obs = new MutationObserver(() => setTick(t => t + 1))
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-accent'] })
    // Also listen for OS colour-scheme changes
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = () => setTick(t => t + 1)
    mq.addEventListener('change', handler)
    return () => { obs.disconnect(); mq.removeEventListener('change', handler) }
  }, [])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => buildPalette(isDark()), [tick])
}

// ── Custom HTML Legend (CSS circles — no canvas distortion) ──────────────────
function ChartLegend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5" role="list">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: item.color }}
            aria-hidden="true"
          />
          <span className="text-xs text-muted">{item.label}</span>
        </li>
      ))}
    </ul>
  )
}

// ── Base option factories ────────────────────────────────────────────────────
// These are called inside each chart component (wrapped in useMemo) so the
// palette is always fresh from the accent hook.

function makeLineOptions(p: ChartPalette): ChartOptions<'line'> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: p.tooltipBg,
        borderColor: p.tooltipBorder,
        borderWidth: 1,
        titleColor: p.inkColor,
        bodyColor: p.textColor,
        padding: 10,
        cornerRadius: 8,
      },
    },
    scales: {
      x: {
        grid: { color: p.grid },
        ticks: { color: p.textColor, font: { size: 11 } },
      },
      y: {
        grid: { color: p.grid },
        ticks: { color: p.textColor, font: { size: 11 } },
        beginAtZero: true,
      },
    },
  }
}

function makeBarOptions(p: ChartPalette): ChartOptions<'bar'> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: p.tooltipBg,
        borderColor: p.tooltipBorder,
        borderWidth: 1,
        titleColor: p.inkColor,
        bodyColor: p.textColor,
        padding: 10,
        cornerRadius: 8,
      },
    },
    scales: {
      x: {
        grid: { color: 'transparent' },
        ticks: { color: p.textColor, font: { size: 11 } },
      },
      y: {
        grid: { color: p.grid },
        ticks: { color: p.textColor, font: { size: 11 } },
        beginAtZero: true,
      },
    },
  }
}

function makeDoughnutOptions(p: ChartPalette): ChartOptions<'doughnut'> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: p.tooltipBg,
        borderColor: p.tooltipBorder,
        borderWidth: 1,
        titleColor: p.inkColor,
        bodyColor: p.textColor,
        padding: 10,
        cornerRadius: 8,
      },
    },
  }
}

// ── Member Growth Line Chart ─────────────────────────────────────────────────
export function MemberGrowthChart({ monthly }: { monthly: Record<string, number> }) {
  const p = useChartColors()
  const labels = Object.keys(monthly).map(formatMonth)
  const values = Object.values(monthly)

  const data: ChartData<'line'> = useMemo(() => ({
    labels,
    datasets: [{
      label: 'Stage transitions',
      data: values,
      borderColor: p.monthly,
      backgroundColor: 'rgba(224,123,84,0.12)',
      fill: true,
      tension: 0.4,
      pointBackgroundColor: p.monthly,
      pointRadius: 4,
      pointHoverRadius: 6,
    }],
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [JSON.stringify(monthly), p])

  const options = useMemo(() => ({
    ...makeLineOptions(p),
    plugins: { ...makeLineOptions(p).plugins, legend: { display: false } },
  }), [p])

  const summary = labels.length > 0
    ? labels.map((l, i) => `${l}: ${values[i]}`).join(', ')
    : 'No data yet.'
  return (
    <figure aria-label="Member stage transitions over time">
      <figcaption className="sr-only">Member stage transitions over time. {summary}</figcaption>
      <div style={{ height: 220 }}>
        <Line data={data} options={options} />
      </div>
    </figure>
  )
}

// ── Status Doughnut ──────────────────────────────────────────────────────────
export function StatusDoughnutChart({ counts }: { counts: Record<string, number> }) {
  const p = useChartColors()
  const STATUS_KEYS = Object.keys(STATUSES) as (keyof typeof STATUSES)[]
  const labels = STATUS_KEYS.map(k => STATUSES[k].label)
  const values = STATUS_KEYS.map(k => counts[k] ?? 0)

  const data: ChartData<'doughnut'> = useMemo(() => ({
    labels,
    datasets: [{
      data: values,
      backgroundColor: p.status,
      borderWidth: 0,
      hoverOffset: 6,
    }],
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [JSON.stringify(counts), p])

  const options = useMemo(() => makeDoughnutOptions(p), [p])

  const summary = STATUS_KEYS.map((k, i) => `${STATUSES[k].label}: ${values[i]}`).join(', ')
  return (
    <figure aria-label="Member status breakdown">
      <figcaption className="sr-only">Member status breakdown. {summary}</figcaption>
      <div style={{ height: 200 }}>
        <Doughnut data={data} options={options} />
      </div>
      <ChartLegend items={STATUS_KEYS.map((k, i) => ({ label: STATUSES[k].label, color: p.status[i] }))} />
    </figure>
  )
}

// ── Growth Stage Horizontal Bar ──────────────────────────────────────────────
export function GrowthStageBarChart({ counts }: { counts: Record<string, number> }) {
  const p = useChartColors()
  const GROWTH_KEYS = Object.keys(GROWTH_STAGES) as (keyof typeof GROWTH_STAGES)[]
  const labels = GROWTH_KEYS.map(k => GROWTH_STAGES[k].label)
  const values = GROWTH_KEYS.map(k => counts[k] ?? 0)

  const data: ChartData<'bar'> = useMemo(() => ({
    labels,
    datasets: [{
      label: 'Members',
      data: values,
      backgroundColor: p.growth,
      borderRadius: 6,
      borderSkipped: false,
    }],
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [JSON.stringify(counts), p])

  const opts = useMemo((): ChartOptions<'bar'> => ({
    ...makeBarOptions(p),
    indexAxis: 'y',
    plugins: { ...makeBarOptions(p).plugins, legend: { display: false } },
    scales: {
      x: {
        grid: { color: p.grid },
        ticks: { color: p.textColor, font: { size: 11 } },
        beginAtZero: true,
      },
      y: {
        grid: { color: 'transparent' },
        ticks: { color: p.textColor, font: { size: 11 } },
      },
    },
  }), [p])

  const summary = GROWTH_KEYS.map((k, i) => `${GROWTH_STAGES[k].label}: ${values[i]}`).join(', ')
  return (
    <figure aria-label="Growth stage pipeline">
      <figcaption className="sr-only">Growth stage pipeline. {summary}</figcaption>
      <div style={{ height: 200 }}>
        <Bar data={data} options={opts} />
      </div>
    </figure>
  )
}

// ── Giving by Type Doughnut ─────────────────────────────────────────────────
export function GivingTypeDoughnutChart({ byType }: { byType: Record<string, number> }) {
  const p = useChartColors()
  const TYPE_LABELS: Record<string, string> = {
    tithe: 'Tithe', offering: 'Offering', pledge: 'Pledge', donation: 'Donation', others: 'Others',
  }
  const keys = Object.keys(byType)
  const labels = keys.map(k => TYPE_LABELS[k] || k)
  const values = keys.map(k => byType[k])

  const data: ChartData<'doughnut'> = useMemo(() => ({
    labels,
    datasets: [{
      data: values,
      backgroundColor: p.financial,
      borderWidth: 0,
      hoverOffset: 6,
    }],
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [JSON.stringify(byType), p])

  const options = useMemo(() => makeDoughnutOptions(p), [p])

  const summary = keys.map((_k, i) => `${labels[i]}: ${values[i]}`).join(', ')
  return (
    <figure aria-label="Giving type distribution">
      <figcaption className="sr-only">Giving type distribution. {summary}</figcaption>
      <div style={{ height: 200 }}>
        <Doughnut data={data} options={options} />
      </div>
      <ChartLegend items={keys.map((k, i) => ({ label: TYPE_LABELS[k] || k, color: p.financial[i] }))} />
    </figure>
  )
}

// ── Giving Trend Line Chart ──────────────────────────────────────────────────
export function GivingTrendChart({ monthly }: { monthly: { label: string; total: number }[] }) {
  const p = useChartColors()

  const data: ChartData<'line'> = useMemo(() => ({
    labels: monthly.map(m => m.label),
    datasets: [{
      label: 'Total giving',
      data: monthly.map(m => m.total),
      borderColor: p.financial[2],
      backgroundColor: 'rgba(26,158,158,0.12)',
      fill: true,
      tension: 0.4,
      pointBackgroundColor: p.financial[2],
      pointRadius: 4,
      pointHoverRadius: 6,
    }],
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [JSON.stringify(monthly), p])

  const options = useMemo(() => makeLineOptions(p), [p])

  const summary = monthly.map(m => `${m.label}: ${m.total}`).join(', ')
  return (
    <figure aria-label="Monthly giving trend">
      <figcaption className="sr-only">Monthly giving trend. {summary}</figcaption>
      <div style={{ height: 220 }}>
        <Line data={data} options={options} />
      </div>
    </figure>
  )
}

// ── Attendance vs Giving Bar Chart ──────────────────────────────────────────
export function AttendanceGivingChart({ data: rows }: { data: { label: string; attendance: number; giving: number }[] }) {
  const p = useChartColors()

  const data: ChartData<'bar'> = useMemo(() => ({
    labels: rows.map(r => r.label),
    datasets: [
      {
        label: 'Attendees',
        data: rows.map(r => r.attendance),
        backgroundColor: p.status[0],
        borderRadius: 4,
        borderSkipped: false,
      },
      {
        label: 'Givers',
        data: rows.map(r => r.giving),
        backgroundColor: p.growth[2],
        borderRadius: 4,
        borderSkipped: false,
      },
    ],
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [JSON.stringify(rows), p])

  const opts = useMemo((): ChartOptions<'bar'> => ({
    ...makeBarOptions(p),
    plugins: {
      ...makeBarOptions(p).plugins,
      legend: { display: false },
    },
  }), [p])

  const summary = rows.map(r => `${r.label}: ${r.attendance} attendees, ${r.giving} givers`).join('; ')
  return (
    <figure aria-label="Attendance vs givers per event">
      <figcaption className="sr-only">Attendance vs givers per event. {summary}</figcaption>
      <div style={{ height: 220 }}>
        <Bar data={data} options={opts} />
      </div>
      <ChartLegend items={[
        { label: 'Attendees', color: p.status[0] },
        { label: 'Givers', color: p.growth[2] },
      ]} />
    </figure>
  )
}

// ── Giving by Type Bar Chart ─────────────────────────────────────────────────
export function GivingByTypeBarChart({ byType, formatAmount }: { byType: Record<string, number>; formatAmount: (n: number) => string }) {
  const p = useChartColors()
  const TYPE_LABELS: Record<string, string> = {
    tithe: 'Tithe', offering: 'Offering', pledge: 'Pledge', donation: 'Donation', others: 'Others',
  }
  const keys = Object.keys(byType)
  const labels = keys.map(k => TYPE_LABELS[k] || k)
  const values = keys.map(k => byType[k])

  const data: ChartData<'bar'> = useMemo(() => ({
    labels,
    datasets: [{
      label: 'Amount',
      data: values,
      backgroundColor: p.financial,
      borderRadius: 6,
      borderSkipped: false,
    }],
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [JSON.stringify(byType), p])

  const base = useMemo(() => makeBarOptions(p), [p])
  const opts = useMemo((): ChartOptions<'bar'> => ({
    ...base,
    plugins: {
      ...base.plugins,
      legend: { display: false },
      tooltip: {
        ...base.plugins?.tooltip,
        callbacks: {
          label: (ctx) => formatAmount(ctx.parsed.y ?? 0),
        },
      },
    },
  }), [base, formatAmount])

  const summary = keys.map((_k, i) => `${labels[i]}: ${formatAmount(values[i])}`).join(', ')
  return (
    <figure aria-label="Giving by type">
      <figcaption className="sr-only">Giving amounts by type. {summary}</figcaption>
      <div style={{ height: 200 }}>
        <Bar data={data} options={opts} />
      </div>
    </figure>
  )
}

function formatMonth(key: string): string {
  const [y, mo] = key.split('-')
  return new Date(Number(y), Number(mo) - 1, 1).toLocaleDateString(undefined, { month: 'short', year: '2-digit' })
}

// ── Legacy bar-list charts (kept for backward-compat if used elsewhere) ──────
const STATUS_KEYS = Object.keys(STATUSES) as (keyof typeof STATUSES)[]
const GROWTH_KEYS_LEGACY = Object.keys(GROWTH_STAGES) as (keyof typeof GROWTH_STAGES)[]
const STATUS_LABELS = STATUS_KEYS.map((k) => STATUSES[k].label)
const GROWTH_LABELS = GROWTH_KEYS_LEGACY.map((k) => GROWTH_STAGES[k].label)

function ChartFigure({ caption, labelledBy, children, table }: {
  caption: string; labelledBy: string; children: React.ReactNode; table: React.ReactNode
}) {
  return (
    <figure aria-labelledby={labelledBy}>
      <div>{children}</div>
      <figcaption className="sr-only">{caption}</figcaption>
      {table}
    </figure>
  )
}

function CountTable({ caption, rows }: { caption: string; rows: { label: string; count: number }[] }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead><tr><th scope="col">Category</th><th scope="col">Count</th></tr></thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label}><td>{row.label}</td><td>{row.count}</td></tr>
        ))}
      </tbody>
    </table>
  )
}

function BarList({ items, labelledBy }: { items: { label: string; count: number; bgVar: string; textVar: string }[]; labelledBy: string }) {
  const max = Math.max(...items.map((i) => i.count), 1)
  const rows = items.map((i) => ({ label: i.label, count: i.count }))
  const summary = rows.map((r) => `${r.label}: ${r.count}`).join(', ')
  return (
    <ChartFigure caption={`Breakdown. ${summary}.`} labelledBy={labelledBy} table={<CountTable caption={labelledBy} rows={rows} />}>
      <ul className="space-y-2.5" role="list" aria-label={labelledBy}>
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-3">
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${item.bgVar} ${item.textVar}`}>{item.label}</span>
            <div className="flex-1 min-w-[4rem]">
              <div className={`rounded h-2 ${item.bgVar}`} style={{ width: `${Math.max((item.count / max) * 100, 2)}%` }} role="meter" aria-valuenow={item.count} aria-valuemin={0} aria-valuemax={max} aria-label={`${item.label}: ${item.count}`} />
            </div>
            <span className="shrink-0 text-sm font-semibold text-ink tabular-nums w-8 text-right">{item.count}</span>
          </li>
        ))}
      </ul>
    </ChartFigure>
  )
}

export function StatusBreakdown({ counts, labelledBy }: { counts: Record<string, number>; labelledBy: string }) {
  const items = STATUS_KEYS.map((k, i) => ({ label: STATUS_LABELS[i], count: counts[k] ?? 0, bgVar: STATUSES[k].bg, textVar: STATUSES[k].text }))
  return <BarList items={items} labelledBy={labelledBy} />
}

export function GrowthBreakdown({ counts, labelledBy }: { counts: Record<string, number>; labelledBy: string }) {
  const items = GROWTH_KEYS_LEGACY.map((k, i) => ({ label: GROWTH_LABELS[i], count: counts[k] ?? 0, bgVar: GROWTH_STAGES[k].bg, textVar: GROWTH_STAGES[k].text }))
  return <BarList items={items} labelledBy={labelledBy} />
}

export function TransitionsChart({ monthly, labelledBy }: { monthly: Record<string, number>; labelledBy: string }) {
  const months = Object.keys(monthly)
  const items = months.map((m) => ({ label: formatMonth(m), count: monthly[m] ?? 0, bgVar: 'bg-growth-3', textVar: 'text-growth-3-text' }))
  const total = items.reduce((sum, i) => sum + i.count, 0)
  const summary = items.length === 0 ? 'No stage transitions recorded.' : `${total} total stage transitions.`
  return (
    <ChartFigure caption={`Growth activity by month. ${summary}`} labelledBy={labelledBy} table={<CountTable caption="Stage transitions by month" rows={items} />}>
      <ul className="space-y-2.5" role="list" aria-label={labelledBy}>
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-3">
            <span className="shrink-0 rounded-full px-2 py-0.5 text-xs font-medium bg-growth-3 text-growth-3-text">{item.label}</span>
            <div className="flex-1 min-w-[4rem]">
              <div className="rounded h-2 bg-growth-3" style={{ width: `${Math.max((item.count / Math.max(...items.map((i) => i.count), 1)) * 100, 2)}%` }} />
            </div>
            <span className="shrink-0 text-sm font-semibold text-ink tabular-nums w-8 text-right">{item.count}</span>
          </li>
        ))}
      </ul>
    </ChartFigure>
  )
}
