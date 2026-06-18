import { Doughnut, Bar } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from 'chart.js'
import { STATUSES, GROWTH_STAGES } from './api'

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend)

const STATUS_LABELS = Object.entries(STATUSES).map(([, { label }]) => label)
const GROWTH_LABELS = Object.entries(GROWTH_STAGES).map(([, { label }]) => label)

/* ── Resolve CSS custom property (OKLCH) to computed rgb() string ──
   getComputedStyle().getPropertyValue() on custom properties returns
   the raw OKLCH string — Chart.js can't parse that. By applying the
   var() to a real CSS property (color) on a temp element, the browser
   computes it to an rgb() value that Chart.js accepts.
*/
function resolveCSSColor(varName: string): string {
  const el = document.createElement('div')
  el.style.color = `var(${varName})`
  el.style.display = 'none'
  document.body.appendChild(el)
  const computed = getComputedStyle(el).color
  document.body.removeChild(el)
  return computed
}

/* ── Badge bg colors resolved from OKLCH tokens (theme-aware) ── */
function statusColors() {
  return Object.keys(STATUSES).map((_k, i) => resolveCSSColor(`--color-status-${i + 1}-bg`))
}

function growthColors() {
  return Object.keys(GROWTH_STAGES).map((_k, i) => resolveCSSColor(`--color-growth-${i + 1}-bg`))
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

/* ── Shared donut options ── */
function donutOptions(tc: ReturnType<typeof themeColors>) {
  return {
    responsive: true,
    maintainAspectRatio: true,
    cutout: '65%',
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: {
          boxWidth: 12,
          boxHeight: 12,
          borderRadius: 3,
          useBorderRadius: true,
          padding: 12,
          font: { size: 12, family: 'inherit' },
          color: tc.muted,
        },
      },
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
}

/* ── Status Donut ── */
export function StatusDonut({ counts }: { counts: Record<string, number> }) {
  const tc = themeColors()
  const data = {
    labels: STATUS_LABELS,
    datasets: [{
      data: Object.keys(STATUSES).map((k) => counts[k] ?? 0),
      backgroundColor: statusColors(),
      borderWidth: 0,
      borderRadius: 4,
    }],
  }
  return <Doughnut data={data} options={donutOptions(tc)} />
}

/* ── Growth Donut ── */
export function GrowthDonut({ counts }: { counts: Record<string, number> }) {
  const tc = themeColors()
  const data = {
    labels: GROWTH_LABELS,
    datasets: [{
      data: Object.keys(GROWTH_STAGES).map((k) => counts[k] ?? 0),
      backgroundColor: growthColors(),
      borderWidth: 0,
      borderRadius: 4,
    }],
  }
  return <Doughnut data={data} options={donutOptions(tc)} />
}

/* ── Monthly Transitions Bar Chart ── */
export function TransitionsChart({ monthly }: { monthly: Record<string, number> }) {
  const tc = themeColors()
  const months = Object.keys(monthly)
  const labels = months.map((m) => {
    const [y, mo] = m.split('-')
    return new Date(Number(y), Number(mo) - 1, 1).toLocaleDateString(undefined, { month: 'short' })
  })

  const data = {
    labels,
    datasets: [{
      label: 'Stage transitions',
      data: Object.values(monthly),
      backgroundColor: resolveCSSColor('--color-growth-3-bg'),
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

  return <Bar data={data} options={options} />
}
