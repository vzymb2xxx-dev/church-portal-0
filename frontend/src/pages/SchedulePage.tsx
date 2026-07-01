import { useState, useEffect, useCallback } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  fetchServiceAssignments, createServiceAssignment, updateServiceAssignment, deleteServiceAssignment,
  fetchMinistries,
  type ServiceAssignment, type ServiceAssignmentPayload, type AssignmentStatus,
  type Event as ApiEvent, type Ministry, type Member,
} from '../lib/api'
import {
  useConfirm, useToast, ErrorBanner, FieldError, EmptyState, FormModal, fmtDate,
} from '../lib/ui'
import { Plus, Pencil, Trash2, Search, CalendarClock, CheckCircle2, XCircle, Clock } from 'lucide-react'

type OutletCtx = { token: string; members: Member[]; events: ApiEvent[] }

const STATUS_STYLES: Record<AssignmentStatus, { bg: string; text: string; icon: React.ReactNode }> = {
  assigned:  { bg: 'bg-status-2',  text: 'text-status-2-text',  icon: <Clock size={12} /> },
  confirmed: { bg: 'bg-success-light', text: 'text-success-text', icon: <CheckCircle2 size={12} /> },
  declined:  { bg: 'bg-error-light',   text: 'text-error-text',   icon: <XCircle size={12} /> },
}

function AssignmentForm({ assignment, events, ministries, members, onSave, onCancel, saving, onDirtyChange }: {
  assignment?: ServiceAssignment | null
  events: ApiEvent[]
  ministries: Ministry[]
  members: Member[]
  onSave: (payload: ServiceAssignmentPayload) => Promise<void>
  onCancel: () => void
  saving: boolean
  onDirtyChange: (dirty: boolean) => void
}) {
  const [eventId, setEventId] = useState(assignment?.event_id ?? null)
  const [ministryId, setMinistryId] = useState(assignment?.ministry_id ?? null)
  const [memberId, setMemberId] = useState(assignment?.member_id ?? null)
  const [role, setRole] = useState(assignment?.role ?? 'member')
  const [status, setStatus] = useState<AssignmentStatus>(assignment?.status ?? 'assigned')
  const [notes, setNotes] = useState(assignment?.notes ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [dirty, setDirty] = useState(false)

  function setField<T>(setter: (v: T) => void, value: T) {
    setter(value)
    if (!dirty) { setDirty(true); onDirtyChange(true) }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})
    if (!memberId) { setErrors({ member_id: 'Member is required' }); return }
    await onSave({
      event_id: eventId,
      ministry_id: ministryId,
      member_id: memberId,
      role,
      status,
      notes: notes.trim() || null,
    })
  }

  const selectClass = 'w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring'

  return (
    <FormModal title={assignment ? 'Edit Assignment' : 'New Assignment'} onClose={onCancel} dirty={dirty}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="asg-member" className="mb-1 block text-sm font-medium text-ink">Member</label>
          <select id="asg-member" value={memberId ?? ''} onChange={e => setField(setMemberId, e.target.value ? parseInt(e.target.value) : null)} className={selectClass}>
            <option value="">Select member…</option>
            {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          {errors.member_id && <FieldError message={errors.member_id} />}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="asg-event" className="mb-1 block text-sm font-medium text-ink">Event</label>
            <select id="asg-event" value={eventId ?? ''} onChange={e => setField(setEventId, e.target.value ? parseInt(e.target.value) : null)} className={selectClass}>
              <option value="">— None —</option>
              {events.map(ev => <option key={ev.id} value={ev.id}>{ev.name} ({fmtDate(ev.date)})</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="asg-ministry" className="mb-1 block text-sm font-medium text-ink">Ministry</label>
            <select id="asg-ministry" value={ministryId ?? ''} onChange={e => setField(setMinistryId, e.target.value ? parseInt(e.target.value) : null)} className={selectClass}>
              <option value="">— None —</option>
              {ministries.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="asg-role" className="mb-1 block text-sm font-medium text-ink">Role</label>
            <select id="asg-role" value={role} onChange={e => setField(setRole, e.target.value)} className={selectClass}>
              <option value="leader">Leader</option>
              <option value="assistant">Assistant</option>
              <option value="member">Member</option>
            </select>
          </div>
          <div>
            <label htmlFor="asg-status" className="mb-1 block text-sm font-medium text-ink">Status</label>
            <select id="asg-status" value={status} onChange={e => setField(setStatus, e.target.value as AssignmentStatus)} className={selectClass}>
              <option value="assigned">Assigned</option>
              <option value="confirmed">Confirmed</option>
              <option value="declined">Declined</option>
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="asg-notes" className="mb-1 block text-sm font-medium text-ink">Notes</label>
          <textarea id="asg-notes" rows={2} value={notes} onChange={e => setField(setNotes, e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">Cancel</button>
          <button type="submit" disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">{saving ? 'Saving…' : assignment ? 'Update' : 'Assign'}</button>
        </div>
      </form>
    </FormModal>
  )
}

export function SchedulePage() {
  const { token, members, events } = useOutletContext<OutletCtx>()
  const [assignments, setAssignments] = useState<ServiceAssignment[]>([])
  const [ministries, setMinistries] = useState<Ministry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [eventFilter, setEventFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<ServiceAssignment | null>(null)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const { confirm } = useConfirm()
  const { toast } = useToast()

  const load = useCallback(() => {
    const params: Record<string, string> = {}
    if (statusFilter) params.status = statusFilter
    if (eventFilter) params.event_id = eventFilter
    Promise.all([fetchServiceAssignments(token, params), fetchMinistries(token)])
      .then(([a, m]) => { setAssignments(a); setMinistries(m) })
      .catch(() => setError('Failed to load assignments'))
      .finally(() => setLoading(false))
  }, [token, statusFilter, eventFilter])

  useEffect(() => { load() }, [load])

  async function handleSave(payload: ServiceAssignmentPayload) {
    setSaving(true)
    try {
      if (editing) {
        await updateServiceAssignment(token, editing.id, payload)
        toast('Assignment updated')
      } else {
        await createServiceAssignment(token, payload)
        toast('Assignment created')
      }
      setShowForm(false); setEditing(null); setDirty(false)
      load()
    } catch {
      setError('Failed to save assignment')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(a: ServiceAssignment) {
    if (!await confirm({ message: `Delete assignment for ${a.member.name}?` })) return
    try {
      await deleteServiceAssignment(token, a.id)
      toast('Assignment deleted')
      load()
    } catch {
      setError('Failed to delete assignment')
    }
  }

  async function handleStatusChange(a: ServiceAssignment, status: AssignmentStatus) {
    try {
      await updateServiceAssignment(token, a.id, { status })
      toast(`Marked as ${status}`)
      load()
    } catch {
      setError('Failed to update status')
    }
  }

  if (loading) return <div className="py-8 text-sm text-muted">Loading assignments…</div>

  const filtered = search
    ? assignments.filter(a =>
        a.member.name.toLowerCase().includes(search.toLowerCase()) ||
        a.event?.name?.toLowerCase().includes(search.toLowerCase()) ||
        a.ministry?.name?.toLowerCase().includes(search.toLowerCase()))
    : assignments

  return (
    <div className="space-y-4">
      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarClock size={20} className="text-primary" />
          <h1 className="text-xl font-bold text-ink">Volunteer Schedule</h1>
          <span className="rounded-full bg-surface-border px-2 py-0.5 text-xs text-muted">{assignments.length}</span>
        </div>
        <button onClick={() => { setEditing(null); setShowForm(true) }} className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-bg hover:bg-primary-hover"><Plus size={16} /> New Assignment</button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search assignments…" className="w-full rounded-lg border border-input-border bg-bg py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
        </div>
        <select value={eventFilter} onChange={e => setEventFilter(e.target.value)} className="rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary">
          <option value="">All events</option>
          {events.map(ev => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary">
          <option value="">All statuses</option>
          <option value="assigned">Assigned</option>
          <option value="confirmed">Confirmed</option>
          <option value="declined">Declined</option>
        </select>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <EmptyState title="No assignments" description="Assign members to events and ministries for volunteer scheduling." actionLabel="New Assignment" onAction={() => { setEditing(null); setShowForm(true) }} />
      ) : (
        <div className="space-y-1">
          {filtered.map(a => {
            const style = STATUS_STYLES[a.status]
            return (
              <div key={a.id} className="flex items-center justify-between rounded-xl border border-surface-border bg-surface px-4 py-3">
                <div className="flex items-center gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-ink">{a.member.name}</p>
                      <span className="rounded-full bg-surface-border px-2 py-0.5 text-xs text-muted">{a.role}</span>
                    </div>
                    <p className="text-xs text-muted">
                      {a.event ? `${a.event.name} · ${fmtDate(a.event.date)}` : 'No event'}
                      {a.ministry ? ` · ${a.ministry.name}` : ''}
                    </p>
                    {a.notes && <p className="text-xs text-muted italic">{a.notes}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleStatusChange(a, a.status === 'confirmed' ? 'assigned' : 'confirmed')}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${style.bg} ${style.text}`}
                  >
                    {style.icon}
                    {a.status}
                  </button>
                  <button onClick={() => { setEditing(a); setShowForm(true) }} className="rounded-lg p-1.5 text-muted hover:bg-surface-hover hover:text-ink"><Pencil size={14} /></button>
                  <button onClick={() => handleDelete(a)} className="rounded-lg p-1.5 text-muted hover:bg-surface-hover hover:text-error-text"><Trash2 size={14} /></button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showForm && (
        <AssignmentForm
          assignment={editing}
          events={events}
          ministries={ministries}
          members={members}
          onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditing(null); setDirty(false) }}
          saving={saving}
          onDirtyChange={setDirty}
        />
      )}
    </div>
  )
}
