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
import { useConfirm, useToast, useUndoToast, ErrorBanner, FieldError, parseValidationErrors, MemberTableSkeleton, EmptyState, FormModal } from '../lib/ui'
import { Plus, Pencil, Trash2, Search, HandCoins, X } from 'lucide-react'

const TYPE_LABELS: Record<GivingRecord['type'], string> = {
  tithe: 'Tithe',
  offering: 'Offering',
}

const PAGE_SIZE = 15

function SearchableSelect({ items, value, onChange, label, inputId }: {
  items: Array<{ id: number; name: string }>
  value: number | null
  onChange: (id: number | null) => void
  label: string
  inputId: string
}) {
  const [search, setSearch] = useState('')
  const [offset, setOffset] = useState(0)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const selected = items.find(i => i.id === value)
  const filtered = search
    ? items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()))
    : items

  useEffect(() => {
    function outside(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', outside)
    return () => document.removeEventListener('mousedown', outside)
  }, [])

  // Reset offset when search changes
  useEffect(() => { setOffset(0) }, [search])

  function pick(id: number | null) {
    onChange(id)
    setSearch(id ? (items.find(i => i.id === id)?.name ?? '') : '')
    setOpen(false)
  }

  function clear() { pick(null) }

  const visible = filtered.slice(offset, offset + PAGE_SIZE)
  const hasMore = filtered.length > offset + PAGE_SIZE

  // Sync search with selected name on external value changes (e.g. edit mode)
  useEffect(() => {
    if (value && !search) setSearch(items.find(i => i.id === value)?.name ?? '')
  }, [value]) // ponytail: intentional — items is stable after initial fetch

  return (
    <div ref={ref} className="relative">
      <label htmlFor={inputId} className="mb-1 block text-sm font-medium text-ink">{label}</label>
      <div className="relative">
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${inputId}-listbox`}
          aria-autocomplete="list"
          value={selected && !open ? selected.name : search}
          onChange={e => { setSearch(e.target.value); setOpen(true); onChange(items.find(m => m.name === e.target.value)?.id ?? null) }}
          onFocus={() => setOpen(true)}
          placeholder="Search or type name…"
          className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
        />
        {value && (
          <button type="button" onClick={clear} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label="Clear selection">
            <X size={16} strokeWidth={1.5} />
          </button>
        )}
      </div>
      {open && filtered.length > 0 && (
        <div id={`${inputId}-listbox`} role="listbox" aria-label={label} className="absolute z-50 mt-1 w-full max-h-[15rem] overflow-y-auto rounded-lg border border-input-border bg-bg shadow-lg">
          {visible.map(item => (
            <button
              key={item.id}
              type="button"
              role="option"
              aria-selected={item.id === value}
              onClick={() => pick(item.id)}
              className={`w-full text-left px-3 py-2.5 text-sm hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${item.id === value ? 'bg-primary-light text-primary-text font-medium' : 'text-ink'}`}
            >
              {item.name}
            </button>
          ))}
          {hasMore && (
            <button
              type="button"
              onClick={() => setOffset(prev => prev + PAGE_SIZE)}
              className="w-full px-3 py-2.5 text-xs text-muted hover:text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
            >
              Load more…
            </button>
          )}
        </div>
      )}
    </div>
  )
}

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

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  const totalAmount = records.reduce((sum, r) => sum + Number(r.amount), 0)
  const activeFilters = typeFilter || debouncedSearch

  async function handleSave(payloads: GivingRecordPayload[]) {
    setSaving(true)
    try {
      if (editing) {
        // ponytail: editing one record at a time — multi-record edit is YAGNI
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
          <span className="text-sm font-medium text-primary-text">Total: {totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          {activeFilters && <span className="text-xs text-muted">(filtered)</span>}
        </div>
      )}

      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      <div className="flex flex-wrap gap-2">
        <div className="min-w-[10rem] flex-1 relative">
          <label htmlFor="giving-search" className="sr-only">Search records</label>
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input id="giving-search" type="search" placeholder="Search by member name…" value={search} onChange={(e) => setSearch(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg pl-9 pr-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} aria-label="Filter by type" className="rounded-lg border border-input-border bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
          <option value="">All types</option>
          <option value="tithe">Tithe</option>
          <option value="offering">Offering</option>
        </select>
      </div>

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
          <button onClick={() => { setSearch(''); setTypeFilter('') }} className="mt-4 rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Clear all</button>
        </div>
      ) : (
        <>
          {/* Mobile card list */}
          <div className="space-y-3 sm:hidden">
            {records.map((r) => (
              <div key={r.id} className="rounded-xl border border-surface-border bg-bg p-4 shadow-card">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">{r.member?.name ?? <span className="text-muted italic">Anonymous</span>}</p>
                    <p className="text-xs text-muted">{r.given_at}</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button onClick={() => { setEditing(r); setShowForm(true) }} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Pencil size={14} strokeWidth={1.5} />Edit</button>
                    <button onClick={() => handleDelete(r.id)} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${r.type === 'tithe' ? 'bg-primary-light text-primary-text' : 'bg-accent-light text-accent-text'}`}>{TYPE_LABELS[r.type]}</span>
                  <span className="text-sm font-semibold text-ink">{Number(r.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
              </div>
            ))}
          </div>
          {/* Desktop table */}
          <div className="hidden sm:block overflow-x-auto rounded-xl border border-surface-border bg-bg shadow-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-surface-divider text-muted">
                  <th scope="col" className="px-4 py-3 text-left font-medium">Date</th>
                  <th scope="col" className="px-4 py-3 text-left font-medium">Type</th>
                  <th scope="col" className="px-4 py-3 text-left font-medium">Member</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Amount</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-divider">
                {records.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 text-ink">{r.given_at}</td>
                    <td className="px-4 py-3"><span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${r.type === 'tithe' ? 'bg-primary-light text-primary-text' : 'bg-accent-light text-accent-text'}`}>{TYPE_LABELS[r.type]}</span></td>
                    <td className="px-4 py-3 min-w-0">{r.member?.name ?? <span className="text-muted italic">Anonymous</span>}</td>
                    <td className="px-4 py-3 text-right font-medium text-ink">{Number(r.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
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
