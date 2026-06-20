import { useState, useEffect, useCallback, useRef } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  fetchGivingRecords,
  fetchMembers,
  createGivingRecord,
  updateGivingRecord,
  deleteGivingRecord,
  type GivingRecord,
  type GivingRecordPayload,
  type Member,
} from '../lib/api'
import { useConfirm, useToast, useUndoToast, ErrorBanner, FieldError, parseValidationErrors, MemberTableSkeleton, EmptyState, FormModal, SearchableSelect, SortHeader, fmtDate } from '../lib/ui'
import { Plus, Pencil, Trash2, Search, HandCoins, X } from 'lucide-react'

const TYPE_LABELS: Record<GivingRecord['type'], string> = {
  tithe: 'Tithe',
  offering: 'Offering',
}

const TYPE_COLORS: Record<GivingRecord['type'], string> = {
  tithe: 'bg-primary-light text-primary-text',
  offering: 'bg-accent-light text-accent-text',
}

type SortKey = 'given_at' | 'type' | 'member' | 'amount'
type SortDir = 'asc' | 'desc'

function GivingForm({ record, members, onSave, onCancel, saving, onDirtyChange }: {
  record?: GivingRecord | null
  members: Member[]
  onSave: (payloads: GivingRecordPayload[]) => Promise<void>
  onCancel: () => void
  saving: boolean
  onDirtyChange?: (dirty: boolean) => void
}) {
  const [titheAmount, setTitheAmount] = useState(record?.type === 'tithe' ? String(record.amount) : '')
  const [offeringAmount, setOfferingAmount] = useState(record?.type === 'offering' ? String(record.amount) : '')
  const [memberId, setMemberId] = useState(record?.member_id ?? null as number | null)
  const [givenAt, setGivenAt] = useState(record?.given_at ?? new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState(record?.notes ?? '')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const initialRef = useRef(JSON.stringify({ titheAmount, offeringAmount, memberId, givenAt, notes }))

  useEffect(() => {
    onDirtyChange?.(JSON.stringify({ titheAmount, offeringAmount, memberId, givenAt, notes }) !== initialRef.current)
  }, [titheAmount, offeringAmount, memberId, givenAt, notes, onDirtyChange])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFieldErrors({})
    const t = Number(titheAmount)
    const o = Number(offeringAmount)
    if (!t && !o) { setFieldErrors({ _form: 'Enter at least one amount.' }); return }
    if (t < 0 || o < 0) { setFieldErrors({ _form: 'Amounts must be positive.' }); return }
    try {
      const payloads: GivingRecordPayload[] = []
      if (t > 0) payloads.push({ member_id: memberId, type: 'tithe', amount: t, given_at: givenAt, notes: notes || null })
      if (o > 0) payloads.push({ member_id: memberId, type: 'offering', amount: o, given_at: givenAt, notes: notes || null })
      await onSave(payloads)
    } catch (err) {
      setFieldErrors(parseValidationErrors(err))
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {fieldErrors._form && (
        <div role="alert" className="rounded-lg bg-error-light px-3 py-2 text-sm text-error-text">{fieldErrors._form}</div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="giving-tithe" className="mb-1 block text-sm font-medium text-ink">Tithe</label>
          <input id="giving-tithe" type="number" step="0.01" min="0" placeholder="0.00" value={titheAmount} onChange={(e) => setTitheAmount(e.target.value)} aria-describedby={fieldErrors.tithe_amount ? 'giving-tithe-error' : undefined} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
          <FieldError message={fieldErrors.tithe_amount} id="giving-tithe-error" />
        </div>
        <div>
          <label htmlFor="giving-offering" className="mb-1 block text-sm font-medium text-ink">Offering</label>
          <input id="giving-offering" type="number" step="0.01" min="0" placeholder="0.00" value={offeringAmount} onChange={(e) => setOfferingAmount(e.target.value)} aria-describedby={fieldErrors.offering_amount ? 'giving-offering-error' : undefined} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
          <FieldError message={fieldErrors.offering_amount} id="giving-offering-error" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SearchableSelect items={members.map(m => ({ id: m.id, name: m.name }))} value={memberId} onChange={setMemberId} label="Member" inputId="giving-member" />
        <div>
          <label htmlFor="giving-date" className="mb-1 block text-sm font-medium text-ink">Date</label>
          <input id="giving-date" type="date" value={givenAt} onChange={(e) => setGivenAt(e.target.value)} aria-describedby={fieldErrors.given_at ? 'giving-date-error' : undefined} className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${fieldErrors.given_at ? 'border-error' : 'border-input-border'}`} required />
          <FieldError message={fieldErrors.given_at} id="giving-date-error" />
        </div>
      </div>
      <div>
        <label htmlFor="giving-notes" className="mb-1 block text-sm font-medium text-ink">Notes</label>
        <textarea id="giving-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">Cancel</button>
        <button type="submit" disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">{saving ? 'Saving…' : record ? 'Update' : 'Add Record'}</button>
      </div>
    </form>
  )
}

const fmtAmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2 })

export function GivingPage() {
  const { token } = useOutletContext<{ token: string }>()
  const [records, setRecords] = useState<GivingRecord[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<GivingRecord | null>(null)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formDirty, setFormDirty] = useState(false)
  const [showCount, setShowCount] = useState(50)
  const [sortKey, setSortKey] = useState<SortKey>('given_at')
  const [sortDir, setSortDir] = useState<SortDir>('desc')
  const { confirm, dialog } = useConfirm()
  const { toast, toastElements } = useToast()
  const { showUndo, undoToastElement } = useUndoToast()

  const load = useCallback(() => {
    const params: Record<string, string> = {}
    if (debouncedSearch) params.search = debouncedSearch
    if (typeFilter) params.type = typeFilter
    setLoading(true)
    setError('')
    fetchGivingRecords(token, params)
      .then(setRecords)
      .catch((err) => { setError(err instanceof Error ? err.message : 'Failed to load records'); setRecords([]) })
      .finally(() => setLoading(false))
  }, [token, debouncedSearch, typeFilter])

  useEffect(() => { load() }, [load])
  useEffect(() => { fetchMembers(token).then(setMembers).catch(() => setMembers([])) }, [token])

  useEffect(() => { setShowCount(50) }, [debouncedSearch, typeFilter])

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  function toggleSort(key: string) {
    const k = key as SortKey
    if (sortKey === k) {
      setSortDir((d) => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(k)
      setSortDir('desc') // ponytail: default desc for financial data — newest first
    }
  }

  const sortedRecords = [...records].sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1
    if (sortKey === 'given_at') return dir * a.given_at.localeCompare(b.given_at)
    if (sortKey === 'type') return dir * a.type.localeCompare(b.type)
    if (sortKey === 'member') return dir * (a.member?.name ?? '').localeCompare(b.member?.name ?? '')
    if (sortKey === 'amount') return dir * (Number(a.amount) - Number(b.amount))
    return 0
  })

  const visibleRecords = sortedRecords.slice(0, showCount)
  const hasMore = sortedRecords.length > showCount

  const totalAmount = records.reduce((sum, r) => sum + Number(r.amount), 0)
  const activeFilters = typeFilter || debouncedSearch

  // Auto-load more on scroll
  const scrollRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!hasMore) return
    function onScroll() {
      const el = scrollRef.current
      if (!el) return
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 40) setShowCount(prev => prev + 50)
    }
    const el = scrollRef.current
    if (!el) return
    el.addEventListener('scroll', onScroll)
    return () => el.removeEventListener('scroll', onScroll)
  }, [hasMore])

  async function handleSave(payloads: GivingRecordPayload[]) {
    setSaving(true)
    try {
      if (editing) {
        await updateGivingRecord(token, editing.id, payloads[0])
        toast('Record updated')
      } else {
        for (const p of payloads) await createGivingRecord(token, p)
        toast(`${payloads.length === 1 ? 'Record' : 'Records'} added`)
      }
      setShowForm(false)
      setEditing(null)
      load()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    const record = records.find((r) => r.id === id)
    const label = record ? `${TYPE_LABELS[record.type]} — ${record.member?.name ?? 'Anonymous'}` : 'this record'
    const ok = await confirm(`Delete ${label}?`)
    if (!ok) return

    setRecords((prev) => prev.filter((r) => r.id !== id))
    showUndo(
      `${label} deleted`,
      () => { setRecords((prev) => record ? [...prev, record] : prev) },
      async () => {
        try { await deleteGivingRecord(token, id) } catch { setError('Failed to delete record.'); load() }
      }
    )
  }

  function clearFilters() {
    setSearch('')
    setTypeFilter('')
  }

  return (
    <div className="space-y-4">
      {dialog}
      {toastElements}
      {undoToastElement}

      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-ink">Giving</h1>
        <button onClick={() => { setEditing(null); setShowForm(true) }} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Plus size={18} strokeWidth={1.5} />Add Record</button>
      </div>

      {!loading && records.length > 0 && (
        <div className="rounded-xl border border-surface-border bg-primary-light px-4 py-3 flex items-center gap-2">
          <HandCoins size={18} strokeWidth={1.5} className="text-primary-text" />
          <span className="text-sm font-medium text-primary-text">Total: {fmtAmt(totalAmount)}</span>
          {activeFilters && <span className="text-xs text-muted">(filtered)</span>}
        </div>
      )}

      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      <div className="flex flex-wrap gap-2">
        <div className="min-w-[10rem] flex-1 relative">
          <label htmlFor="giving-search" className="sr-only">Search records</label>
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input id="giving-search" type="search" placeholder="Search by member name…" value={search} onChange={(e) => setSearch(e.target.value)} className={`w-full rounded-lg border bg-bg pl-9 pr-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${search ? 'border-primary' : 'border-input-border'}`} />
        </div>
        <div>
          <label htmlFor="giving-filter-type" className="sr-only">Filter by type</label>
          <select id="giving-filter-type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={`rounded-lg border bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${typeFilter ? 'border-primary' : 'border-input-border'}`}>
            <option value="">All types</option>
            <option value="tithe">Tithe</option>
            <option value="offering">Offering</option>
          </select>
        </div>
      </div>

      {(debouncedSearch || typeFilter) && records.length > 0 && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted">{records.length} result{records.length === 1 ? '' : 's'}</span>
          <div className="flex flex-wrap gap-1.5">
            {debouncedSearch && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-0.5 text-xs font-medium text-primary-text">
                Search: {debouncedSearch}
                <button onClick={() => setSearch('')} className="hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded" aria-label="Clear search"><X size={12} strokeWidth={1.5} /></button>
              </span>
            )}
            {typeFilter && (
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_COLORS[typeFilter as GivingRecord['type']]}`}>
                {TYPE_LABELS[typeFilter as GivingRecord['type']]}
                <button onClick={() => setTypeFilter('')} className="hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded" aria-label="Clear type filter"><X size={12} strokeWidth={1.5} /></button>
              </span>
            )}
          </div>
          <button onClick={clearFilters} className="text-xs text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded underline">Clear all</button>
        </div>
      )}

      {showForm && (
        <FormModal title={editing ? 'Edit Record' : 'New Giving Record'} onClose={() => { setShowForm(false); setEditing(null); setFormDirty(false) }} dirty={formDirty}>
          <GivingForm record={editing} members={members} onSave={handleSave} onCancel={() => { setShowForm(false); setEditing(null); setFormDirty(false) }} saving={saving} onDirtyChange={setFormDirty} />
        </FormModal>
      )}

      {loading ? (
        <MemberTableSkeleton />
      ) : records.length === 0 && !activeFilters ? (
        <EmptyState title="No giving records yet" description="Start tracking tithes and offerings to monitor church stewardship." actionLabel="Add Record" onAction={() => { setEditing(null); setShowForm(true) }} />
      ) : records.length === 0 ? (
        <div className="rounded-xl border border-surface-border bg-bg p-8 shadow-card text-center">
          <h2 className="text-sm font-semibold text-ink">No records match your search</h2>
          <p className="mt-1 text-sm text-muted">Try a different search or clear filters.</p>
          <button onClick={clearFilters} className="mt-4 rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Clear all</button>
        </div>
      ) : (
        <>
          {/* Mobile card list */}
          <div className="space-y-3 sm:hidden">
            {visibleRecords.map((r) => (
              <div key={r.id} className="rounded-xl border border-surface-border bg-bg p-4 shadow-card">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">{r.member?.name ?? <span className="text-muted italic">Anonymous</span>}</p>
                    <p className="text-xs text-muted">{fmtDate(r.given_at)}</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button onClick={() => { setEditing(r); setShowForm(true) }} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Pencil size={14} strokeWidth={1.5} />Edit</button>
                    <button onClick={() => handleDelete(r.id)} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_COLORS[r.type]}`}>{TYPE_LABELS[r.type]}</span>
                  <span className="text-sm font-semibold text-ink">{fmtAmt(Number(r.amount))}</span>
                </div>
              </div>
            ))}
            {hasMore && (
              <button onClick={() => setShowCount(prev => prev + 50)} className="w-full rounded-lg border border-surface-border px-4 py-2 text-sm text-muted hover:text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
                Load more ({sortedRecords.length - showCount} remaining)
              </button>
            )}
          </div>
          {/* Desktop table */}
          <div ref={scrollRef} className="hidden sm:block overflow-x-auto rounded-xl border border-surface-border bg-bg shadow-card max-h-[70vh] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-surface-divider bg-surface sticky top-0">
                <tr>
                  <SortHeader label="Date" sortBy="given_at" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                  <SortHeader label="Type" sortBy="type" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                  <SortHeader label="Member" sortBy="member" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                  <SortHeader label="Amount" sortBy="amount" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                  <th scope="col" className="px-4 py-3 text-right font-medium text-muted">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-divider">
                {visibleRecords.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 text-ink">{fmtDate(r.given_at)}</td>
                    <td className="px-4 py-3"><span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_COLORS[r.type]}`}>{TYPE_LABELS[r.type]}</span></td>
                    <td className="px-4 py-3 min-w-0">{r.member?.name ?? <span className="text-muted italic">Anonymous</span>}</td>
                    <td className="px-4 py-3 text-right font-medium text-ink">{fmtAmt(Number(r.amount))}</td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button onClick={() => { setEditing(r); setShowForm(true) }} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Pencil size={14} strokeWidth={1.5} />Edit</button>
                      <button onClick={() => handleDelete(r.id)} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
