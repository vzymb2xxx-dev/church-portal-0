import { useState, useEffect } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  fetchFinanceReport,
  type FinanceReport,
} from '../lib/api'
import { ErrorBanner, formatCurrency } from '../lib/ui'
import { TrendingUp, TrendingDown, PiggyBank, BarChart3 } from 'lucide-react'

type OutletCtx = { token: string }

const GIVING_TYPE_LABELS: Record<string, string> = {
  tithe: 'Tithes', offering: 'Offerings', pledge: 'Pledges', donation: 'Donations', others: 'Others',
}

export function FinanceReportsPage() {
  const { token } = useOutletContext<OutletCtx>()
  const [report, setReport] = useState<FinanceReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [from, setFrom] = useState(new Date().getFullYear() + '-01-01')
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10))

  useEffect(() => {
    fetchFinanceReport(token, { from, to })
      .then(setReport)
      .catch(() => setError('Failed to load finance report'))
      .finally(() => setLoading(false))
  }, [token, from, to])

  if (loading) return <div className="py-8 text-sm text-muted">Loading finance report…</div>

  return (
    <div className="space-y-6">
      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      <div className="flex items-center gap-2">
        <BarChart3 size={20} className="text-primary" />
        <h1 className="text-xl font-bold text-ink">Finance Reports</h1>
      </div>

      {/* Date range filter */}
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="rp-from" className="mb-1 block text-xs text-muted">From</label>
          <input id="rp-from" type="date" value={from} onChange={e => setFrom(e.target.value)} className="rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary" />
        </div>
        <div>
          <label htmlFor="rp-to" className="mb-1 block text-xs text-muted">To</label>
          <input id="rp-to" type="date" value={to} onChange={e => setTo(e.target.value)} className="rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary" />
        </div>
      </div>

      {report && (
        <>
          {/* Monthly trend chart */}
          <section>
            <h2 className="mb-2 text-sm font-semibold text-ink">Income vs Expenses (12 months)</h2>
            <div className="rounded-xl border border-surface-border bg-surface p-4">
              <div className="flex items-end gap-1" style={{ height: '120px' }}>
                {Object.entries(report.monthly_trend).map(([month, vals]) => {
                  const maxIncome = Math.max(...Object.values(report.monthly_trend).map(v => v.income), 1)
                  const maxExpense = Math.max(...Object.values(report.monthly_trend).map(v => v.expenses), 1)
                  const maxVal = Math.max(maxIncome, maxExpense)
                  return (
                    <div key={month} className="flex flex-1 flex-col items-center gap-0.5">
                      <div className="flex w-full items-end justify-center gap-0.5" style={{ height: '100px' }}>
                        <div className="w-2 rounded-t bg-primary" style={{ height: `${(vals.income / maxVal) * 100}%` }} title={`Income: ${formatCurrency(vals.income, report.default_currency)}`} />
                        <div className="w-2 rounded-t bg-error" style={{ height: `${(vals.expenses / maxVal) * 100}%` }} title={`Expenses: ${formatCurrency(vals.expenses, report.default_currency)}`} />
                      </div>
                      <span className="text-[10px] text-muted">{month.slice(5)}</span>
                    </div>
                  )
                })}
              </div>
              <div className="mt-2 flex items-center gap-4 text-xs text-muted">
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-primary" /> Income</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-error" /> Expenses</span>
              </div>
            </div>
          </section>

          {/* Giving by type */}
          <section>
            <h2 className="mb-2 text-sm font-semibold text-ink">Giving by Type</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {report.giving_by_type.map(item => (
                <div key={`${item.type}-${item.currency_iso}`} className="rounded-xl border border-surface-border bg-surface p-3">
                  <p className="text-xs text-muted">{GIVING_TYPE_LABELS[item.type] ?? item.type}</p>
                  <p className="mt-1 text-sm font-semibold text-ink">{formatCurrency(item.total, item.currency_iso)}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Funds summary */}
          <section>
            <h2 className="mb-2 text-sm font-semibold text-ink">Funds Performance</h2>
            <div className="space-y-2">
              {report.funds.map(fund => (
                <div key={fund.id} className="flex items-center justify-between rounded-xl border border-surface-border bg-surface p-3">
                  <div className="flex items-center gap-2">
                    <PiggyBank size={16} className="text-primary" />
                    <div>
                      <p className="text-sm font-medium text-ink">{fund.name}</p>
                      <p className="text-xs text-muted">{fund.purpose}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <div className="text-right">
                      <p className="flex items-center gap-1 text-xs text-success-text"><TrendingUp size={10} /> {formatCurrency(fund.contributions, fund.currency_iso)}</p>
                      <p className="flex items-center gap-1 text-xs text-error-text"><TrendingDown size={10} /> {formatCurrency(fund.withdrawals, fund.currency_iso)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted">Balance</p>
                      <p className="font-semibold text-ink">{formatCurrency(fund.balance, fund.currency_iso)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Budgets */}
          <section>
            <h2 className="mb-2 text-sm font-semibold text-ink">Budget Utilization</h2>
            <div className="space-y-2">
              {report.budgets.map(budget => {
                const pct = budget.allocated > 0 ? (budget.spent / budget.allocated) * 100 : 0
                return (
                  <div key={budget.id} className="rounded-xl border border-surface-border bg-surface p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-ink">{budget.name}</p>
                        <p className="text-xs text-muted">{[budget.department, budget.period].filter(Boolean).join(' · ')}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-ink">{formatCurrency(budget.remaining, report.default_currency)}</p>
                        <p className="text-xs text-muted">of {formatCurrency(budget.allocated, report.default_currency)}</p>
                      </div>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-border">
                      <div className={`h-full rounded-full ${pct > 100 ? 'bg-error' : 'bg-primary'}`} style={{ width: `${Math.min(100, pct)}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Expenses by category */}
          {report.expenses_by_category.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-semibold text-ink">Expenses by Category</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {report.expenses_by_category.map((item, i) => (
                  <div key={i} className="rounded-xl border border-surface-border bg-surface p-3">
                    <p className="text-xs text-muted">{item.category ?? 'Uncategorized'}</p>
                    <p className="mt-1 text-sm font-semibold text-ink">{formatCurrency(item.total, item.currency_iso)}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
