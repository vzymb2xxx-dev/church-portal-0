import { useState, useEffect, useCallback, useRef } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  fetchGivingRecords,
  createGivingRecord,
  updateGivingRecord,
  deleteGivingRecord,
  fetchEvent,
  type GivingRecord,
  type GivingRecordPayload,
  type Member,
  type Event as ApiEvent,
} from '../lib/api'
import { useConfirm, useToast, useUndoToast, ErrorBanner, FieldError, parseValidationErrors, MemberTableSkeleton, EmptyState, FormModal, SearchableSelect, SortHeader, fmtDate } from '../lib/ui'
import { Plus, Pencil, Trash2, Search, HandCoins, X, CalendarDays } from 'lucide-react'

const GIVING_TYPES = ['tithe', 'offering', 'pledge', 'donation', 'others'] as const
type GivingType = typeof GIVING_TYPES[number]

const TYPE_LABELS: Record<GivingType, string> = {
  tithe: 'Tithe',
  offering: 'Offering',
  pledge: 'Pledge',
  donation: 'Donation',
  others: 'Others',
}

const TYPE_COLORS: Record<GivingType, { bg: string; text: string; hover: string }> = {
  tithe: { bg: 'bg-primary-light', text: 'text-primary-text', hover: 'hover:text-primary-hover' },
  offering: { bg: 'bg-accent-light', text: 'text-accent-text', hover: 'hover:text-accent-hover' },
  pledge: { bg: 'bg-growth-3', text: 'text-growth-3-text', hover: 'hover:text-growth-3-text' },
  donation: { bg: 'bg-growth-2', text: 'text-growth-2-text', hover: 'hover:text-growth-2-text' },
  others: { bg: 'bg-surface', text: 'text-muted', hover: 'hover:text-ink' },
}

// ponytail: church giving happens on Sundays — just Today + Last Sunday covers the real need
function lastSunday(): string {
  const d = new Date()
  d.setDate(d.getDate() - d.getDay()) // Sunday of current week (or today if already Sunday)
  return d.toISOString().slice(0, 10)
}

type SortKey = 'given_at' | 'type' | 'member' | 'amount'
type SortDir = 'asc' | 'desc'

function GivingForm({ record, members, events, token, onSave, onCancel, saving, onDirtyChange, initialDate }: {
  record?: GivingRecord | null
  members: Member[]
  events: ApiEvent[]
  token: string
  onSave: (payloads: GivingRecordPayload[]) => Promise<void>
  onCancel: () => void
  saving: boolean
  onDirtyChange?: (dirty: boolean) => void
  initialDate?: string | null
}) {
  const [titheAmount, setTitheAmount] = useState(record?.type === 'tithe' ? String(record.amount) : '')
  const [offeringAmount, setOfferingAmount] = useState(record?.type === 'offering' ? String(record.amount) : '')
  const [otherType, setOtherType] = useState<GivingType | ''>(record?.type && record.type !== 'tithe' && record.type !== 'offering' ? record.type : '')
  const [otherAmount, setOtherAmount] = useState(record?.type && record.type !== 'tithe' && record.type !== 'offering' ? String(record.amount) : '')
  const [memberId, setMemberId] = useState(record?.member_id ?? null as number | null)
  const [eventId, setEventId] = useState<number | null>(record?.event_id ?? null)
  const [givenAt, setGivenAt] = useState(record?.given_at ?? initialDate ?? new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState(record?.notes ?? '')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [attendeeIds, setAttendeeIds] = useState<Set<number> | null>(null)
  const attendeeAbortRef = useRef<AbortController | null>(null)
  const initialRef = useRef(JSON.stringify({ titheAmount, offeringAmount, otherType, otherAmount, memberId, eventId, givenAt, notes }))

  // ponytail: event selected → lock date to event date; cleared → free date again
  useEffect(() => {
    if (eventId) {
      const ev = events.find(e => e.id === eventId)
      if (ev) setGivenAt(ev.date)
    }
  }, [eventId, events])

  // ponytail: event selected → fetch attendees, filter member dropdown; cleared → show all
  useEffect(() => {
    attendeeAbortRef.current?.abort()
    if (eventId) {
      const ac = new AbortController()
      attendeeAbortRef.current = ac
      fetchEvent(token, eventId).then(d => { if (!ac.signal.aborted) setAttendeeIds(new Set(d.attendees.map(a => a.id))) }).catch(() => { if (!ac.signal.aborted) setAttendeeIds(null) })
    } else {
      setAttendeeIds(null)
    }
    return () => attendeeAbortRef.current?.abort()
  }, [eventId, token])

  const filteredMembers = attendeeIds ? members.filter(m => attendeeIds.has(m.id)) : members

  useEffect(() => {
    onDirtyChange?.(JSON.stringify({ titheAmount, offeringAmount, otherType, otherAmount, memberId, eventId, givenAt, notes }) !== initialRef.current)
  }, [titheAmount, offeringAmount, otherType, otherAmount, memberId, eventId, givenAt, notes, onDirtyChange])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFieldErrors({})
    const t = Number(titheAmount)
    const o = Number(offeringAmount)
    const oa = Number(otherAmount)
    if (!t && !o && !oa) { setFieldErrors({ _form: 'Enter at least one amount.' }); return }
    if (t < 0 || o < 0 || oa < 0) { setFieldErrors({ _form: 'Amounts must be positive.' }); return }
    if (otherType && !oa) { setFieldErrors({ _form: 'Select a type and enter its amount.' }); return }
    if (oa && !otherType) { setFieldErrors({ _form: 'Select a type for the amount.' }); return }
    try {
      const payloads: GivingRecordPayload[] = []
      if (t > 0) payloads.push({ member_id: memberId, event_id: eventId, type: 'tithe', amount: t, given_at: givenAt, notes: notes || null })
      if (o > 0) payloads.push({ member_id: memberId, event_id: eventId, type: 'offering', amount: o, given_at: givenAt, notes: notes || null })
      if (otherType && oa > 0) payloads.push({ member_id: memberId, event_id: eventId, type: otherType, amount: oa, given_at: givenAt, notes: notes || null })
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
        <div>
          <label htmlFor="giving-other-type" className="mb-1 block text-sm font-medium text-ink">Other type</label>
          <select id="giving-other-type" value={otherType} onChange={(e) => setOtherType(e.target.value as GivingType | '')} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
            <option value="">— none —</option>
            {GIVING_TYPES.filter(t => t !== 'tithe' && t !== 'offering').map(t => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="giving-other-amount" className="mb-1 block text-sm font-medium text-ink">Amount</label>
          <input id="giving-other-amount" type="number" step="0.01" min="0" placeholder="0.00" value={otherAmount} onChange={(e) => setOtherAmount(e.target.value)} disabled={!otherType} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring disabled:opacity-40" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SearchableSelect items={filteredMembers.map(m => ({ id: m.id, name: m.name }))} value={memberId} onChange={setMemberId} label="Member" inputId="giving-member" />
        {attendeeIds && filteredMembers.length === 0 && <p className="mt-1 text-xs text-muted">No attendees yet — mark attendance in Events first</p>}
        {attendeeIds && filteredMembers.length > 0 && <p className="mt-1 text-xs text-muted">Attendees only</p>}
        <SearchableSelect items={events.map(e => ({ id: e.id, name: `${e.name} (${fmtDate(e.date)})` }))} value={eventId} onChange={(id) => setEventId(id)} label="Event (optional)" inputId="giving-event" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="giving-date" className="mb-1 block text-sm font-medium text-ink">Date</label>
          <input id="giving-date" type="date" value={givenAt} onChange={(e) => setGivenAt(e.target.value)} readOnly={eventId !== null} aria-describedby={fieldErrors.given_at ? 'giving-date-error' : undefined} className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${fieldErrors.given_at ? 'border-error' : 'border-input-border'} ${eventId !== null ? 'opacity-60 cursor-not-allowed' : ''}`} required />
          {eventId !== null && <p className="mt-1 text-xs text-muted">Locked to event date</p>}
          <div className="mt-1.5 flex gap-1.5">
            <button type="button" onClick={() => setGivenAt(new Date().toISOString().slice(0, 10))} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium transition ${givenAt === new Date().toISOString().slice(0, 10) ? 'bg-primary-light text-primary-text ring-1 ring-primary' : 'bg-surface text-muted hover:text-ink'}`}><CalendarDays size={12} strokeWidth={1.5} />Today</button>
            <button type="button" onClick={() => setGivenAt(lastSunday())} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium transition ${givenAt === lastSunday() ? 'bg-primary-light text-primary-text ring-1 ring-primary' : 'bg-surface text-muted hover:text-ink'}`}><CalendarDays size={12} strokeWidth={1.5} />Last Sunday</button>
          </div>
          <FieldError message={fieldErrors.given_at} id="giving-date-error" />
        </div>
      </div>
      <div>
        <label htmlFor="giving-notes" className="mb-1 block text-sm font-medium text-ink">Notes</label>
        <textarea id="giving-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">{record ? 'Cancel' : 'Done'}</button>
        <button type="submit" disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">{saving ? 'Saving…' : record ? 'Update' : 'Save & Next'}</button>
      </div>
    </form>
  )
}

function GivingDetailModal({ record, onClose, onEdit }: { record: GivingRecord; onClose: () => void; onEdit: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  function handleClose() {
    dialogRef.current?.close()
    onClose()
  }

  function handleEdit() {
    dialogRef.current?.close()
    onEdit()
  }

  return (
    <dialog ref={dialogRef} onClose={handleClose} aria-label="Giving details" className="rounded-xl border border-surface-border bg-bg p-0 shadow-card backdrop:bg-ink/30 max-w-[480px] w-full m-auto">
      <div className="px-6 py-5">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-ink">Giving Details</h2>
            <p className="text-xs text-muted mt-0.5">{fmtDate(record.given_at)}</p>
          </div>
          <button onClick={handleClose} className="rounded-lg p-1.5 text-muted hover:text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label="Close"><X size={20} strokeWidth={1.5} /></button>
        </div>

        <div className="space-y-4">
          <div className="flex justify-between items-baseline border-b border-surface-divider pb-3">
            <span className="text-sm text-muted">Amount</span>
            <span className="text-2xl font-bold text-ink">${fmtAmt(Number(record.amount))}</span>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-muted mb-0.5">Type</p>
              <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_COLORS[record.type as GivingType].bg} ${TYPE_COLORS[record.type as GivingType].text}`}>{TYPE_LABELS[record.type as GivingType]}</span>
            </div>
            <div>
              <p className="text-xs text-muted mb-0.5">Giver</p>
              <span className="font-medium text-ink">{record.member?.name ?? <span className="text-muted italic">Anonymous</span>}</span>
            </div>
          </div>

          {record.event && (
            <div className="text-sm">
              <p className="text-xs text-muted mb-0.5">Associated Event</p>
              <p className="font-medium text-ink">{record.event.name}</p>
            </div>
          )}

          {record.notes && (
            <div className="text-sm">
              <p className="text-xs text-muted mb-1 font-medium">Notes</p>
              <div className="rounded-lg border border-surface-border bg-surface p-3 text-ink text-sm whitespace-pre-wrap leading-relaxed">
                {record.notes}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-5 pt-4 border-t border-surface-divider flex justify-end gap-2">
          <button onClick={handleClose} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
            Close
          </button>
          <button onClick={handleEdit} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
            <Pencil size={14} strokeWidth={1.5} />Edit Record
          </button>
        </div>
      </div>
    </dialog>
  )
}

const fmtAmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2 })

export function GivingPage() {
  const { token, members, events } = useOutletContext<{ token: string; members: Member[]; events: ApiEvent[] }>()
  const [records, setRecords] = useState<GivingRecord[]>([])
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<GivingRecord | null>(null)
  const [detailRecord, setDetailRecord] = useState<GivingRecord | null>(null)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formDirty, setFormDirty] = useState(false)
  const [formKey, setFormKey] = useState(0)
  const [sessionDate, setSessionDate] = useState<string | null>(null)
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
        setShowForm(false)
        setEditing(null)
      } else {
        for (const p of payloads) await createGivingRecord(token, p)
        toast(`${payloads.length === 1 ? 'Record' : 'Records'} added`)
        // ponytail: session mode — remount form with fresh fields, keep date for same-Sunday flow
        setSessionDate(payloads[0].given_at)
        setFormKey(prev => prev + 1)
      }
      load()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    const record = records.find((r) => r.id === id)
    const label = record ? `${TYPE_LABELS[record.type as GivingType]} — ${record.member?.name ?? 'Anonymous'}` : 'this record'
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
          {activeFilters && <span className="text-xs text-muted" aria-label="Total reflects filtered results only">(filtered)</span>}
        </div>
      )}

      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      <div className="flex flex-wrap gap-2">
        <div className="min-w-0 flex-1 relative">
          <label htmlFor="giving-search" className="sr-only">Search records</label>
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input id="giving-search" type="search" placeholder="Search by member name…" value={search} onChange={(e) => setSearch(e.target.value)} className={`w-full rounded-lg border bg-bg pl-9 pr-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${search ? 'border-primary' : 'border-input-border'}`} />
        </div>
        <div>
          <label htmlFor="giving-filter-type" className="sr-only">Filter by type</label>
          <select id="giving-filter-type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} aria-label={`Filter by type — currently: ${typeFilter ? TYPE_LABELS[typeFilter as GivingType] : 'all types'}`} className={`rounded-lg border bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${typeFilter ? 'border-primary' : 'border-input-border'}`}>
            <option value="">All types</option>
            {GIVING_TYPES.map(t => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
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
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_COLORS[typeFilter as GivingType].bg} ${TYPE_COLORS[typeFilter as GivingType].text}`}>
                {TYPE_LABELS[typeFilter as GivingType]}
                <button onClick={() => setTypeFilter('')} className={`${TYPE_COLORS[typeFilter as GivingType].hover} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded`} aria-label="Clear type filter"><X size={12} strokeWidth={1.5} /></button>
              </span>
            )}
          </div>
          <button onClick={clearFilters} className="text-xs text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded underline">Clear all</button>
        </div>
      )}

      {showForm && (
        <FormModal title={editing ? 'Edit Record' : 'New Giving Record'} onClose={() => { setShowForm(false); setEditing(null); setFormDirty(false); setSessionDate(null) }} dirty={formDirty}>
          <GivingForm key={formKey} record={editing} members={members} events={events} token={token} onSave={handleSave} onCancel={() => { setShowForm(false); setEditing(null); setFormDirty(false); setSessionDate(null) }} saving={saving} onDirtyChange={setFormDirty} initialDate={sessionDate} />
        </FormModal>
      )}

      {detailRecord && (
        <GivingDetailModal 
          record={detailRecord} 
          onClose={() => setDetailRecord(null)} 
          onEdit={() => {
            setEditing(detailRecord)
            setShowForm(true)
          }}
        />
      )}

      {loading ? (
        <MemberTableSkeleton />
      ) : records.length === 0 && !activeFilters ? (
        <EmptyState title="No giving records yet" description="Start tracking tithes and offerings to monitor church stewardship." actionLabel="Add Record" onAction={() => { setEditing(null); setShowForm(true) }} />
      ) : records.length === 0 ? (
        <EmptyState title="No records match your search" description="Try a different search or clear filters." actionLabel="Clear all" onAction={clearFilters} />
      ) : (
        <>
          {/* Mobile card list */}
          <div className="space-y-3 sm:hidden">
            {visibleRecords.map((r) => (
              <div key={r.id} onClick={() => setDetailRecord(r)} className="rounded-xl border border-surface-border bg-bg p-4 shadow-card cursor-pointer hover:bg-surface-hover transition-colors group">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink group-hover:text-primary transition-colors">{r.member?.name ?? <span className="text-muted italic">Anonymous</span>}</p>
                    <p className="text-xs text-muted">{fmtDate(r.given_at)}</p>
                  </div>
                  <div className="flex gap-1 shrink-0" onClick={(evt) => evt.stopPropagation()}>
                    <button onClick={() => { setEditing(r); setShowForm(true) }} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Pencil size={14} strokeWidth={1.5} />Edit</button>
                    <button onClick={() => handleDelete(r.id)} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_COLORS[r.type as GivingType].bg} ${TYPE_COLORS[r.type as GivingType].text}`}>{TYPE_LABELS[r.type as GivingType]}</span>
                  <span className="text-sm font-semibold text-ink">${fmtAmt(Number(r.amount))}</span>
                </div>
              </div>
            ))}
            {hasMore && (
              <button onClick={() => setShowCount(prev => prev + 50)} className="w-full rounded-lg border border-surface-border px-4 py-2 text-sm text-muted hover:text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]">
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
                  <tr 
                    key={r.id}
                    onClick={() => setDetailRecord(r)}
                    className="group cursor-pointer hover:bg-surface-hover transition-colors"
                  >
                    <td className="px-4 py-3 text-ink">{fmtDate(r.given_at)}</td>
                    <td className="px-4 py-3"><span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_COLORS[r.type as GivingType].bg} ${TYPE_COLORS[r.type as GivingType].text}`}>{TYPE_LABELS[r.type as GivingType]}</span></td>
                    <td className="px-4 py-3 min-w-0">
                      <span className="text-sm font-medium text-ink group-hover:text-primary transition-colors">
                        {r.member?.name ?? <span className="text-muted italic">Anonymous</span>}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-ink">${fmtAmt(Number(r.amount))}</td>
                    <td className="px-4 py-3 text-right space-x-2" onClick={(evt) => evt.stopPropagation()}>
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
