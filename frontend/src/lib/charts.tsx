import { useMemo, type ReactNode } from 'react'
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
} from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { STATUSES, GROWTH_STAGES } from './api'

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip)

const STATUS_KEYS = Object.keys(STATUSES) as (keyof typeof STATUSES)[]
const GROWTH_KEYS = Object.keys(GROWTH_STAGES) as (keyof typeof GROWTH_STAGES)[]
const STATUS_LABELS = STATUS_KEYS.map((k) => STATUSES[k].label)
const GROWTH_LABELS = GROWTH_KEYS.map((k) => GROWTH_STAGES[k].label)

let colorProbe: HTMLDivElement | null = null

function resolveCSSColor(varName: string): string {
  if (typeof document === 'undefined') return ''
  if (!colorProbe) {
    colorProbe = document.createElement('div')
    colorProbe.style.display = 'none'
    document.body.appendChild(colorProbe)
  }
  colorProbe.style.color = `var(${varName})`
  return getComputedStyle(colorProbe).color
}

function themeColors() {
  return {
    bg: resolveCSSColor('--color-bg'),
    ink: resolveCSSColor('--color-ink'),
    muted: resolveCSSColor('--color-muted'),
    border: resolveCSSColor('--color-surface-border'),
    divider: resolveCSSColor('--color-surface-divider'),
  }
}

function useChartTheme() {
  const themeAttr = typeof document !== 'undefined'
    ? document.documentElement.getAttribute('data-theme') ?? 'system'
    : 'system'

  return useMemo(
    () => ({
      theme: themeColors(),
      growthBar: resolveCSSColor('--color-growth-3-bg'),
    }),
    [themeAttr],
  )
}

function formatMonthKey(key: string): string {
  const [y, mo] = key.split('-')
  return new Date(Number(y), Number(mo) - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}

function ChartFigure({ caption, labelledBy, children, table }: {
  caption: string
  labelledBy?: string
  children: ReactNode
  table: ReactNode
}) {
  return (
    <figure aria-labelledby={labelledBy} aria-label={labelledBy ? undefined : caption}>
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
      <thead>
        <tr>
          <th scope="col">Category</th>
          <th scope="col">Count</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label}>
            <td>{row.label}</td>
            <td>{row.count}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/* ── Shared bar list component ── */
function BarList({ items, labelledBy }: {
  items: { label: string; count: number; bgVar: string; textVar: string }[]
  labelledBy?: string
}) {
  const max = Math.max(...items.map((i) => i.count), 1)
  const rows = items.map((i) => ({ label: i.label, count: i.count }))
  const summary = rows.map((r) => `${r.label}: ${r.count}`).join(', ')

  return (
    <ChartFigure
      caption={`${labelledBy ? 'Breakdown' : 'Distribution'}. ${summary}.`}
      labelledBy={labelledBy}
      table={<CountTable caption={labelledBy ?? 'Distribution'} rows={rows} />}
    >
      <ul className="space-y-2.5" role="list" aria-label={labelledBy}>
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-3">
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${item.bgVar} ${item.textVar}`}
            >
              {item.label}
            </span>
            <div className="flex-1 min-w-[4rem]">
              <div
                className={`rounded h-2 ${item.bgVar}`}
                style={{ width: `${Math.max((item.count / max) * 100, 2)}%` }}
                role="meter"
                aria-valuenow={item.count}
                aria-valuemin={0}
                aria-valuemax={max}
                aria-label={`${item.label}: ${item.count}`}
              />
            </div>
            <span className="shrink-0 text-sm font-semibold text-ink tabular-nums w-8 text-right">{item.count}</span>
          </li>
        ))}
      </ul>
    </ChartFigure>
  )
}

/* ── Status Breakdown ── */
export function StatusBreakdown({ counts, labelledBy }: { counts: Record<string, number>; labelledBy?: string }) {
  const items = STATUS_KEYS.map((k, i) => ({
    label: STATUS_LABELS[i],
    count: counts[k] ?? 0,
    bgVar: STATUSES[k].bg,
    textVar: STATUSES[k].text,
  }))

  return <BarList items={items} labelledBy={labelledBy} />
}

/* ── Growth Breakdown ── */
export function GrowthBreakdown({ counts, labelledBy }: { counts: Record<string, number>; labelledBy?: string }) {
  const items = GROWTH_KEYS.map((k, i) => ({
    label: GROWTH_LABELS[i],
    count: counts[k] ?? 0,
    bgVar: GROWTH_STAGES[k].bg,
    textVar: GROWTH_STAGES[k].text,
  }))

  return <BarList items={items} labelledBy={labelledBy} />
}

/* ── Monthly Transitions Bar Chart ── */
export function TransitionsChart({ monthly, labelledBy }: { monthly: Record<string, number>; labelledBy?: string }) {
  const { theme: tc, growthBar } = useChartTheme()
  const months = Object.keys(monthly)
  const labels = months.map((m) => {
    const [y, mo] = m.split('-')
    return new Date(Number(y), Number(mo) - 1, 1).toLocaleDateString(undefined, { month: 'short' })
  })
  const rows = months.map((m) => ({
    label: formatMonthKey(m),
    count: monthly[m] ?? 0,
  }))
  const total = rows.reduce((sum, r) => sum + r.count, 0)
  const summary = rows.length === 0
    ? 'No stage transitions recorded.'
    : `${total} total stage transition${total === 1 ? '' : 's'}. ${rows.map((r) => `${r.label}: ${r.count}`).join(', ')}.`

  const data = {
    labels,
    datasets: [{
      label: 'Stage transitions',
      data: Object.values(monthly),
      backgroundColor: growthBar,
      borderWidth: 0,
      borderRadius: 6,
      barPercentage: 0.7,
    }],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: true,
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: { color: tc.muted, font: { size: 11, family: 'inherit' } },
      },
      y: {
        beginAtZero: true,
        grid: { color: tc.divider },
        border: { display: false },
        ticks: { color: tc.muted, font: { size: 11, family: 'inherit' }, stepSize: 1, precision: 0 },
      },
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: tc.bg,
        titleColor: tc.ink,
        bodyColor: tc.ink,
        borderColor: tc.border,
        borderWidth: 1,
        cornerRadius: 8,
        padding: 8,
        bodyFont: { size: 12, family: 'inherit' },
      },
    },
  }

  return (
    <ChartFigure
      caption={`Growth activity by month. ${summary}`}
      labelledBy={labelledBy}
      table={<CountTable caption="Stage transitions by month" rows={rows} />}
    >
      <Bar data={data} options={options} />
    </ChartFigure>
  )
}
