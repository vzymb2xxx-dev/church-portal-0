import { useState, useEffect, useCallback, useRef } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  fetchGivingRecords,
  createGivingRecord,
  updateGivingRecord,
  deleteGivingRecord,
  approveGivingRecord,
  rejectGivingRecord,
  fetchEvent,
  canViewGiving,
  type GivingRecord,
  type GivingRecordPayload,
  type GivingStatus,
  type Member,
  type Event as ApiEvent,
  type User,
} from '../lib/api'
import { useConfirm, useToast, useUndoToast, ErrorBanner, FieldError, parseValidationErrors, MemberTableSkeleton, EmptyState, FormModal, SearchableSelect, SortHeader, fmtDate, Table, TableHead, TableRow, TableCell, useCurrency, CURRENCY_OPTIONS, formatCurrency, type Currency } from '../lib/ui'
import { Plus, Pencil, Trash2, Search, HandCoins, X, CalendarDays, Check, XCircle, AlertTriangle } from 'lucide-react'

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

const STATUS_LABELS: Record<GivingStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
}

const STATUS_COLORS: Record<GivingStatus, { bg: string; text: string }> = {
  pending: { bg: 'bg-growth-2', text: 'text-growth-2-text' },
  approved: { bg: 'bg-growth-3', text: 'text-growth-3-text' },
  rejected: { bg: 'bg-error-light', text: 'text-error-text' },
}

// ponytail: church giving happens on Sundays — just Today + Last Sunday covers the real need
function lastSunday(): string {
  const d = new Date()
  d.setDate(d.getDate() - d.getDay()) // Sunday of current week (or today if already Sunday)
  return d.toISOString().slice(0, 10)
}

type SortKey = 'given_at' | 'type' | 'member' | 'amount'
type SortDir = 'asc' | 'desc'

// ── Shared context fields (member, event, date, notes) ──────────────────────
function GivingContextFields({ memberId, setMemberId, eventId, setEventId, givenAt, setGivenAt, notes, setNotes, attendeeIds, filteredMembers, events, fieldErrors }: {
  memberId: number | null
  setMemberId: (v: number | null) => void
  eventId: number | null
  setEventId: (v: number | null) => void
  givenAt: string
  setGivenAt: (v: string) => void
  notes: string
  setNotes: (v: string) => void
  attendeeIds: Set<number> | null
  filteredMembers: Member[]
  events: ApiEvent[]
  fieldErrors: Record<string, string>
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <SearchableSelect items={filteredMembers.map(m => ({ id: m.id, name: m.name }))} value={memberId} onChange={setMemberId} label="Member" inputId="giving-member" />
        <SearchableSelect items={events.map(e => ({ id: e.id, name: `${e.name} (${fmtDate(e.date)})` }))} value={eventId} onChange={setEventId} label="Event (optional)" inputId="giving-event" />
        {attendeeIds && filteredMembers.length === 0 && <p className="-mt-2 text-xs text-muted col-span-full">No attendees yet — mark attendance in Events first</p>}
        {attendeeIds && filteredMembers.length > 0 && <p className="-mt-2 text-xs text-muted col-span-full">Showing event attendees only</p>}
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
    </>
  )
}

// ── Add mode: line-item list, each row = one separate record ─────────────────
type LineItem = { id: number; type: GivingType; amount: string }
let _lid = 0
function newItem(type: GivingType = 'tithe'): LineItem { return { id: ++_lid, type, amount: '' } }

function GivingAddForm({ members, events, token, onSave, onCancel, saving, onDirtyChange, initialDate, initialEventId }: {
  members: Member[]
  events: ApiEvent[]
  token: string
  onSave: (payloads: GivingRecordPayload[]) => Promise<void>
  onCancel: () => void
  saving: boolean
  onDirtyChange?: (dirty: boolean) => void
  initialDate?: string | null
  initialEventId?: number | null
}) {
  const [items, setItems] = useState<LineItem[]>([newItem('tithe')])
  const [memberId, setMemberId] = useState<number | null>(null)
  const [eventId, setEventId] = useState<number | null>(initialEventId ?? null)
  const [givenAt, setGivenAt] = useState(initialDate ?? new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [attendeeIds, setAttendeeIds] = useState<Set<number> | null>(null)
  const attendeeAbortRef = useRef<AbortController | null>(null)

  const { currency } = useCurrency()
  const [formCurrency, setFormCurrency] = useState<Currency>(currency)

  useEffect(() => {
    if (eventId) {
      const ev = events.find(e => e.id === eventId)
      if (ev) setGivenAt(ev.date)
    }
  }, [eventId, events])

  useEffect(() => {
    attendeeAbortRef.current?.abort()
    if (eventId) {
      const ac = new AbortController()
      attendeeAbortRef.current = ac
      fetchEvent(token, eventId).then(d => { if (!ac.signal.aborted) setAttendeeIds(new Set(d.attendees.map(a => a.id))) }).catch(() => { if (!ac.signal.aborted) setAttendeeIds(null) })
    } else { setAttendeeIds(null) }
    return () => attendeeAbortRef.current?.abort()
  }, [eventId, token])

  const filteredMembers = attendeeIds ? members.filter(m => attendeeIds.has(m.id)) : members

  useEffect(() => {
    const dirty = items.some(i => i.amount !== '') || memberId !== null || eventId !== null || notes !== ''
    onDirtyChange?.(dirty)
  }, [items, memberId, eventId, notes, onDirtyChange])

  function updateItem(id: number, patch: Partial<LineItem>) {
    setItems(prev => prev.map(i => i.id === id ? { ...i, ...patch } : i))
  }

  function removeItem(id: number) {
    setItems(prev => prev.length > 1 ? prev.filter(i => i.id !== id) : prev)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFieldErrors({})
    const valid = items.filter(i => Number(i.amount) > 0)
    if (valid.length === 0) { setFieldErrors({ _form: 'Add at least one amount.' }); return }
    const negative = valid.find(i => Number(i.amount) < 0)
    if (negative) { setFieldErrors({ _form: 'Amounts must be positive.' }); return }
    try {
      const payloads: GivingRecordPayload[] = valid.map(i => ({
        member_id: memberId,
        event_id: eventId,
        type: i.type,
        amount: Number(i.amount),
        currency_iso: formCurrency,
        given_at: givenAt,
        notes: notes || null,
      }))
      await onSave(payloads)
    } catch (err) {
      setFieldErrors(parseValidationErrors(err))
    }
  }

  const totalPreview = items.reduce((s, i) => s + (Number(i.amount) || 0), 0)

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {fieldErrors._form && (
        <div role="alert" className="rounded-lg bg-error-light px-3 py-2 text-sm text-error-text">{fieldErrors._form}</div>
      )}

      {/* Line items */}
      <div>
        <p className="mb-2 text-sm font-medium text-ink">Giving entries <span className="text-xs font-normal text-muted">— each row saves as a separate record</span></p>
        <div className="space-y-2">
          {items.map((item, idx) => (
            <div key={item.id} className="flex items-center gap-2 rounded-xl border border-surface-border bg-surface px-3 py-2.5">
              <span className="text-xs font-medium text-muted w-4 shrink-0 text-center">{idx + 1}</span>
              <select
                value={item.type}
                onChange={(e) => updateItem(item.id, { type: e.target.value as GivingType })}
                aria-label={`Type for entry ${idx + 1}`}
                className="rounded-lg border border-input-border bg-bg px-2 py-1.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
              >
                {GIVING_TYPES.map(t => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
              </select>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={item.amount}
                onChange={(e) => updateItem(item.id, { amount: e.target.value })}
                aria-label={`Amount for entry ${idx + 1}`}
                className="min-w-0 flex-1 rounded-lg border border-input-border bg-bg px-3 py-1.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
              />
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                disabled={items.length === 1}
                aria-label={`Remove entry ${idx + 1}`}
                className="rounded p-1 text-muted hover:text-error-text disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
              >
                <X size={15} strokeWidth={1.5} />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setItems(prev => [...prev, newItem('offering')])}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded"
            >
              <Plus size={13} strokeWidth={2} />Add another entry
            </button>
            <select
              value={formCurrency}
              onChange={(e) => setFormCurrency(e.target.value as Currency)}
              aria-label="Currency for entries"
              className="rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring min-h-[44px]"
            >
              {CURRENCY_OPTIONS.map(c => <option key={c.id} value={c.id}>{c.id} {c.name}</option>)}
            </select>
          </div>
          {totalPreview > 0 && (
            <span className="text-xs font-medium text-muted">Total: <span className="text-ink font-semibold">{formatCurrency(totalPreview, formCurrency)}</span></span>
          )}
        </div>
      </div>

      <div className="border-t border-surface-divider pt-4">
        <GivingContextFields
          memberId={memberId} setMemberId={setMemberId}
          eventId={eventId} setEventId={setEventId}
          givenAt={givenAt} setGivenAt={setGivenAt}
          notes={notes} setNotes={setNotes}
          attendeeIds={attendeeIds}
          filteredMembers={filteredMembers}
          events={events}
          fieldErrors={fieldErrors}
        />
      </div>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">Done</button>
        <button type="submit" disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">{saving ? 'Saving…' : 'Save & Next'}</button>
      </div>
    </form>
  )
}

// ── Edit mode: single-record form, pre-filled from existing record ────────────
function GivingEditForm({ record, members, events, token, onSave, onCancel, saving, onDirtyChange }: {
  record: GivingRecord
  members: Member[]
  events: ApiEvent[]
  token: string
  onSave: (payloads: GivingRecordPayload[]) => Promise<void>
  onCancel: () => void
  saving: boolean
  onDirtyChange?: (dirty: boolean) => void
}) {
  const { currency } = useCurrency()
  const [type, setType] = useState<GivingType>(record.type as GivingType)
  const [amount, setAmount] = useState(() => String(Number(record.amount).toFixed(2)))
  const [formCurrency, setFormCurrency] = useState<Currency>((record.currency_iso || currency) as Currency)
  const [memberId, setMemberId] = useState<number | null>(record.member_id ?? null)
  const [eventId, setEventId] = useState<number | null>(record.event_id ?? null)
  const [givenAt, setGivenAt] = useState(record.given_at)
  const [notes, setNotes] = useState(record.notes ?? '')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [attendeeIds, setAttendeeIds] = useState<Set<number> | null>(null)
  const attendeeAbortRef = useRef<AbortController | null>(null)
  const initialRef = useRef(JSON.stringify({ type, amount: String(Number(record.amount).toFixed(2)), formCurrency, memberId, eventId, givenAt, notes }))

  useEffect(() => {
    if (eventId) {
      const ev = events.find(e => e.id === eventId)
      if (ev) setGivenAt(ev.date)
    }
  }, [eventId, events])

  useEffect(() => {
    attendeeAbortRef.current?.abort()
    if (eventId) {
      const ac = new AbortController()
      attendeeAbortRef.current = ac
      fetchEvent(token, eventId).then(d => { if (!ac.signal.aborted) setAttendeeIds(new Set(d.attendees.map(a => a.id))) }).catch(() => { if (!ac.signal.aborted) setAttendeeIds(null) })
    } else { setAttendeeIds(null) }
    return () => attendeeAbortRef.current?.abort()
  }, [eventId, token])

  const filteredMembers = attendeeIds ? members.filter(m => attendeeIds.has(m.id)) : members

  useEffect(() => {
    onDirtyChange?.(JSON.stringify({ type, amount, formCurrency, memberId, eventId, givenAt, notes }) !== initialRef.current)
  }, [type, amount, formCurrency, memberId, eventId, givenAt, notes, onDirtyChange])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFieldErrors({})
    const amt = Number(amount)
    if (!amt || amt <= 0) { setFieldErrors({ _form: 'Enter a valid amount.' }); return }
    try {
      await onSave([{ member_id: memberId, event_id: eventId, type, amount: amt, currency_iso: formCurrency, given_at: givenAt, notes: notes || null }])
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
          <label htmlFor="giving-edit-type" className="mb-1 block text-sm font-medium text-ink">Type</label>
          <select id="giving-edit-type" value={type} onChange={(e) => setType(e.target.value as GivingType)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
            {GIVING_TYPES.map(t => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="giving-edit-amount" className="mb-1 block text-sm font-medium text-ink">Amount</label>
          <div className="flex gap-2">
            <input id="giving-edit-amount" type="number" step="0.01" min="0" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} required className="min-w-0 flex-1 rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
            <select
              value={formCurrency}
              onChange={(e) => setFormCurrency(e.target.value as Currency)}
              aria-label="Currency"
              className="rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring min-h-[44px]"
            >
              {CURRENCY_OPTIONS.map(c => <option key={c.id} value={c.id}>{c.id}</option>)}
            </select>
          </div>
        </div>
      </div>
      <GivingContextFields
        memberId={memberId} setMemberId={setMemberId}
        eventId={eventId} setEventId={setEventId}
        givenAt={givenAt} setGivenAt={setGivenAt}
        notes={notes} setNotes={setNotes}
        attendeeIds={attendeeIds}
        filteredMembers={filteredMembers}
        events={events}
        fieldErrors={fieldErrors}
      />
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">Cancel</button>
        <button type="submit" disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">{saving ? 'Saving…' : 'Update Record'}</button>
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
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-ink">
                {Number(record.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-muted border border-surface-border">
                {record.currency_iso || 'USD'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-muted mb-0.5">Type</p>
              <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_COLORS[record.type as GivingType].bg} ${TYPE_COLORS[record.type as GivingType].text}`}>{TYPE_LABELS[record.type as GivingType]}</span>
            </div>
            <div>
              <p className="text-xs text-muted mb-0.5">Status</p>
              <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[record.status].bg} ${STATUS_COLORS[record.status].text}`}>{STATUS_LABELS[record.status]}</span>
            </div>
            <div>
              <p className="text-xs text-muted mb-0.5">Giver</p>
              <span className="font-medium text-ink">{record.member?.name ?? <span className="text-muted italic">Anonymous</span>}</span>
            </div>
          </div>

          {record.status === 'rejected' && record.rejection_reason && (
            <div className="text-sm">
              <p className="text-xs text-muted mb-1 font-medium">Rejection Reason</p>
              <div className="rounded-lg border border-error/20 bg-error-light p-3 text-error-text text-sm whitespace-pre-wrap leading-relaxed">
                {record.rejection_reason}
              </div>
            </div>
          )}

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

export function GivingPage() {
  const { token, members, events, user } = useOutletContext<{ token: string; members: Member[]; events: ApiEvent[]; user: User | null }>()
  const [records, setRecords] = useState<GivingRecord[]>([])
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<GivingRecord | null>(null)
  const [detailRecord, setDetailRecord] = useState<GivingRecord | null>(null)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formDirty, setFormDirty] = useState(false)
  const [formKey, setFormKey] = useState(0)
  const [sessionDate, setSessionDate] = useState<string | null>(null)
  const [sessionEventId, setSessionEventId] = useState<number | null>(null)
  const [showCount, setShowCount] = useState(50)
  const [sortKey, setSortKey] = useState<SortKey>('given_at')
  const [sortDir, setSortDir] = useState<SortDir>('desc')
  const [rejectingId, setRejectingId] = useState<number | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [pendingCount, setPendingCount] = useState(0)
  const { confirm, dialog } = useConfirm()
  const { toast, toastElements } = useToast()
  const { showUndo, undoToastElement } = useUndoToast()
  const { currency: activeCurrency } = useCurrency()

  const isApprover = canViewGiving(user)

  const load = useCallback(() => {
    const params: Record<string, string> = {}
    if (debouncedSearch) params.search = debouncedSearch
    if (typeFilter) params.type = typeFilter
    if (statusFilter) params.status = statusFilter
    setLoading(true)
    setError('')
    fetchGivingRecords(token, params)
      .then(r => setRecords(r.data))
      .catch((err) => { setError(err instanceof Error ? err.message : 'Failed to load records'); setRecords([]) })
      .finally(() => setLoading(false))
  }, [token, debouncedSearch, typeFilter, statusFilter])

  useEffect(() => { load() }, [load])

  // ponytail: setInterval polling for pending count — no TanStack Query needed for 1 endpoint
  useEffect(() => {
    if (!isApprover) return
    const fetchPending = () => fetchGivingRecords(token, { status: 'pending' })
      .then(r => setPendingCount(r.data.length))
      .catch(() => {})
    fetchPending()
    const id = setInterval(fetchPending, 30_000)
    return () => clearInterval(id)
  }, [token, isApprover])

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

  // ponytail: amounts are stored as-entered per currency_iso — group totals by ISO
  // to avoid summing across different currencies into a meaningless number.
  const totalsByCurrency = records.reduce<Record<string, number>>((acc, r) => {
    const iso = r.currency_iso || 'USD'
    acc[iso] = (acc[iso] || 0) + Number(r.amount)
    return acc
  }, {})
  const isoKeys = Object.keys(totalsByCurrency)
  const isMixedCurrency = isoKeys.length > 1
  const activeFilters = typeFilter || debouncedSearch || statusFilter

  // Auto-load more on window scroll
  useEffect(() => {
    if (!hasMore) return
    function onScroll() {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 100) {
        setShowCount(prev => prev + 50)
      }
    }
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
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
        setSessionEventId(payloads[0].event_id ?? null)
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
    setStatusFilter('')
  }

  async function handleApprove(id: number) {
    try {
      await approveGivingRecord(token, id)
      toast('Record approved')
      setPendingCount(c => Math.max(0, c - 1))
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve record')
    }
  }

  async function handleReject() {
    if (!rejectingId || !rejectReason.trim()) return
    try {
      await rejectGivingRecord(token, rejectingId, rejectReason.trim())
      toast('Record rejected')
      setPendingCount(c => Math.max(0, c - 1))
      setRejectingId(null)
      setRejectReason('')
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject record')
    }
  }

  return (
    <div className="space-y-4">
      {dialog}
      {toastElements}
      {undoToastElement}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold text-ink">Giving</h1>
          {isApprover && pendingCount > 0 && (
            <button onClick={() => setStatusFilter('pending')} className="inline-flex items-center gap-1 rounded-full bg-growth-2 px-2.5 py-0.5 text-xs font-medium text-growth-2-text hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label={`${pendingCount} pending records awaiting approval`}>
              {pendingCount} pending
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => { setEditing(null); setShowForm(true) }} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Plus size={18} strokeWidth={1.5} />Add Record</button>
        </div>
      </div>

      {!loading && records.length > 0 && (
        <div className="rounded-xl border border-surface-border bg-primary-light px-4 py-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          <HandCoins size={18} strokeWidth={1.5} className="text-primary-text shrink-0" />
          {isMixedCurrency ? (
            // ponytail: mixed currencies — show each subtotal separately to avoid misleading sums
            <span className="text-sm font-medium text-primary-text">
              {isoKeys.map((iso, i) => (
                <span key={iso}>
                  {i > 0 && <span className="mx-1 text-primary-text/50">·</span>}
                  <span className="font-semibold">{totalsByCurrency[iso].toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  <span className="ml-0.5 text-xs opacity-70">{iso}</span>
                </span>
              ))}
            </span>
          ) : (
            <span className="text-sm font-medium text-primary-text">
              <span className="font-semibold">{(totalsByCurrency[isoKeys[0]] ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              <span className="ml-1 text-xs opacity-70">{isoKeys[0] ?? activeCurrency}</span>
            </span>
          )}
          {activeFilters && <span className="text-xs text-primary-text/60">(filtered)</span>}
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
        <div>
          <label htmlFor="giving-filter-status" className="sr-only">Filter by status</label>
          <select id="giving-filter-status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label={`Filter by status — currently: ${statusFilter ? STATUS_LABELS[statusFilter as GivingStatus] : 'all statuses'}`} className={`rounded-lg border bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${statusFilter ? 'border-primary' : 'border-input-border'}`}>
            <option value="">All statuses</option>
            {(Object.keys(STATUS_LABELS) as GivingStatus[]).map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select>
        </div>
      </div>

      {(debouncedSearch || typeFilter || statusFilter) && records.length > 0 && (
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
            {statusFilter && (
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[statusFilter as GivingStatus].bg} ${STATUS_COLORS[statusFilter as GivingStatus].text}`}>
                {STATUS_LABELS[statusFilter as GivingStatus]}
                <button onClick={() => setStatusFilter('')} className="hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded" aria-label="Clear status filter"><X size={12} strokeWidth={1.5} /></button>
              </span>
            )}
          </div>
          <button onClick={clearFilters} className="text-xs text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded underline">Clear all</button>
        </div>
      )}

      {showForm && (
        <FormModal title={editing ? 'Edit Record' : 'New Giving Record'} onClose={() => { setShowForm(false); setEditing(null); setFormDirty(false); setSessionDate(null); setSessionEventId(null) }} dirty={formDirty}>
          {editing ? (
            <GivingEditForm key={editing.id} record={editing} members={members} events={events} token={token} onSave={handleSave} onCancel={() => { setShowForm(false); setEditing(null); setFormDirty(false) }} saving={saving} onDirtyChange={setFormDirty} />
          ) : (
            <GivingAddForm key={formKey} members={members} events={events} token={token} onSave={handleSave} onCancel={() => { setShowForm(false); setFormDirty(false); setSessionDate(null); setSessionEventId(null) }} saving={saving} onDirtyChange={setFormDirty} initialDate={sessionDate} initialEventId={sessionEventId} />
          )}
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

      {rejectingId !== null && (
        <FormModal title="Reject Record" onClose={() => { setRejectingId(null); setRejectReason('') }} dirty={rejectReason !== ''}>
          <div className="space-y-4">
            <div>
              <label htmlFor="reject-reason" className="mb-1 block text-sm font-medium text-ink">Reason <span className="text-error-text">*</span></label>
              <textarea id="reject-reason" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={3} autoFocus className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" placeholder="e.g. Duplicate entry, incorrect amount…" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => { setRejectingId(null); setRejectReason('') }} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Cancel</button>
              <button type="button" onClick={handleReject} disabled={!rejectReason.trim()} className="rounded-lg bg-error px-4 py-2 text-sm font-medium text-bg hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">Reject Record</button>
            </div>
          </div>
        </FormModal>
      )}

      {loading ? (
        <div className="overflow-x-auto rounded-xl border border-surface-border bg-bg shadow-card"><MemberTableSkeleton /></div>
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
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-ink group-hover:text-primary transition-colors">{r.member?.name ?? <span className="text-muted italic">Anonymous</span>}</p>
                      {r.status !== 'approved' && (
                        <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${STATUS_COLORS[r.status].bg} ${STATUS_COLORS[r.status].text}`}>{STATUS_LABELS[r.status]}</span>
                      )}
                    </div>
                    <p className="text-xs text-muted">{fmtDate(r.given_at)}</p>
                    {r.status === 'rejected' && r.rejection_reason && (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs text-error-text">
                        <AlertTriangle size={14} strokeWidth={1.5} aria-hidden="true" />
                        {r.rejection_reason}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-1 shrink-0" onClick={(evt) => evt.stopPropagation()}>
                    {isApprover && r.status === 'pending' && (
                      <>
                        <button onClick={() => handleApprove(r.id)} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-growth-3-text hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Check size={14} strokeWidth={1.5} />Approve</button>
                        <button onClick={() => setRejectingId(r.id)} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><XCircle size={14} strokeWidth={1.5} />Reject</button>
                      </>
                    )}
                    <button onClick={() => { setEditing(r); setShowForm(true) }} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Pencil size={14} strokeWidth={1.5} />Edit</button>
                    <button onClick={() => handleDelete(r.id)} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_COLORS[r.type as GivingType].bg} ${TYPE_COLORS[r.type as GivingType].text}`}>{TYPE_LABELS[r.type as GivingType]}</span>
                  <span className="text-sm font-semibold text-ink">{r.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  <span className="rounded-full bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-muted border border-surface-border">{r.currency_iso || 'USD'}</span>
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
          <Table>
            <TableHead>
              <tr>
                <SortHeader label="Date" sortBy="given_at" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                <SortHeader label="Type" sortBy="type" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                <SortHeader label="Member" sortBy="member" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                <SortHeader label="Amount" sortBy="amount" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-muted">Status</th>
                <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-muted">Actions</th>
              </tr>
            </TableHead>
            <tbody className="divide-y divide-surface-divider">
              {visibleRecords.map((r) => (
                <TableRow
                  key={r.id}
                  clickable
                  onClick={() => setDetailRecord(r)}
                >
                  <TableCell className="text-ink">{fmtDate(r.given_at)}</TableCell>
                  <TableCell><span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_COLORS[r.type as GivingType].bg} ${TYPE_COLORS[r.type as GivingType].text}`}>{TYPE_LABELS[r.type as GivingType]}</span></TableCell>
                  <TableCell truncate>
                    <span className="text-sm font-medium text-ink group-hover:text-primary transition-colors">
                      {r.member?.name ?? <span className="text-muted italic">Anonymous</span>}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="font-medium text-ink">{r.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                    <span className="ml-1.5 rounded-full bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-muted border border-surface-border align-middle">{r.currency_iso || 'USD'}</span>
                  </TableCell>
                  <TableCell>
                    {r.status === 'approved' ? (
                      <span className="text-xs text-muted">—</span>
                    ) : (
                      <div>
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[r.status].bg} ${STATUS_COLORS[r.status].text}`}>{STATUS_LABELS[r.status]}</span>
                        {r.status === 'rejected' && r.rejection_reason && (
                          <p className="mt-1 inline-flex max-w-[200px] items-center gap-1 truncate text-xs text-error-text" title={r.rejection_reason}>
                            <AlertTriangle size={14} strokeWidth={1.5} aria-hidden="true" />
                            {r.rejection_reason}
                          </p>
                        )}
                      </div>
                    )}
                  </TableCell>
                  <td className="px-4 py-3 text-right space-x-2" onClick={(evt) => evt.stopPropagation()}>
                    {isApprover && r.status === 'pending' && (
                      <>
                        <button onClick={() => handleApprove(r.id)} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-growth-3-text hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Check size={14} strokeWidth={1.5} />Approve</button>
                        <button onClick={() => setRejectingId(r.id)} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><XCircle size={14} strokeWidth={1.5} />Reject</button>
                      </>
                    )}
                    <button onClick={() => { setEditing(r); setShowForm(true) }} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Pencil size={14} strokeWidth={1.5} />Edit</button>
                    <button onClick={() => handleDelete(r.id)} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
                  </td>
                </TableRow>
              ))}
            </tbody>
          </Table>
        </>
      )}
    </div>
  )
}
