import { STATUSES, GROWTH_STAGES } from './api'

const STATUS_KEYS = Object.keys(STATUSES) as (keyof typeof STATUSES)[]
const GROWTH_KEYS = Object.keys(GROWTH_STAGES) as (keyof typeof GROWTH_STAGES)[]
const STATUS_LABELS = STATUS_KEYS.map((k) => STATUSES[k].label)
const GROWTH_LABELS = GROWTH_KEYS.map((k) => GROWTH_STAGES[k].label)

function ChartFigure({ caption, labelledBy, children, table }: {
  caption: string
  labelledBy: string
  children: React.ReactNode
  table: React.ReactNode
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
  labelledBy: string
}) {
  const max = Math.max(...items.map((i) => i.count), 1)
  const rows = items.map((i) => ({ label: i.label, count: i.count }))
  const summary = rows.map((r) => `${r.label}: ${r.count}`).join(', ')

  return (
    <ChartFigure
      caption={`Breakdown. ${summary}.`}
      labelledBy={labelledBy}
      table={<CountTable caption={labelledBy} rows={rows} />}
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
export function StatusBreakdown({ counts, labelledBy }: { counts: Record<string, number>; labelledBy: string }) {
  const items = STATUS_KEYS.map((k, i) => ({
    label: STATUS_LABELS[i],
    count: counts[k] ?? 0,
    bgVar: STATUSES[k].bg,
    textVar: STATUSES[k].text,
  }))

  return <BarList items={items} labelledBy={labelledBy} />
}

/* ── Growth Breakdown ── */
export function GrowthBreakdown({ counts, labelledBy }: { counts: Record<string, number>; labelledBy: string }) {
  const items = GROWTH_KEYS.map((k, i) => ({
    label: GROWTH_LABELS[i],
    count: counts[k] ?? 0,
    bgVar: GROWTH_STAGES[k].bg,
    textVar: GROWTH_STAGES[k].text,
  }))

  return <BarList items={items} labelledBy={labelledBy} />
}

/* ── Monthly Transitions (CSS bars — same pattern as Status/Growth) ── */
export function TransitionsChart({ monthly, labelledBy }: { monthly: Record<string, number>; labelledBy: string }) {
  const months = Object.keys(monthly)
  const items = months.map((m) => ({
    label: formatMonth(m),
    count: monthly[m] ?? 0,
    bgVar: 'bg-growth-3',
    textVar: 'text-growth-3-text',
  }))
  const total = items.reduce((sum, i) => sum + i.count, 0)
  const summary = items.length === 0
    ? 'No stage transitions recorded.'
    : `${total} total stage transition${total === 1 ? '' : 's'}. ${items.map((i) => `${i.label}: ${i.count}`).join(', ')}.`

  return (
    <ChartFigure
      caption={`Growth activity by month. ${summary}`}
      labelledBy={labelledBy}
      table={<CountTable caption="Stage transitions by month" rows={items} />}
    >
      <ul className="space-y-2.5" role="list" aria-label={labelledBy}>
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-3">
            <span className="shrink-0 rounded-full px-2 py-0.5 text-xs font-medium bg-growth-3 text-growth-3-text">{item.label}</span>
            <div className="flex-1 min-w-[4rem]">
              <div
                className="rounded h-2 bg-growth-3"
                style={{ width: `${Math.max((item.count / Math.max(...items.map((i) => i.count), 1)) * 100, 2)}%` }}
                role="meter"
                aria-valuenow={item.count}
                aria-valuemin={0}
                aria-valuemax={Math.max(...items.map((i) => i.count), 1)}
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

function formatMonth(key: string): string {
  const [y, mo] = key.split('-')
  return new Date(Number(y), Number(mo) - 1, 1).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
}
