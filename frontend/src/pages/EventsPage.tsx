import { useState, useEffect, useCallback, useRef } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  fetchEvents,
  fetchEvent,
  createEvent,
  updateEvent,
  deleteEvent,
  syncAttendance,
  fetchAbsentMembers,
  type AbsentMembersReport,
  type Event,
  type EventDetail,
  type EventPayload,
  type Member,
} from '../lib/api'
import { useConfirm, useToast, useUndoToast, ErrorBanner, FieldError, parseValidationErrors, MemberTableSkeleton, EmptyState, FormModal, SortHeader, fmtDate, Table, TableHead, TableRow, TableCell, useCurrency } from '../lib/ui'
import { Plus, Pencil, Trash2, Search, CalendarDays, X, HandCoins, Users, UserCheck, Check } from 'lucide-react'

const EVENT_TYPES = ['worship', 'cell_group', 'encounter', 'outreach', 'retreat', 'prayer', 'seminar', 'other'] as const
type EventType = typeof EVENT_TYPES[number]

const TYPE_LABELS: Record<EventType, string> = {
  worship: 'Worship',
  cell_group: 'Cell Group',
  encounter: 'Encounter',
  outreach: 'Outreach',
  retreat: 'Retreat',
  prayer: 'Prayer',
  seminar: 'Seminar',
  other: 'Other',
}

const TYPE_COLORS: Record<EventType, { bg: string; text: string }> = {
  worship:    { bg: 'bg-event-worship',    text: 'text-event-worship-text' },
  cell_group: { bg: 'bg-event-cell-group', text: 'text-event-cell-group-text' },
  encounter:  { bg: 'bg-growth-3',         text: 'text-growth-3-text' },
  outreach:   { bg: 'bg-accent-light',      text: 'text-accent-text' },
  retreat:    { bg: 'bg-event-retreat',    text: 'text-event-retreat-text' },
  prayer:     { bg: 'bg-event-prayer',     text: 'text-event-prayer-text' },
  seminar:    { bg: 'bg-event-seminar',    text: 'text-event-seminar-text' },
  other:      { bg: 'bg-surface',          text: 'text-muted' },
}

type GivingType = 'tithe' | 'offering' | 'pledge' | 'donation' | 'others'
const GIVING_TYPE_COLORS: Record<GivingType, { bg: string; text: string }> = {
  tithe:    { bg: 'bg-primary-light', text: 'text-primary-text' },
  offering: { bg: 'bg-accent-light',  text: 'text-accent-text' },
  pledge:   { bg: 'bg-growth-3',      text: 'text-growth-3-text' },
  donation: { bg: 'bg-growth-2',      text: 'text-growth-2-text' },
  others:   { bg: 'bg-surface',       text: 'text-muted' },
}

type SortKey = 'date' | 'name' | 'type' | 'total_giving' | 'attendees_count'
type SortDir = 'asc' | 'desc'

function EventForm({ event, onSave, onCancel, saving, onDirtyChange }: {
  event?: Event | null
  onSave: (payload: EventPayload) => Promise<void>
  onCancel: () => void
  saving: boolean
  onDirtyChange?: (dirty: boolean) => void
}) {
  const [name, setName] = useState(event?.name ?? '')
  const [date, setDate] = useState(event?.date ?? new Date().toISOString().slice(0, 10))
  const [type, setType] = useState<EventType>(event?.type ?? 'worship')
  const [notes, setNotes] = useState(event?.notes ?? '')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const initialRef = useRef(JSON.stringify({ name, date, type, notes }))

  useEffect(() => {
    onDirtyChange?.(JSON.stringify({ name, date, type, notes }) !== initialRef.current)
  }, [name, date, type, notes, onDirtyChange])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFieldErrors({})
    if (!name.trim()) { setFieldErrors({ name: 'Name is required.' }); return }
    if (!date) { setFieldErrors({ date: 'Date is required.' }); return }
    try {
      await onSave({ name: name.trim(), date, type, notes: notes || null })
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
          <label htmlFor="event-name" className="mb-1 block text-sm font-medium text-ink">Name</label>
          <input id="event-name" type="text" maxLength={255} value={name} onChange={(e) => setName(e.target.value)} aria-describedby={fieldErrors.name ? 'event-name-error' : undefined} className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${fieldErrors.name ? 'border-error' : 'border-input-border'}`} required />
          <FieldError message={fieldErrors.name} id="event-name-error" />
        </div>
        <div>
          <label htmlFor="event-date" className="mb-1 block text-sm font-medium text-ink">Date</label>
          <input id="event-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-describedby={fieldErrors.date ? 'event-date-error' : undefined} className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${fieldErrors.date ? 'border-error' : 'border-input-border'}`} required />
          <div className="mt-1.5 flex gap-1.5">
            <button type="button" onClick={() => setDate(new Date().toISOString().slice(0, 10))} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium transition ${date === new Date().toISOString().slice(0, 10) ? 'bg-primary-light text-primary-text ring-1 ring-primary' : 'bg-surface text-muted hover:text-ink'}`}><CalendarDays size={12} strokeWidth={1.5} />Today</button>
          </div>
          <FieldError message={fieldErrors.date} id="event-date-error" />
        </div>
      </div>
      <div>
        <label htmlFor="event-type" className="mb-1 block text-sm font-medium text-ink">Type</label>
        <select id="event-type" value={type} onChange={(e) => setType(e.target.value as EventType)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
          {EVENT_TYPES.map(t => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="event-notes" className="mb-1 block text-sm font-medium text-ink">Notes</label>
        <textarea id="event-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">{event ? 'Cancel' : 'Done'}</button>
        <button type="submit" disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">{saving ? 'Savingâ€¦' : event ? 'Update' : 'Save'}</button>
      </div>
    </form>
  )
}

function EventDetailModal({ eventId, token, members, onClose, onError, onEdit, isGuest }: { eventId: number; token: string; members: Member[]; onClose: () => void; onError: (msg: string) => void; onEdit: () => void; isGuest: boolean }) {
  const [detail, setDetail] = useState<EventDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attendees, setAttendees] = useState<Pick<Member, 'id' | 'name'>[]>([])
  const [attendeesCount, setAttendeesCount] = useState(0)
  const [attendanceSearch, setAttendanceSearch] = useState('')
  const dialogRef = useRef<HTMLDialogElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const { format, currency } = useCurrency()

  useEffect(() => {
    abortRef.current?.abort()
    const ac = new AbortController()
    abortRef.current = ac
    dialogRef.current?.showModal()
    fetchEvent(token, eventId)
      .then(d => { if (!ac.signal.aborted) { setDetail(d); setAttendees(d.attendees); setAttendeesCount(d.attendees_count) } })
      .catch(err => { if (!ac.signal.aborted) setError(err instanceof Error ? err.message : 'Failed to load event') })
      .finally(() => { if (!ac.signal.aborted) setLoading(false) })
    return () => ac.abort()
  }, [token, eventId])

  function handleClose() {
    abortRef.current?.abort()
    dialogRef.current?.close()
    onClose()
  }

  function handleEdit() {
    abortRef.current?.abort()
    dialogRef.current?.close()
    onEdit()
  }

  // ponytail: optimistic attendance toggle â€” instant UI, rollback on failure
  async function toggleAttendance(memberId: number, attending: boolean) {
    const member = members.find(m => m.id === memberId)
    const prevAttendees = attendees
    const prevCount = attendeesCount

    if (attending && member) {
      setAttendees(prev => [...prev, { id: member.id, name: member.name }])
      setAttendeesCount(prev => prev + 1)
    } else {
      setAttendees(prev => prev.filter(a => a.id !== memberId))
      setAttendeesCount(prev => prev - 1)
    }

    try {
      const res = await syncAttendance(token, eventId, memberId, attending)
      setAttendees(res.attendees)
      setAttendeesCount(res.attendees_count)
    } catch {
      setAttendees(prevAttendees)
      setAttendeesCount(prevCount)
      onError('Could not update attendance')
    }
  }

  const attendedIds = new Set(attendees.map(a => a.id))
  const filteredMembers = attendanceSearch
    ? members.filter(m => m.name.toLowerCase().includes(attendanceSearch.toLowerCase()))
    : members

  return (
    <dialog ref={dialogRef} onClose={handleClose} aria-label="Event details" className="rounded-xl border border-surface-border bg-bg p-0 shadow-card backdrop:bg-ink/30 max-w-[560px] w-full m-auto">
      <div className="px-6 py-5">
        {loading ? (
          <div className="space-y-3 py-4">
            <div className="animate-pulse h-5 w-40 rounded bg-surface" />
            <div className="animate-pulse h-4 w-24 rounded bg-surface" />
          </div>
        ) : error ? (
          <ErrorBanner message={error} onDismiss={() => { handleClose() }} />
        ) : detail ? (
          <>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-ink truncate">{detail.name}</h2>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_COLORS[detail.type].bg} ${TYPE_COLORS[detail.type].text}`}>{TYPE_LABELS[detail.type]}</span>
                  <span className="text-sm text-muted">{fmtDate(detail.date)}</span>
                </div>
              </div>
              <button onClick={handleClose} className="rounded-lg p-1.5 text-muted hover:text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label="Close"><X size={20} strokeWidth={1.5} /></button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3 rounded-xl border border-surface-border bg-surface p-4 mb-4">
              <div className="text-center">
                <Users size={18} strokeWidth={1.5} className="mx-auto text-primary-text mb-1" />
                <p className="text-lg font-semibold text-ink">{attendeesCount}</p>
                <p className="text-xs text-muted">Attendees</p>
              </div>
              <div className="text-center">
                <HandCoins size={18} strokeWidth={1.5} className="mx-auto text-primary-text mb-1" />
                <p className="text-lg font-semibold text-ink">{detail.giving_totals === null ? '-' : Object.entries(detail.giving_totals).map(([iso, amt]) => iso === currency ? format(amt) : `${amt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${iso}`).join(' · ')}</p>
                <p className="text-xs text-muted">Total giving</p>
              </div>
              <div className="text-center">
                <UserCheck size={18} strokeWidth={1.5} className="mx-auto text-primary-text mb-1" />
                <p className="text-lg font-semibold text-ink">{detail.givers_count ?? '-'}</p>
                <p className="text-xs text-muted">Givers</p>
              </div>
            </div>

            {detail.notes && (
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-ink mb-1">Notes</h3>
                <p className="text-sm text-ink whitespace-pre-wrap">{detail.notes}</p>
              </div>
            )}

            {/* Attendance toggles */}
            <div className="mb-4">
              <h3 className="text-sm font-semibold text-ink mb-2">Attendance</h3>
              {members.length > 8 && (
                <div className="mb-2 relative">
                  <label htmlFor="attendance-search" className="sr-only">Search members</label>
                  <Search size={14} strokeWidth={1.5} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
                  <input id="attendance-search" type="search" placeholder="Find a memberâ€¦" value={attendanceSearch} onChange={(e) => setAttendanceSearch(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg pl-8 pr-3 py-1.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
                </div>
              )}
              <div className="max-h-[12rem] overflow-y-auto rounded-xl border border-surface-border" role="group" aria-label="Attendance toggles">
                {filteredMembers.length === 0 ? (
                  <p className="px-3 py-4 text-sm text-muted text-center">{members.length === 0 ? 'No members to mark' : attendanceSearch ? 'No members match your search' : 'No members to mark'}</p>
                ) : filteredMembers.map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleAttendance(m.id, !attendedIds.has(m.id))}
                    aria-pressed={attendedIds.has(m.id)}
                    aria-label={`${m.name} â€” ${attendedIds.has(m.id) ? 'attending' : 'not attending'}`}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${attendedIds.has(m.id) ? 'bg-primary-light text-primary-text font-medium' : 'text-ink'}`}
                  >
                    <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition ${attendedIds.has(m.id) ? 'border-primary bg-primary' : 'border-input-border'}`}>
                      {attendedIds.has(m.id) && <Check size={10} strokeWidth={2.5} className="text-bg" />}
                    </span>
                    <span className="min-w-0 truncate">{m.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Giving records */}
            {detail.giving_records.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-ink mb-2">Giving records</h3>
                <div className="rounded-xl border border-surface-border">
                  <table className="w-full text-sm">
                    <thead className="border-b border-surface-divider bg-surface text-xs">
                      <tr>
                        <th scope="col" className="px-3 py-2 text-left font-medium text-muted">Member</th>
                        <th scope="col" className="px-3 py-2 text-left font-medium text-muted">Type</th>
                        <th scope="col" className="px-3 py-2 text-right font-medium text-muted">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-divider">
                      {detail.giving_records.map(r => (
                        <tr key={r.id} className="hover:bg-surface-hover transition-colors">
                          <td className="px-3 py-2 text-ink">{r.member?.name ?? <span className="text-muted italic">Anonymous</span>}</td>
                          <td className="px-3 py-2"><span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${GIVING_TYPE_COLORS[r.type as GivingType]?.bg ?? 'bg-surface'} ${GIVING_TYPE_COLORS[r.type as GivingType]?.text ?? 'text-muted'}`}>{r.type}</span></td>
                          <td className="px-3 py-2 text-right font-medium text-ink">{r.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="ml-1 rounded-full bg-surface px-1.5 py-0.5 text-[10px] font-medium text-muted">{r.currency_iso || 'USD'}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {/* Footer */}
            <div className="mt-5 pt-4 border-t border-surface-divider flex justify-end gap-2">
              <button onClick={handleClose} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
                Close
              </button>
              {!isGuest && (
                <button onClick={handleEdit} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
                  <Pencil size={14} strokeWidth={1.5} />Edit Event
                </button>
              )}
            </div>
          </>
        ) : null}
      </div>
    </dialog>
  )
}

export function EventsPage() {
  const { token, members, user } = useOutletContext<{ token: string; members: Member[]; user: { role: string } }>()
  const isGuest = user.role === 'guest'
  const [events, setEvents] = useState<Event[]>([])
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Event | null>(null)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formDirty, setFormDirty] = useState(false)
  const [detailId, setDetailId] = useState<number | null>(null)
  const [absenceReport, setAbsenceReport] = useState<AbsentMembersReport | null>(null)
  const [showCount, setShowCount] = useState(50)
  const [sortKey, setSortKey] = useState<SortKey>('date')
  const [sortDir, setSortDir] = useState<SortDir>('desc')
  const { confirm, dialog } = useConfirm()
  const { toast, toastElements } = useToast()
  const { showUndo, undoToastElement } = useUndoToast()
  const { format } = useCurrency()

  const load = useCallback(() => {
    const params: Record<string, string> = {}
    if (debouncedSearch) params.search = debouncedSearch
    if (typeFilter) params.type = typeFilter
    setLoading(true)
    setError('')
    fetchEvents(token, params)
      .then(r => setEvents(r.data))
      .catch((err) => { setError(err instanceof Error ? err.message : 'Failed to load events'); setEvents([]) })
      .finally(() => setLoading(false))
  }, [token, debouncedSearch, typeFilter])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    fetchAbsentMembers(token, { type: typeFilter || 'cell_group', events: '4' })
      .then(setAbsenceReport)
      .catch(() => setAbsenceReport(null))
  }, [token, typeFilter, events.length])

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
      setSortDir('desc')
    }
  }

  const sortedEvents = [...events].sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1
    if (sortKey === 'date') return dir * a.date.localeCompare(b.date)
    if (sortKey === 'name') return dir * a.name.localeCompare(b.name)
    if (sortKey === 'type') return dir * a.type.localeCompare(b.type)
    if (sortKey === 'total_giving') return dir * ((a.total_giving ?? 0) - (b.total_giving ?? 0))
    if (sortKey === 'attendees_count') return dir * (a.attendees_count - b.attendees_count)
    return 0
  })

  const visibleEvents = sortedEvents.slice(0, showCount)
  const hasMore = sortedEvents.length > showCount

  const totalGiving = events.reduce((sum, e) => sum + Number(e.total_giving ?? 0), 0)
  const activeFilters = typeFilter || debouncedSearch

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

  async function handleSave(payload: EventPayload) {
    setSaving(true)
    try {
      let created: Event | null = null
      if (editing) {
        await updateEvent(token, editing.id, payload)
        toast('Event updated')
      } else {
        created = await createEvent(token, payload)
        toast('Event created â€” log attendance now')
        setDetailId(created.id) // ponytail: auto-open detail modal for attendance after create
      }
      setShowForm(false)
      setEditing(null)
      load()
    } catch (err) {
      throw err
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    const event = events.find((e) => e.id === id)
    const label = event ? `${TYPE_LABELS[event.type]} â€” ${event.name}` : 'this event'
    const ok = await confirm(`Delete ${label}? Attendance and giving associations will be lost.`)
    if (!ok) return

    setEvents((prev) => prev.filter((e) => e.id !== id))
    showUndo(
      `${label} deleted`,
      () => { setEvents((prev) => event ? [...prev, event] : prev) },
      async () => {
        try { await deleteEvent(token, id) } catch { setError('Failed to delete event.'); load() }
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
        <h1 className="text-xl font-semibold text-ink">Events</h1>
        {!isGuest && (
          <div className="flex items-center gap-2">
            <button onClick={() => { setEditing(null); setShowForm(true) }} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Plus size={18} strokeWidth={1.5} />Add Event</button>
          </div>
        )}
      </div>

      {!loading && events.length > 0 && (
        <div className="rounded-xl border border-surface-border bg-primary-light px-4 py-3 flex items-center gap-2">
          <CalendarDays size={18} strokeWidth={1.5} className="text-primary-text" />
          <span className="text-sm font-medium text-primary-text">{events.length} events</span>
          <span className="text-sm text-muted">{format(totalGiving)} total giving</span>
          {activeFilters && <span className="text-xs text-muted">(filtered)</span>}
        </div>
      )}

      {absenceReport && absenceReport.events_checked.length > 0 && (
        <div className="rounded-xl border border-surface-border bg-bg p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-ink">Follow-up Watch</h2>
              <p className="text-xs text-muted">Absent from the last {absenceReport.events_checked.length} {TYPE_LABELS[(typeFilter || 'cell_group') as EventType].toLowerCase()} event{absenceReport.events_checked.length === 1 ? '' : 's'}.</p>
            </div>
            <span className="rounded-full bg-warning-light px-2.5 py-0.5 text-xs font-medium text-warning-text">{absenceReport.members.length}</span>
          </div>
          {absenceReport.members.length === 0 ? (
            <p className="text-sm text-muted">No one needs follow-up from this attendance window.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {absenceReport.members.slice(0, 8).map((member) => (
                <span key={member.id} className="rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-ink">{member.name}{member.group ? `  ${member.group.name}` : ''}</span>
              ))}
              {absenceReport.members.length > 8 && <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-muted">+{absenceReport.members.length - 8} more</span>}
            </div>
          )}
        </div>
      )}

      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      <div className="flex flex-wrap gap-2">
        <div className="min-w-0 flex-1 relative">
          <label htmlFor="events-search" className="sr-only">Search events</label>
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input id="events-search" type="search" placeholder="Search by nameâ€¦" value={search} onChange={(e) => setSearch(e.target.value)} className={`w-full rounded-lg border bg-bg pl-9 pr-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${search ? 'border-primary' : 'border-input-border'}`} />
        </div>
        <div>
          <label htmlFor="events-filter-type" className="sr-only">Filter by type</label>
          <select id="events-filter-type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} aria-label={`Filter by type â€” currently: ${typeFilter ? TYPE_LABELS[typeFilter as EventType] : 'all types'}`} className={`rounded-lg border bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${typeFilter ? 'border-primary' : 'border-input-border'}`}>
            <option value="">All types</option>
            {EVENT_TYPES.map(t => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
          </select>
        </div>
      </div>

      {(debouncedSearch || typeFilter) && events.length > 0 && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted">{events.length} result{events.length === 1 ? '' : 's'}</span>
          <div className="flex flex-wrap gap-1.5">
            {debouncedSearch && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-0.5 text-xs font-medium text-primary-text">
                Search: {debouncedSearch}
                <button onClick={() => setSearch('')} className="hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded" aria-label="Clear search"><X size={12} strokeWidth={1.5} /></button>
              </span>
            )}
            {typeFilter && (
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_COLORS[typeFilter as EventType].bg} ${TYPE_COLORS[typeFilter as EventType].text}`}>
                {TYPE_LABELS[typeFilter as EventType]}
                <button onClick={() => setTypeFilter('')} className="hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded" aria-label="Clear type filter"><X size={12} strokeWidth={1.5} /></button>
              </span>
            )}
          </div>
          <button onClick={clearFilters} className="text-xs text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded underline">Clear all</button>
        </div>
      )}

      {showForm && (
        <FormModal title={editing ? 'Edit Event' : 'New Event'} onClose={() => { setShowForm(false); setEditing(null); setFormDirty(false) }} dirty={formDirty}>
          <EventForm event={editing} onSave={handleSave} onCancel={() => { setShowForm(false); setEditing(null); setFormDirty(false) }} saving={saving} onDirtyChange={setFormDirty} />
        </FormModal>
      )}

      {detailId && (
        <EventDetailModal 
          eventId={detailId} 
          token={token} 
          members={members} 
          onClose={() => setDetailId(null)} 
          onError={(msg) => toast(msg)} 
          isGuest={isGuest}
          onEdit={() => {
            const ev = events.find(e => e.id === detailId)
            if (ev) {
              setEditing(ev)
              setShowForm(true)
            }
          }}
        />
      )}

      {loading ? (
        <div className="overflow-x-auto rounded-xl border border-surface-border bg-bg shadow-card"><MemberTableSkeleton /></div>
      ) : events.length === 0 && !activeFilters ? (
        <EmptyState title="No events yet" description="Create events to track gatherings and link giving records." actionLabel="Add Event" onAction={() => { setEditing(null); setShowForm(true) }} />
      ) : events.length === 0 ? (
        <EmptyState title="No events match your search" description="Try a different search or clear filters." actionLabel="Clear all" onAction={clearFilters} />
      ) : (
        <>
          {/* Mobile card list */}
          <div className="space-y-3 sm:hidden">
            {visibleEvents.map((e) => (
              <div
                key={e.id}
                onClick={() => setDetailId(e.id)}
                className="rounded-xl border border-surface-border bg-bg p-4 shadow-card cursor-pointer hover:bg-surface-hover transition-colors group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink group-hover:text-primary transition-colors truncate">{e.name}</p>
                    <p className="text-xs text-muted">{fmtDate(e.date)}</p>
                  </div>
                  {!isGuest && (
                    <div className="flex gap-1 shrink-0" onClick={(evt) => evt.stopPropagation()}>
                      <button onClick={() => { setEditing(e); setShowForm(true) }} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Pencil size={14} strokeWidth={1.5} />Edit</button>
                      <button onClick={() => handleDelete(e.id)} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
                    </div>
                  )}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_COLORS[e.type].bg} ${TYPE_COLORS[e.type].text}`}>{TYPE_LABELS[e.type]}</span>
                  <span className="text-xs text-muted">{e.attendees_count} attendees</span>
                  {(e.total_giving ?? 0) > 0 && <span className="text-xs text-muted">· {format(e.total_giving ?? 0)}</span>}
                </div>
              </div>
            ))}
            {hasMore && (
              <button onClick={() => setShowCount(prev => prev + 50)} className="w-full rounded-lg border border-surface-border px-4 py-2 text-sm text-muted hover:text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]">
                Load more ({sortedEvents.length - showCount} remaining)
              </button>
            )}
          </div>
          {/* Desktop table */}
          <Table>
            <TableHead>
              <tr>
                <SortHeader label="Date" sortBy="date" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                <SortHeader label="Name" sortBy="name" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                <SortHeader label="Type" sortBy="type" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                <SortHeader label="Attendees" sortBy="attendees_count" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                <SortHeader label="Giving" sortBy="total_giving" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                {!isGuest && <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-muted">Actions</th>}
              </tr>
            </TableHead>
            <tbody className="divide-y divide-surface-divider">
              {visibleEvents.map((e) => (
                <TableRow key={e.id} clickable onClick={() => setDetailId(e.id)}>
                  <TableCell className="text-ink">{fmtDate(e.date)}</TableCell>
                  <TableCell truncate>
                    <span className="text-sm font-medium text-ink group-hover:text-primary transition-colors">
                      {e.name}
                    </span>
                  </TableCell>
                  <TableCell><span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${TYPE_COLORS[e.type].bg} ${TYPE_COLORS[e.type].text}`}>{TYPE_LABELS[e.type]}</span></TableCell>
                  <TableCell className="text-muted">{e.attendees_count}</TableCell>
                  <TableCell className="text-right font-medium text-ink">{e.total_giving === null ? '-' : format(e.total_giving)}</TableCell>
                  {!isGuest && (
                    <td className="px-4 py-3 text-right space-x-2" onClick={(evt) => evt.stopPropagation()}>
                      <button onClick={() => { setEditing(e); setShowForm(true) }} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Pencil size={14} strokeWidth={1.5} />Edit</button>
                      <button onClick={() => handleDelete(e.id)} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
                    </td>
                  )}
                </TableRow>
              ))}
            </tbody>
          </Table>
        </>
      )}
    </div>
  )
}
