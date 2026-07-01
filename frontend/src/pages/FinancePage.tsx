import { useState, useEffect, useCallback } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  fetchFunds, fetchFund, createFund, updateFund, deleteFund,
  createFundTransaction, deleteFundTransaction,
  fetchBudgets, fetchBudget, createBudget, updateBudget, deleteBudget,
  createExpense, deleteExpense,
  type Fund, type FundDetail, type FundPayload, type FundTransactionPayload,
  type Budget, type BudgetDetail, type BudgetPayload, type ExpensePayload,
} from '../lib/api'
import {
  useConfirm, useToast, ErrorBanner, FieldError, EmptyState, FormModal,
  formatCurrency, fmtDate,
} from '../lib/ui'
import { Plus, Pencil, Trash2, Search, X, Wallet, PiggyBank, TrendingUp, TrendingDown } from 'lucide-react'

type OutletCtx = { token: string }

const PURPOSE_COLORS: Record<string, string> = {
  general: 'bg-primary-light text-primary-text',
  building: 'bg-accent-light text-accent-text',
  missions: 'bg-status-2 text-status-2-text',
  special: 'bg-growth-3 text-growth-3-text',
  equipment: 'bg-growth-4 text-growth-4-text',
}

// ── Fund Form ──
function FundForm({ fund, onSave, onCancel, saving, onDirtyChange }: {
  fund?: Fund | null
  onSave: (payload: FundPayload) => Promise<void>
  onCancel: () => void
  saving: boolean
  onDirtyChange: (dirty: boolean) => void
}) {
  const [name, setName] = useState(fund?.name ?? '')
  const [purpose, setPurpose] = useState(fund?.purpose ?? 'general')
  const [targetAmount, setTargetAmount] = useState(fund?.target_amount?.toString() ?? '')
  const [currencyIso, setCurrencyIso] = useState(fund?.currency_iso ?? 'PHP')
  const [active, setActive] = useState(fund?.active ?? true)
  const [notes, setNotes] = useState(fund?.notes ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [dirty, setDirty] = useState(false)

  function setField<T>(setter: (v: T) => void, value: T) {
    setter(value)
    if (!dirty) { setDirty(true); onDirtyChange(true) }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})
    if (!name.trim()) { setErrors({ name: 'Name is required' }); return }
    await onSave({
      name: name.trim(),
      purpose,
      target_amount: targetAmount ? parseFloat(targetAmount) : null,
      currency_iso: currencyIso,
      active,
      notes: notes.trim() || null,
    })
  }

  return (
    <FormModal title={fund ? 'Edit Fund' : 'New Fund'} onClose={onCancel} dirty={dirty}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="fund-name" className="mb-1 block text-sm font-medium text-ink">Name</label>
          <input id="fund-name" type="text" value={name} onChange={e => setField(setName, e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" autoFocus />
          {errors.name && <FieldError message={errors.name} />}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="fund-purpose" className="mb-1 block text-sm font-medium text-ink">Purpose</label>
            <select id="fund-purpose" value={purpose} onChange={e => setField(setPurpose, e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
              <option value="general">General</option>
              <option value="building">Building</option>
              <option value="missions">Missions</option>
              <option value="special">Special</option>
              <option value="equipment">Equipment</option>
            </select>
          </div>
          <div>
            <label htmlFor="fund-target" className="mb-1 block text-sm font-medium text-ink">Target Amount</label>
            <input id="fund-target" type="number" step="0.01" value={targetAmount} onChange={e => setField(setTargetAmount, e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="fund-currency" className="mb-1 block text-sm font-medium text-ink">Currency</label>
            <select id="fund-currency" value={currencyIso} onChange={e => setField(setCurrencyIso, e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
              <option value="PHP">PHP (₱)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="SGD">SGD (S$)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink">Status</label>
            <label className="flex items-center gap-2 pt-2">
              <input type="checkbox" checked={active} onChange={e => setField(setActive, e.target.checked)} className="rounded border-input-border text-primary focus:ring-input-focus-ring" />
              <span className="text-sm text-ink">Active</span>
            </label>
          </div>
        </div>
        <div>
          <label htmlFor="fund-notes" className="mb-1 block text-sm font-medium text-ink">Notes</label>
          <textarea id="fund-notes" rows={2} value={notes} onChange={e => setField(setNotes, e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">Cancel</button>
          <button type="submit" disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">{saving ? 'Saving…' : fund ? 'Update' : 'Add Fund'}</button>
        </div>
      </form>
    </FormModal>
  )
}

// ── Fund Detail Modal ──
function FundDetailModal({ fundId, token, onClose, onEdit }: {
  fundId: number
  token: string
  onClose: () => void
  onEdit: () => void
}) {
  const [detail, setDetail] = useState<FundDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showTxForm, setShowTxForm] = useState(false)
  const [txType, setTxType] = useState<'contribution' | 'withdrawal'>('contribution')
  const [txAmount, setTxAmount] = useState('')
  const [txDate, setTxDate] = useState(new Date().toISOString().slice(0, 10))
  const [txDescription, setTxDescription] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetchFund(token, fundId)
      .then(setDetail)
      .catch(() => setError('Failed to load fund'))
      .finally(() => setLoading(false))
  }, [token, fundId])

  async function handleAddTx() {
    if (!detail || !txAmount) return
    setBusy(true)
    setError('')
    try {
      await createFundTransaction(token, detail.id, {
        type: txType,
        amount: parseFloat(txAmount),
        currency_iso: detail.currency_iso,
        transaction_date: txDate,
        description: txDescription.trim() || null,
      })
      const refreshed = await fetchFund(token, detail.id)
      setDetail(refreshed)
      setShowTxForm(false)
      setTxAmount('')
      setTxDescription('')
    } catch {
      setError('Failed to add transaction')
    } finally {
      setBusy(false)
    }
  }

  async function handleDeleteTx(txId: number) {
    if (!detail) return
    try {
      await deleteFundTransaction(token, detail.id, txId)
      const refreshed = await fetchFund(token, detail.id)
      setDetail(refreshed)
    } catch {
      setError('Failed to delete transaction')
    }
  }

  if (loading) return <div className="p-8 text-sm text-muted">Loading…</div>
  if (error || !detail) return <div className="p-8"><ErrorBanner message={error || 'Fund not found'} /></div>

  const progress = detail.target_amount
    ? Math.min(100, (detail.total_contributions / parseFloat(detail.target_amount.toString())) * 100)
    : 0

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-surface-border bg-bg p-6 shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-ink">{detail.name}</h2>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${PURPOSE_COLORS[detail.purpose] ?? 'bg-surface text-muted'}`}>{detail.purpose}</span>
            </div>
            {detail.notes && <p className="mt-1 text-sm text-muted">{detail.notes}</p>}
          </div>
          <div className="flex gap-1">
            <button onClick={onEdit} className="rounded-lg p-2 text-muted hover:bg-surface-hover hover:text-ink" title="Edit"><Pencil size={16} /></button>
            <button onClick={onClose} className="rounded-lg p-2 text-muted hover:bg-surface-hover hover:text-ink" title="Close"><X size={16} /></button>
          </div>
        </div>

        {/* Summary cards */}
        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-surface-border bg-surface p-3">
            <div className="flex items-center gap-1 text-xs text-muted"><TrendingUp size={12} /> Contributions</div>
            <p className="mt-1 text-sm font-semibold text-success-text">{formatCurrency(detail.total_contributions, detail.currency_iso)}</p>
          </div>
          <div className="rounded-xl border border-surface-border bg-surface p-3">
            <div className="flex items-center gap-1 text-xs text-muted"><TrendingDown size={12} /> Withdrawals</div>
            <p className="mt-1 text-sm font-semibold text-error-text">{formatCurrency(detail.total_withdrawals, detail.currency_iso)}</p>
          </div>
          <div className="rounded-xl border border-surface-border bg-surface p-3">
            <div className="flex items-center gap-1 text-xs text-muted"><Wallet size={12} /> Balance</div>
            <p className="mt-1 text-sm font-semibold text-ink">{formatCurrency(detail.current_balance, detail.currency_iso)}</p>
          </div>
        </div>

        {/* Progress bar */}
        {detail.target_amount && (
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Target: {formatCurrency(parseFloat(detail.target_amount.toString()), detail.currency_iso)}</span>
              <span>{progress.toFixed(1)}%</span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-border">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        {/* Transactions */}
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-ink">Transactions</h3>
            <button onClick={() => setShowTxForm(!showTxForm)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-primary hover:bg-surface-hover"><Plus size={14} /> Add</button>
          </div>

          {showTxForm && (
            <div className="mt-2 rounded-xl border border-surface-border bg-surface p-3 space-y-2">
              <div className="grid grid-cols-3 gap-2">
                <select value={txType} onChange={e => setTxType(e.target.value as 'contribution' | 'withdrawal')} className="rounded-lg border border-input-border bg-bg px-2 py-1.5 text-sm text-ink outline-none focus:border-primary">
                  <option value="contribution">Contribution</option>
                  <option value="withdrawal">Withdrawal</option>
                </select>
                <input type="number" step="0.01" placeholder="Amount" value={txAmount} onChange={e => setTxAmount(e.target.value)} className="rounded-lg border border-input-border bg-bg px-2 py-1.5 text-sm text-ink outline-none focus:border-primary" />
                <input type="date" value={txDate} onChange={e => setTxDate(e.target.value)} className="rounded-lg border border-input-border bg-bg px-2 py-1.5 text-sm text-ink outline-none focus:border-primary" />
              </div>
              <input type="text" placeholder="Description (optional)" value={txDescription} onChange={e => setTxDescription(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-2 py-1.5 text-sm text-ink outline-none focus:border-primary" />
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowTxForm(false)} className="rounded-lg border border-surface-border px-3 py-1.5 text-xs text-muted hover:bg-surface-hover">Cancel</button>
                <button onClick={handleAddTx} disabled={busy || !txAmount} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-bg hover:bg-primary-hover disabled:opacity-60">{busy ? 'Adding…' : 'Add Transaction'}</button>
              </div>
            </div>
          )}

          {detail.transactions.length === 0 ? (
            <p className="mt-2 text-xs text-muted">No transactions yet.</p>
          ) : (
            <div className="mt-2 space-y-1">
              {detail.transactions.map(tx => (
                <div key={tx.id} className="flex items-center justify-between rounded-lg border border-surface-border bg-surface px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${tx.type === 'contribution' ? 'bg-success-light text-success-text' : 'bg-error-light text-error-text'}`}>{tx.type}</span>
                    <div>
                      <p className="text-sm text-ink">{formatCurrency(tx.amount, tx.currency_iso)}</p>
                      {tx.description && <p className="text-xs text-muted">{tx.description}</p>}
                      <p className="text-xs text-muted">{fmtDate(tx.transaction_date)}{tx.member ? ` · ${tx.member.name}` : ''}</p>
                    </div>
                  </div>
                  <button onClick={() => handleDeleteTx(tx.id)} className="rounded-lg p-1.5 text-muted hover:bg-surface-hover hover:text-error-text"><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Budget Form ──
function BudgetForm({ budget, onSave, onCancel, saving, onDirtyChange }: {
  budget?: Budget | null
  onSave: (payload: BudgetPayload) => Promise<void>
  onCancel: () => void
  saving: boolean
  onDirtyChange: (dirty: boolean) => void
}) {
  const [name, setName] = useState(budget?.name ?? '')
  const [department, setDepartment] = useState(budget?.department ?? '')
  const [period, setPeriod] = useState(budget?.period ?? new Date().getFullYear().toString())
  const [allocatedAmount, setAllocatedAmount] = useState(budget?.allocated_amount?.toString() ?? '')
  const [currencyIso, setCurrencyIso] = useState(budget?.currency_iso ?? 'PHP')
  const [notes, setNotes] = useState(budget?.notes ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [dirty, setDirty] = useState(false)

  function setField<T>(setter: (v: T) => void, value: T) {
    setter(value)
    if (!dirty) { setDirty(true); onDirtyChange(true) }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})
    if (!name.trim()) { setErrors({ name: 'Name is required' }); return }
    if (!allocatedAmount) { setErrors({ allocated_amount: 'Allocated amount is required' }); return }
    await onSave({
      name: name.trim(),
      department: department.trim() || null,
      period: period.trim(),
      allocated_amount: parseFloat(allocatedAmount),
      currency_iso: currencyIso,
      notes: notes.trim() || null,
    })
  }

  return (
    <FormModal title={budget ? 'Edit Budget' : 'New Budget'} onClose={onCancel} dirty={dirty}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="budget-name" className="mb-1 block text-sm font-medium text-ink">Name</label>
          <input id="budget-name" type="text" value={name} onChange={e => setField(setName, e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" autoFocus />
          {errors.name && <FieldError message={errors.name} />}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="budget-dept" className="mb-1 block text-sm font-medium text-ink">Department</label>
            <input id="budget-dept" type="text" value={department} onChange={e => setField(setDepartment, e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
          </div>
          <div>
            <label htmlFor="budget-period" className="mb-1 block text-sm font-medium text-ink">Period</label>
            <input id="budget-period" type="text" value={period} onChange={e => setField(setPeriod, e.target.value)} placeholder="2026 or 2026-Q3" className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="budget-amount" className="mb-1 block text-sm font-medium text-ink">Allocated Amount</label>
            <input id="budget-amount" type="number" step="0.01" value={allocatedAmount} onChange={e => setField(setAllocatedAmount, e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
            {errors.allocated_amount && <FieldError message={errors.allocated_amount} />}
          </div>
          <div>
            <label htmlFor="budget-currency" className="mb-1 block text-sm font-medium text-ink">Currency</label>
            <select id="budget-currency" value={currencyIso} onChange={e => setField(setCurrencyIso, e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
              <option value="PHP">PHP (₱)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="SGD">SGD (S$)</option>
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="budget-notes" className="mb-1 block text-sm font-medium text-ink">Notes</label>
          <textarea id="budget-notes" rows={2} value={notes} onChange={e => setField(setNotes, e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">Cancel</button>
          <button type="submit" disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">{saving ? 'Saving…' : budget ? 'Update' : 'Add Budget'}</button>
        </div>
      </form>
    </FormModal>
  )
}

// ── Budget Detail Modal ──
function BudgetDetailModal({ budgetId, token, onClose, onEdit }: {
  budgetId: number
  token: string
  onClose: () => void
  onEdit: () => void
}) {
  const [detail, setDetail] = useState<BudgetDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showExpForm, setShowExpForm] = useState(false)
  const [expDesc, setExpDesc] = useState('')
  const [expAmount, setExpAmount] = useState('')
  const [expDate, setExpDate] = useState(new Date().toISOString().slice(0, 10))
  const [expCategory, setExpCategory] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetchBudget(token, budgetId)
      .then(setDetail)
      .catch(() => setError('Failed to load budget'))
      .finally(() => setLoading(false))
  }, [token, budgetId])

  async function handleAddExpense() {
    if (!detail || !expDesc || !expAmount) return
    setBusy(true)
    try {
      await createExpense(token, detail.id, {
        description: expDesc.trim(),
        amount: parseFloat(expAmount),
        currency_iso: detail.currency_iso,
        expense_date: expDate,
        category: expCategory.trim() || null,
      })
      const refreshed = await fetchBudget(token, detail.id)
      setDetail(refreshed)
      setShowExpForm(false)
      setExpDesc(''); setExpAmount(''); setExpCategory('')
    } catch {
      setError('Failed to add expense')
    } finally {
      setBusy(false)
    }
  }

  async function handleDeleteExpense(expId: number) {
    if (!detail) return
    try {
      await deleteExpense(token, detail.id, expId)
      const refreshed = await fetchBudget(token, detail.id)
      setDetail(refreshed)
    } catch {
      setError('Failed to delete expense')
    }
  }

  if (loading) return <div className="p-8 text-sm text-muted">Loading…</div>
  if (error || !detail) return <div className="p-8"><ErrorBanner message={error || 'Budget not found'} /></div>

  const pct = detail.allocated_amount > 0 ? (detail.spent_amount / detail.allocated_amount) * 100 : 0

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-surface-border bg-bg p-6 shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold text-ink">{detail.name}</h2>
            <p className="text-xs text-muted">{[detail.department, detail.period].filter(Boolean).join(' · ')}</p>
          </div>
          <div className="flex gap-1">
            <button onClick={onEdit} className="rounded-lg p-2 text-muted hover:bg-surface-hover hover:text-ink"><Pencil size={16} /></button>
            <button onClick={onClose} className="rounded-lg p-2 text-muted hover:bg-surface-hover hover:text-ink"><X size={16} /></button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-surface-border bg-surface p-3">
            <p className="text-xs text-muted">Allocated</p>
            <p className="mt-1 text-sm font-semibold text-ink">{formatCurrency(detail.allocated_amount, detail.currency_iso)}</p>
          </div>
          <div className="rounded-xl border border-surface-border bg-surface p-3">
            <p className="text-xs text-muted">Spent</p>
            <p className="mt-1 text-sm font-semibold text-error-text">{formatCurrency(detail.spent_amount, detail.currency_iso)}</p>
          </div>
          <div className="rounded-xl border border-surface-border bg-surface p-3">
            <p className="text-xs text-muted">Remaining</p>
            <p className={`mt-1 text-sm font-semibold ${detail.remaining_amount < 0 ? 'text-error-text' : 'text-success-text'}`}>{formatCurrency(detail.remaining_amount, detail.currency_iso)}</p>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Utilization</span>
            <span className={pct > 100 ? 'text-error-text font-semibold' : ''}>{pct.toFixed(1)}%</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-border">
            <div className={`h-full rounded-full transition-all ${pct > 100 ? 'bg-error' : 'bg-primary'}`} style={{ width: `${Math.min(100, pct)}%` }} />
          </div>
        </div>

        {/* Expenses */}
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-ink">Expenses ({detail.expenses.length})</h3>
            <button onClick={() => setShowExpForm(!showExpForm)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-primary hover:bg-surface-hover"><Plus size={14} /> Add</button>
          </div>

          {showExpForm && (
            <div className="mt-2 rounded-xl border border-surface-border bg-surface p-3 space-y-2">
              <input type="text" placeholder="Description" value={expDesc} onChange={e => setExpDesc(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-2 py-1.5 text-sm text-ink outline-none focus:border-primary" />
              <div className="grid grid-cols-3 gap-2">
                <input type="number" step="0.01" placeholder="Amount" value={expAmount} onChange={e => setExpAmount(e.target.value)} className="rounded-lg border border-input-border bg-bg px-2 py-1.5 text-sm text-ink outline-none focus:border-primary" />
                <input type="date" value={expDate} onChange={e => setExpDate(e.target.value)} className="rounded-lg border border-input-border bg-bg px-2 py-1.5 text-sm text-ink outline-none focus:border-primary" />
                <input type="text" placeholder="Category" value={expCategory} onChange={e => setExpCategory(e.target.value)} className="rounded-lg border border-input-border bg-bg px-2 py-1.5 text-sm text-ink outline-none focus:border-primary" />
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowExpForm(false)} className="rounded-lg border border-surface-border px-3 py-1.5 text-xs text-muted hover:bg-surface-hover">Cancel</button>
                <button onClick={handleAddExpense} disabled={busy || !expDesc || !expAmount} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-bg hover:bg-primary-hover disabled:opacity-60">{busy ? 'Adding…' : 'Add Expense'}</button>
              </div>
            </div>
          )}

          {detail.expenses.length === 0 ? (
            <p className="mt-2 text-xs text-muted">No expenses recorded.</p>
          ) : (
            <div className="mt-2 space-y-1">
              {detail.expenses.map(exp => (
                <div key={exp.id} className="flex items-center justify-between rounded-lg border border-surface-border bg-surface px-3 py-2">
                  <div>
                    <p className="text-sm text-ink">{exp.description}</p>
                    <p className="text-xs text-muted">{formatCurrency(exp.amount, exp.currency_iso)} · {fmtDate(exp.expense_date)}{exp.category ? ` · ${exp.category}` : ''}</p>
                  </div>
                  <button onClick={() => handleDeleteExpense(exp.id)} className="rounded-lg p-1.5 text-muted hover:bg-surface-hover hover:text-error-text"><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Main Finance Page ──
export function FinancePage() {
  const { token } = useOutletContext<OutletCtx>()
  const [funds, setFunds] = useState<Fund[]>([])
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [showFundForm, setShowFundForm] = useState(false)
  const [editingFund, setEditingFund] = useState<Fund | null>(null)
  const [detailFundId, setDetailFundId] = useState<number | null>(null)
  const [showBudgetForm, setShowBudgetForm] = useState(false)
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null)
  const [detailBudgetId, setDetailBudgetId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const { confirm } = useConfirm()
  const { toast } = useToast()

  const load = useCallback(() => {
    Promise.all([fetchFunds(token), fetchBudgets(token)])
      .then(([f, b]) => { setFunds(f); setBudgets(b) })
      .catch(() => setError('Failed to load finance data'))
      .finally(() => setLoading(false))
  }, [token])

  useEffect(() => { load() }, [load])

  async function handleSaveFund(payload: FundPayload) {
    setSaving(true)
    try {
      if (editingFund) {
        await updateFund(token, editingFund.id, payload)
        toast('Fund updated')
      } else {
        await createFund(token, payload)
        toast('Fund created')
      }
      setShowFundForm(false); setEditingFund(null); setDirty(false)
      load()
    } catch {
      setError('Failed to save fund')
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveBudget(payload: BudgetPayload) {
    setSaving(true)
    try {
      if (editingBudget) {
        await updateBudget(token, editingBudget.id, payload)
        toast('Budget updated')
      } else {
        await createBudget(token, payload)
        toast('Budget created')
      }
      setShowBudgetForm(false); setEditingBudget(null); setDirty(false)
      load()
    } catch {
      setError('Failed to save budget')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteFund(fund: Fund) {
    if (!await confirm({ message: `Delete fund "${fund.name}"? This will also delete all its transactions.` })) return
    try {
      await deleteFund(token, fund.id)
      toast('Fund deleted')
      load()
    } catch {
      setError('Failed to delete fund')
    }
  }

  async function handleDeleteBudget(budget: Budget) {
    if (!await confirm({ message: `Delete budget "${budget.name}"?` })) return
    try {
      await deleteBudget(token, budget.id)
      toast('Budget deleted')
      load()
    } catch {
      setError('Failed to delete budget')
    }
  }

  if (loading) return <div className="py-8 text-sm text-muted">Loading finance data…</div>

  const filteredFunds = search
    ? funds.filter(f => f.name.toLowerCase().includes(search.toLowerCase()))
    : funds
  const filteredBudgets = search
    ? budgets.filter(b => b.name.toLowerCase().includes(search.toLowerCase()) || b.department?.toLowerCase().includes(search.toLowerCase()))
    : budgets

  return (
    <div className="space-y-6">
      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      {/* Funds Section */}
      <section>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PiggyBank size={20} className="text-primary" />
            <h1 className="text-xl font-bold text-ink">Funds</h1>
            <span className="rounded-full bg-surface-border px-2 py-0.5 text-xs text-muted">{funds.length}</span>
          </div>
          <button onClick={() => { setEditingFund(null); setShowFundForm(true) }} className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-bg hover:bg-primary-hover"><Plus size={16} /> New Fund</button>
        </div>

        <div className="relative mt-3">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search funds and budgets…" className="w-full rounded-lg border border-input-border bg-bg py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
        </div>

        {filteredFunds.length === 0 ? (
          <EmptyState title="No funds yet" description="Create a fund to track contributions toward building, missions, or special projects." actionLabel="New Fund" onAction={() => { setEditingFund(null); setShowFundForm(true) }} />
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredFunds.map(fund => (
              <button key={fund.id} onClick={() => setDetailFundId(fund.id)} className="text-left rounded-xl border border-surface-border bg-surface p-4 transition hover:border-primary hover:shadow-card">
                <div className="flex items-center justify-between">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${PURPOSE_COLORS[fund.purpose] ?? 'bg-surface text-muted'}`}>{fund.purpose}</span>
                  {!fund.active && <span className="rounded-full bg-surface-border px-2 py-0.5 text-xs text-muted">Inactive</span>}
                </div>
                <h3 className="mt-2 text-sm font-semibold text-ink">{fund.name}</h3>
                <div className="mt-2 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted">Balance</p>
                    <p className="text-sm font-semibold text-ink">{formatCurrency(fund.current_balance, fund.currency_iso)}</p>
                  </div>
                  {fund.target_amount && (
                    <div className="text-right">
                      <p className="text-xs text-muted">Target</p>
                      <p className="text-sm text-muted">{formatCurrency(parseFloat(fund.target_amount.toString()), fund.currency_iso)}</p>
                    </div>
                  )}
                </div>
                <div className="mt-2 flex items-center gap-1">
                  <button onClick={e => { e.stopPropagation(); setEditingFund(fund); setShowFundForm(true) }} className="rounded-lg p-1.5 text-muted hover:bg-surface-hover hover:text-ink"><Pencil size={14} /></button>
                  <button onClick={e => { e.stopPropagation(); handleDeleteFund(fund) }} className="rounded-lg p-1.5 text-muted hover:bg-surface-hover hover:text-error-text"><Trash2 size={14} /></button>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Budgets Section */}
      <section>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet size={20} className="text-primary" />
            <h2 className="text-xl font-bold text-ink">Budgets & Expenses</h2>
            <span className="rounded-full bg-surface-border px-2 py-0.5 text-xs text-muted">{budgets.length}</span>
          </div>
          <button onClick={() => { setEditingBudget(null); setShowBudgetForm(true) }} className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-bg hover:bg-primary-hover"><Plus size={16} /> New Budget</button>
        </div>

        {filteredBudgets.length === 0 ? (
          <EmptyState title="No budgets yet" description="Create a budget to track department allocations and expenses." actionLabel="New Budget" onAction={() => { setEditingBudget(null); setShowBudgetForm(true) }} />
        ) : (
          <div className="mt-3 space-y-2">
            {filteredBudgets.map(budget => {
              const pct = budget.allocated_amount > 0 ? (budget.spent_amount / budget.allocated_amount) * 100 : 0
              return (
                <button key={budget.id} onClick={() => setDetailBudgetId(budget.id)} className="block w-full text-left rounded-xl border border-surface-border bg-surface p-4 transition hover:border-primary hover:shadow-card">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-ink">{budget.name}</h3>
                      <p className="text-xs text-muted">{[budget.department, budget.period].filter(Boolean).join(' · ')}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-ink">{formatCurrency(budget.remaining_amount, budget.currency_iso)}</p>
                      <p className="text-xs text-muted">remaining of {formatCurrency(budget.allocated_amount, budget.currency_iso)}</p>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-border">
                    <div className={`h-full rounded-full transition-all ${pct > 100 ? 'bg-error' : 'bg-primary'}`} style={{ width: `${Math.min(100, pct)}%` }} />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-muted">
                    <span>{pct.toFixed(0)}% utilized</span>
                    <div className="flex items-center gap-1">
                      <button onClick={e => { e.stopPropagation(); setEditingBudget(budget); setShowBudgetForm(true) }} className="rounded-lg p-1 text-muted hover:bg-surface-hover hover:text-ink"><Pencil size={14} /></button>
                      <button onClick={e => { e.stopPropagation(); handleDeleteBudget(budget) }} className="rounded-lg p-1 text-muted hover:bg-surface-hover hover:text-error-text"><Trash2 size={14} /></button>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </section>

      {/* Modals */}
      {showFundForm && (
        <FundForm
          fund={editingFund}
          onSave={handleSaveFund}
          onCancel={() => { setShowFundForm(false); setEditingFund(null); setDirty(false) }}
          saving={saving}
          onDirtyChange={setDirty}
        />
      )}
      {detailFundId && (
        <FundDetailModal
          fundId={detailFundId}
          token={token}
          onClose={() => setDetailFundId(null)}
          onEdit={() => { const f = funds.find(f => f.id === detailFundId); setEditingFund(f ?? null); setDetailFundId(null); setShowFundForm(true) }}
        />
      )}
      {showBudgetForm && (
        <BudgetForm
          budget={editingBudget}
          onSave={handleSaveBudget}
          onCancel={() => { setShowBudgetForm(false); setEditingBudget(null); setDirty(false) }}
          saving={saving}
          onDirtyChange={setDirty}
        />
      )}
      {detailBudgetId && (
        <BudgetDetailModal
          budgetId={detailBudgetId}
          token={token}
          onClose={() => setDetailBudgetId(null)}
          onEdit={() => { const b = budgets.find(b => b.id === detailBudgetId); setEditingBudget(b ?? null); setDetailBudgetId(null); setShowBudgetForm(true) }}
        />
      )}
    </div>
  )
}
