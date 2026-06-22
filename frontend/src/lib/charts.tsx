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

// ── Design tokens pulled from CSS variables at render time ──────────────────
// function getCSSVar(name: string) {
//   return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
// }

// Resolves oklch color values → use fallbacks for Chart.js (it needs hex/rgb)
// We map our theme tokens to stable chart palette colours
const CHART_PALETTE = {
  primary:   ['#e07b54', '#b85c35', '#f4a07a', '#c96940', '#d4845e'],
  status:    ['#e8b99a', '#d4845e', '#b85c35'],
  growth:    ['#a8d8b8', '#78c498', '#4aad78', '#2a9458', '#0a7a38'],
  financial: ['#7ecfcf', '#4ab8b8', '#1a9e9e', '#0d8080', '#5cd4d4'],
  monthly:   '#e07b54',
  grid:      'rgba(0,0,0,0.06)',
  gridDark:  'rgba(255,255,255,0.08)',
}

function isDark() {
  const t = document.documentElement.getAttribute('data-theme')
  if (t === 'dark') return true
  if (t === 'light') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

function chartDefaults() {
  const dark = isDark()
  return {
    gridColor: dark ? CHART_PALETTE.gridDark : CHART_PALETTE.grid,
    textColor: dark ? '#c8b8b0' : '#6b5a52',
    inkColor:  dark ? '#f0e4dc' : '#2a1a12',
  }
}

const BASE_LINE_OPTIONS = (): ChartOptions<'line'> => {
  const { gridColor, textColor, inkColor } = chartDefaults()
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: isDark() ? '#3a2a20' : '#fff',
        borderColor: isDark() ? '#5a3a28' : '#e8d8cc',
        borderWidth: 1,
        titleColor: inkColor,
        bodyColor: textColor,
        padding: 10,
        cornerRadius: 8,
      },
    },
    scales: {
      x: {
        grid: { color: gridColor },
        ticks: { color: textColor, font: { size: 11 } },
      },
      y: {
        grid: { color: gridColor },
        ticks: { color: textColor, font: { size: 11 } },
        beginAtZero: true,
      },
    },
  }
}

const BASE_BAR_OPTIONS = (): ChartOptions<'bar'> => {
  const { gridColor, textColor, inkColor } = chartDefaults()
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: isDark() ? '#3a2a20' : '#fff',
        borderColor: isDark() ? '#5a3a28' : '#e8d8cc',
        borderWidth: 1,
        titleColor: inkColor,
        bodyColor: textColor,
        padding: 10,
        cornerRadius: 8,
      },
    },
    scales: {
      x: {
        grid: { color: 'transparent' },
        ticks: { color: textColor, font: { size: 11 } },
      },
      y: {
        grid: { color: gridColor },
        ticks: { color: textColor, font: { size: 11 } },
        beginAtZero: true,
      },
    },
  }
}

const BASE_DOUGHNUT_OPTIONS = (): ChartOptions<'doughnut'> => {
  const { inkColor, textColor } = chartDefaults()
  return {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: textColor,
          font: { size: 11 },
          padding: 12,
          usePointStyle: true,
          pointStyleWidth: 8,
        },
      },
      tooltip: {
        backgroundColor: isDark() ? '#3a2a20' : '#fff',
        borderColor: isDark() ? '#5a3a28' : '#e8d8cc',
        borderWidth: 1,
        titleColor: inkColor,
        bodyColor: textColor,
        padding: 10,
        cornerRadius: 8,
      },
    },
  }
}

// ── Member Growth Line Chart ─────────────────────────────────────────────────
export function MemberGrowthChart({ monthly }: { monthly: Record<string, number> }) {
  const labels = Object.keys(monthly).map(formatMonth)
  const values = Object.values(monthly)

  const data: ChartData<'line'> = {
    labels,
    datasets: [{
      label: 'Stage transitions',
      data: values,
      borderColor: CHART_PALETTE.monthly,
      backgroundColor: 'rgba(224,123,84,0.12)',
      fill: true,
      tension: 0.4,
      pointBackgroundColor: CHART_PALETTE.monthly,
      pointRadius: 4,
      pointHoverRadius: 6,
    }],
  }

  const options: ChartOptions<'line'> = {
    ...BASE_LINE_OPTIONS(),
    plugins: {
      ...BASE_LINE_OPTIONS().plugins,
      legend: { display: false },
    },
  }

  return (
    <div style={{ height: 220 }}>
      <Line data={data} options={options} />
    </div>
  )
}

// ── Status Doughnut ──────────────────────────────────────────────────────────
export function StatusDoughnutChart({ counts }: { counts: Record<string, number> }) {
  const STATUS_KEYS = Object.keys(STATUSES) as (keyof typeof STATUSES)[]
  const labels = STATUS_KEYS.map(k => STATUSES[k].label)
  const values = STATUS_KEYS.map(k => counts[k] ?? 0)

  const data: ChartData<'doughnut'> = {
    labels,
    datasets: [{
      data: values,
      backgroundColor: CHART_PALETTE.status,
      borderWidth: 0,
      hoverOffset: 6,
    }],
  }

  return (
    <div style={{ height: 220 }}>
      <Doughnut data={data} options={BASE_DOUGHNUT_OPTIONS()} />
    </div>
  )
}

// ── Growth Stage Horizontal Bar ──────────────────────────────────────────────
export function GrowthStageBarChart({ counts }: { counts: Record<string, number> }) {
  const GROWTH_KEYS = Object.keys(GROWTH_STAGES) as (keyof typeof GROWTH_STAGES)[]
  const labels = GROWTH_KEYS.map(k => GROWTH_STAGES[k].label)
  const values = GROWTH_KEYS.map(k => counts[k] ?? 0)

  const data: ChartData<'bar'> = {
    labels,
    datasets: [{
      label: 'Members',
      data: values,
      backgroundColor: CHART_PALETTE.growth,
      borderRadius: 6,
      borderSkipped: false,
    }],
  }

  const opts: ChartOptions<'bar'> = {
    ...BASE_BAR_OPTIONS(),
    indexAxis: 'y',
    plugins: {
      ...BASE_BAR_OPTIONS().plugins,
      legend: { display: false },
    },
    scales: {
      x: {
        grid: { color: isDark() ? CHART_PALETTE.gridDark : CHART_PALETTE.grid },
        ticks: { color: chartDefaults().textColor, font: { size: 11 } },
        beginAtZero: true,
      },
      y: {
        grid: { color: 'transparent' },
        ticks: { color: chartDefaults().textColor, font: { size: 11 } },
      },
    },
  }

  return (
    <div style={{ height: 200 }}>
      <Bar data={data} options={opts} />
    </div>
  )
}

// ── Giving by Type Doughnut ─────────────────────────────────────────────────
export function GivingTypeDoughnutChart({ byType }: { byType: Record<string, number> }) {
  const TYPE_LABELS: Record<string, string> = {
    tithe: 'Tithe', offering: 'Offering', pledge: 'Pledge', donation: 'Donation', others: 'Others',
  }
  const keys = Object.keys(byType)
  const labels = keys.map(k => TYPE_LABELS[k] || k)
  const values = keys.map(k => byType[k])

  const data: ChartData<'doughnut'> = {
    labels,
    datasets: [{
      data: values,
      backgroundColor: CHART_PALETTE.financial,
      borderWidth: 0,
      hoverOffset: 6,
    }],
  }

  return (
    <div style={{ height: 220 }}>
      <Doughnut data={data} options={BASE_DOUGHNUT_OPTIONS()} />
    </div>
  )
}

// ── Giving Trend Line Chart ──────────────────────────────────────────────────
export function GivingTrendChart({ monthly }: { monthly: { label: string; total: number }[] }) {
  const data: ChartData<'line'> = {
    labels: monthly.map(m => m.label),
    datasets: [{
      label: 'Total giving',
      data: monthly.map(m => m.total),
      borderColor: CHART_PALETTE.financial[2],
      backgroundColor: 'rgba(26,158,158,0.12)',
      fill: true,
      tension: 0.4,
      pointBackgroundColor: CHART_PALETTE.financial[2],
      pointRadius: 4,
      pointHoverRadius: 6,
    }],
  }

  return (
    <div style={{ height: 220 }}>
      <Line data={data} options={BASE_LINE_OPTIONS()} />
    </div>
  )
}

// ── Attendance vs Giving Bar Chart ──────────────────────────────────────────
export function AttendanceGivingChart({ data: rows }: { data: { label: string; attendance: number; giving: number }[] }) {
  const data: ChartData<'bar'> = {
    labels: rows.map(r => r.label),
    datasets: [
      {
        label: 'Attendees',
        data: rows.map(r => r.attendance),
        backgroundColor: CHART_PALETTE.status[0],
        borderRadius: 4,
        borderSkipped: false,
      },
      {
        label: 'Givers',
        data: rows.map(r => r.giving),
        backgroundColor: CHART_PALETTE.growth[2],
        borderRadius: 4,
        borderSkipped: false,
      },
    ],
  }

  const opts: ChartOptions<'bar'> = {
    ...BASE_BAR_OPTIONS(),
    plugins: {
      ...BASE_BAR_OPTIONS().plugins,
      legend: {
        display: true,
        position: 'bottom',
        labels: {
          color: chartDefaults().textColor,
          font: { size: 11 },
          padding: 12,
          usePointStyle: true,
          pointStyleWidth: 8,
        },
      },
    },
  }

  return (
    <div style={{ height: 220 }}>
      <Bar data={data} options={opts} />
    </div>
  )
}

// ── Giving by Type Bar Chart ─────────────────────────────────────────────────
export function GivingByTypeBarChart({ byType, formatAmount }: { byType: Record<string, number>; formatAmount: (n: number) => string }) {
  const TYPE_LABELS: Record<string, string> = {
    tithe: 'Tithe', offering: 'Offering', pledge: 'Pledge', donation: 'Donation', others: 'Others',
  }
  const keys = Object.keys(byType)
  const labels = keys.map(k => TYPE_LABELS[k] || k)
  const values = keys.map(k => byType[k])

  const data: ChartData<'bar'> = {
    labels,
    datasets: [{
      label: 'Amount',
      data: values,
      backgroundColor: CHART_PALETTE.financial,
      borderRadius: 6,
      borderSkipped: false,
    }],
  }

  const opts: ChartOptions<'bar'> = {
    ...BASE_BAR_OPTIONS(),
    plugins: {
      ...BASE_BAR_OPTIONS().plugins,
      legend: { display: false },
      tooltip: {
        ...BASE_BAR_OPTIONS().plugins?.tooltip,
        callbacks: {
          label: (ctx) => formatAmount(ctx.parsed.y ?? 0),
        },
      },
    },
  }

  return (
    <div style={{ height: 200 }}>
      <Bar data={data} options={opts} />
    </div>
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
