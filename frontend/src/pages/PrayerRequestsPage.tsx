import { useCallback, useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  createPrayerRequest,
  deletePrayerRequest,
  fetchPrayerRequests,
  fetchUsers,
  updatePrayerRequest,
  type Member,
  type PrayerCategory,
  type PrayerPriority,
  type PrayerRequest,
  type PrayerRequestPayload,
  type PrayerStatus,
  type User,
} from '../lib/api'
import { EmptyState, ErrorBanner, FieldError, FormModal, ImportButton, ExportButton, MemberTableSkeleton, parseValidationErrors, SearchableSelect, Table, TableHead, useConfirm, useToast, useUndoToast, fmtDate } from '../lib/ui'
import { CheckCircle2, EyeOff, Pencil, Plus, Search, Trash2, X } from 'lucide-react'

const CATEGORIES: { value: PrayerCategory; label: string }[] = [
  { value: 'healing', label: 'Healing' },
  { value: 'family', label: 'Family' },
  { value: 'employment', label: 'Employment' },
  { value: 'financial', label: 'Financial' },
  { value: 'salvation', label: 'Salvation' },
  { value: 'counseling', label: 'Counseling' },
  { value: 'other', label: 'Other' },
]

const PRIORITIES: { value: PrayerPriority; label: string; className: string }[] = [
  { value: 'low', label: 'Low', className: 'bg-surface text-muted' },
  { value: 'normal', label: 'Normal', className: 'bg-primary-light text-primary-text' },
  { value: 'urgent', label: 'Urgent', className: 'bg-error-light text-error-text' },
]

const STATUSES: { value: PrayerStatus; label: string; className: string }[] = [
  { value: 'open', label: 'Open', className: 'bg-warning-light text-warning-text' },
  { value: 'in_prayer', label: 'In Prayer', className: 'bg-primary-light text-primary-text' },
  { value: 'follow_up', label: 'Follow-up', className: 'bg-status-2 text-status-2-text' },
  { value: 'closed', label: 'Closed', className: 'bg-success-light text-success-text' },
]

const categoryLabel = (value: PrayerCategory) => CATEGORIES.find(c => c.value === value)?.label ?? value
const priorityMeta = (value: PrayerPriority) => PRIORITIES.find(p => p.value === value) ?? PRIORITIES[1]
const statusMeta = (value: PrayerStatus) => STATUSES.find(s => s.value === value) ?? STATUSES[0]

function PrayerRequestForm({ request, members, users, onSave, onCancel, saving, onDirtyChange }: {
  request?: PrayerRequest | null
  members: Member[]
  users: User[]
  onSave: (payload: PrayerRequestPayload) => Promise<void>
  onCancel: () => void
  saving: boolean
  onDirtyChange?: (dirty: boolean) => void
}) {
  const [form, setForm] = useState<PrayerRequestPayload>({
    member_id: request?.member_id ?? null,
    assigned_to: request?.assigned_to ?? null,
    title: request?.title ?? '',
    description: request?.description ?? '',
    category: request?.category ?? 'other',
    priority: request?.priority ?? 'normal',
    status: request?.status ?? 'open',
    is_confidential: request?.is_confidential ?? false,
    is_answered: request?.is_answered ?? false,
    answered_at: request?.answered_at ?? '',
    answer_notes: request?.answer_notes ?? '',
  })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const initialRef = useRef(JSON.stringify(form))

  useEffect(() => {
    onDirtyChange?.(JSON.stringify(form) !== initialRef.current)
  }, [form, onDirtyChange])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFieldErrors({})
    try {
      await onSave({
        ...form,
        description: form.description || null,
        member_id: form.member_id || null,
        assigned_to: form.assigned_to || null,
        answered_at: form.is_answered ? (form.answered_at || new Date().toISOString().slice(0, 10)) : null,
        answer_notes: form.is_answered ? (form.answer_notes || null) : null,
      })
    } catch (err) {
      setFieldErrors(parseValidationErrors(err))
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {fieldErrors._form && (
        <div role="alert" className="rounded-lg bg-error-light px-3 py-2 text-sm text-error-text">{fieldErrors._form}</div>
      )}

      <div>
        <label htmlFor="prayer-title" className="mb-1 block text-sm font-medium text-ink">Title</label>
        <input id="prayer-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${fieldErrors.title ? 'border-error' : 'border-input-border'}`} required />
        <FieldError message={fieldErrors.title} />
      </div>

      <div>
        <label htmlFor="prayer-description" className="mb-1 block text-sm font-medium text-ink">Description</label>
        <textarea id="prayer-description" value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <SearchableSelect items={members} value={form.member_id ?? null} onChange={(id) => setForm({ ...form, member_id: id })} label="Related Member" inputId="prayer-member" />
        <SearchableSelect items={users} value={form.assigned_to ?? null} onChange={(id) => setForm({ ...form, assigned_to: id })} label="Assigned Leader" inputId="prayer-assignee" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="prayer-category" className="mb-1 block text-sm font-medium text-ink">Category</label>
          <select id="prayer-category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as PrayerCategory })} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
            {CATEGORIES.map(category => <option key={category.value} value={category.value}>{category.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="prayer-priority" className="mb-1 block text-sm font-medium text-ink">Priority</label>
          <select id="prayer-priority" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as PrayerPriority })} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
            {PRIORITIES.map(priority => <option key={priority.value} value={priority.value}>{priority.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="prayer-status" className="mb-1 block text-sm font-medium text-ink">Status</label>
          <select id="prayer-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as PrayerStatus })} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
            {STATUSES.map(status => <option key={status.value} value={status.value}>{status.label}</option>)}
          </select>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <label className="flex items-center gap-2 rounded-lg border border-surface-border bg-surface px-3 py-2 text-sm text-ink">
          <input type="checkbox" checked={form.is_confidential ?? false} onChange={(e) => setForm({ ...form, is_confidential: e.target.checked })} className="h-4 w-4 rounded border-input-border text-primary focus:ring-input-focus-ring" />
          Confidential
        </label>
        <label className="flex items-center gap-2 rounded-lg border border-surface-border bg-surface px-3 py-2 text-sm text-ink">
          <input type="checkbox" checked={form.is_answered ?? false} onChange={(e) => setForm({ ...form, is_answered: e.target.checked, status: e.target.checked ? 'closed' : form.status })} className="h-4 w-4 rounded border-input-border text-primary focus:ring-input-focus-ring" />
          Answered
        </label>
      </div>

      {form.is_answered && (
        <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
          <div>
            <label htmlFor="prayer-answered-at" className="mb-1 block text-sm font-medium text-ink">Answered Date</label>
            <input id="prayer-answered-at" type="date" value={form.answered_at ?? ''} onChange={(e) => setForm({ ...form, answered_at: e.target.value })} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
          </div>
          <div>
            <label htmlFor="prayer-answer-notes" className="mb-1 block text-sm font-medium text-ink">Answer Notes</label>
            <input id="prayer-answer-notes" value={form.answer_notes ?? ''} onChange={(e) => setForm({ ...form, answer_notes: e.target.value })} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">Cancel</button>
        <button type="submit" disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">{saving ? 'Saving...' : request ? 'Update Request' : 'Add Request'}</button>
      </div>
    </form>
  )
}

function PrayerRequestDetailModal({ request, onClose, onEdit }: { request: PrayerRequest; onClose: () => void; onEdit: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const status = statusMeta(request.status)
  const priority = priorityMeta(request.priority)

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
    <dialog ref={dialogRef} onClose={handleClose} aria-label={`${request.title} details`} className="m-auto w-full max-w-[560px] rounded-xl border border-surface-border bg-bg p-0 shadow-card backdrop:bg-ink/30">
      <div className="px-6 py-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-ink">{request.title}</h2>
              {request.is_confidential && <span title="Confidential" className="inline-flex items-center gap-1 rounded-full bg-error-light px-2 py-0.5 text-xs font-medium text-error-text"><EyeOff size={12} strokeWidth={1.5} />Confidential</span>}
            </div>
            <p className="mt-1 text-xs text-muted">Created {fmtDate(request.created_at)}{request.creator ? ` by ${request.creator.name}` : ''}</p>
          </div>
          <button onClick={handleClose} className="rounded-lg p-1.5 text-muted hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label="Close">
            <X size={20} strokeWidth={1.5} />
          </button>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${status.className}`}>{status.label}</span>
          <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${priority.className}`}>{priority.label}</span>
          <span className="inline-block rounded-full bg-surface px-2.5 py-0.5 text-xs font-medium text-ink">{categoryLabel(request.category)}</span>
          {request.is_answered && <span className="inline-flex items-center gap-1 rounded-full bg-success-light px-2.5 py-0.5 text-xs font-medium text-success-text"><CheckCircle2 size={12} strokeWidth={1.5} />Answered</span>}
        </div>

        <div className="space-y-3 text-sm">
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg border border-surface-border bg-surface p-3">
              <p className="text-xs text-muted">Related Member</p>
              <p className="mt-1 font-medium text-ink">{request.member?.name ?? '-'}</p>
            </div>
            <div className="rounded-lg border border-surface-border bg-surface p-3">
              <p className="text-xs text-muted">Assigned Leader</p>
              <p className="mt-1 font-medium text-ink">{request.assignee?.name ?? '-'}</p>
            </div>
          </div>

          {request.description && (
            <div>
              <p className="mb-1 text-xs font-medium text-muted">Description</p>
              <div className="whitespace-pre-wrap rounded-lg border border-surface-border bg-surface p-3 leading-relaxed text-ink">{request.description}</div>
            </div>
          )}

          {request.is_answered && (
            <div className="rounded-lg border border-success-light bg-success-light/40 p-3">
              <p className="text-xs font-medium text-success-text">Answered {fmtDate(request.answered_at)}</p>
              {request.answer_notes && <p className="mt-1 text-sm text-ink">{request.answer_notes}</p>}
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-surface-divider pt-4">
          <button onClick={handleClose} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Close</button>
          <button onClick={handleEdit} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
            <Pencil size={14} strokeWidth={1.5} />Edit Request
          </button>
        </div>
      </div>
    </dialog>
  )
}

export function PrayerRequestsPage() {
  const { token, members } = useOutletContext<{ token: string; members: Member[] }>()
  const [requests, setRequests] = useState<PrayerRequest[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<PrayerRequest | null>(null)
  const [detailRequest, setDetailRequest] = useState<PrayerRequest | null>(null)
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
    if (statusFilter) params.status = statusFilter
    setLoading(true)
    setError('')
    fetchPrayerRequests(token, params)
      .then(r => setRequests(r.data))
      .catch((err) => { setError(err instanceof Error ? err.message : 'Failed to load prayer requests'); setRequests([]) })
      .finally(() => setLoading(false))
  }, [token, debouncedSearch, statusFilter])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  useEffect(() => {
    fetchUsers(token).then(r => setUsers(r.data)).catch(() => setUsers([]))
  }, [token])

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  async function handleSave(payload: PrayerRequestPayload) {
    setSaving(true)
    try {
      if (editing) {
        await updatePrayerRequest(token, editing.id, payload)
        toast('Prayer request updated')
      } else {
        await createPrayerRequest(token, payload)
        toast('Prayer request created')
      }
      setShowForm(false)
      setEditing(null)
      setFormDirty(false)
      load()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    const request = requests.find(r => r.id === id)
    const title = request?.title ?? 'this prayer request'
    const ok = await confirm(`Delete ${title}?`)
    if (!ok) return

    setRequests(prev => prev.filter(r => r.id !== id))
    showUndo(
      `${title} deleted`,
      () => { setRequests(prev => request ? [...prev, request] : prev) },
      async () => {
        try {
          await deletePrayerRequest(token, id)
        } catch {
          setError('Failed to delete prayer request.')
          load()
        }
      }
    )
  }

  function openEdit(request: PrayerRequest) {
    setEditing(request)
    setShowForm(true)
  }

  function clearFilters() {
    setSearch('')
    setStatusFilter('')
  }

  return (
    <div className="space-y-4">
      {dialog}
      {toastElements}
      {undoToastElement}

      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-ink">Prayer Requests</h1>
        <div className="flex items-center gap-2">
          <ExportButton data={requests} filename="prayer-requests.json" />
          <ImportButton token={token} resource="prayer-requests" onDone={load} toast={toast} />
          <button onClick={() => { setEditing(null); setShowForm(true) }} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
            <Plus size={18} strokeWidth={1.5} />Add Request
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[10rem] flex-1">
          <label htmlFor="prayers-search" className="sr-only">Search prayer requests</label>
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input id="prayers-search" type="search" placeholder="Search title, member, description..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
          <option value="">All statuses</option>
          {STATUSES.map(status => <option key={status.value} value={status.value}>{status.label}</option>)}
        </select>
      </div>

      {showForm && (
        <FormModal title={editing ? 'Edit Prayer Request' : 'New Prayer Request'} onClose={() => { setShowForm(false); setEditing(null); setFormDirty(false) }} dirty={formDirty}>
          <PrayerRequestForm request={editing} members={members} users={users} onSave={handleSave} onCancel={() => { setShowForm(false); setEditing(null); setFormDirty(false) }} saving={saving} onDirtyChange={setFormDirty} />
        </FormModal>
      )}

      {detailRequest && (
        <PrayerRequestDetailModal request={detailRequest} onClose={() => setDetailRequest(null)} onEdit={() => openEdit(detailRequest)} />
      )}

      {loading ? (
        <div className="overflow-x-auto rounded-xl border border-surface-border bg-bg shadow-card"><MemberTableSkeleton /></div>
      ) : requests.length === 0 && !debouncedSearch && !statusFilter ? (
        <EmptyState title="No prayer requests yet" description="Add requests to guide follow-up, care, and prayer ministry." actionLabel="Add Request" onAction={() => { setEditing(null); setShowForm(true) }} />
      ) : requests.length === 0 ? (
        <div className="rounded-xl border border-surface-border bg-bg p-8 text-center shadow-card">
          <h2 className="text-sm font-semibold text-ink">No prayer requests match your filters</h2>
          <button onClick={clearFilters} className="mt-4 rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Clear filters</button>
        </div>
      ) : (
        <>
          <div className="space-y-3 sm:hidden">
            {requests.map(request => {
              const status = statusMeta(request.status)
              const priority = priorityMeta(request.priority)
              return (
                <div key={request.id} onClick={() => setDetailRequest(request)} className="group cursor-pointer rounded-xl border border-surface-border bg-bg p-4 shadow-card transition-colors hover:bg-surface-hover">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-medium text-ink transition-colors group-hover:text-primary">{request.title}</p>
                        {request.is_confidential && <EyeOff size={13} strokeWidth={1.5} className="shrink-0 text-error-text" aria-label="Confidential" />}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted">{request.member?.name ?? 'No member'} · {request.assignee?.name ?? 'Unassigned'}</p>
                    </div>
                    <div className="flex shrink-0 gap-1" onClick={(evt) => evt.stopPropagation()}>
                      <button onClick={() => openEdit(request)} className="inline-flex min-h-[44px] items-center gap-1 rounded px-3 py-2 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Pencil size={14} strokeWidth={1.5} />Edit</button>
                      <button onClick={() => handleDelete(request.id)} className="inline-flex min-h-[44px] items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${status.className}`}>{status.label}</span>
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${priority.className}`}>{priority.label}</span>
                    <span className="text-xs text-muted">{categoryLabel(request.category)}</span>
                  </div>
                </div>
              )
            })}
          </div>

          <Table>
            <TableHead>
              <tr>
                <th scope="col" className="px-4 py-3 text-left font-medium text-muted">Request</th>
                <th scope="col" className="px-4 py-3 text-left font-medium text-muted">Member</th>
                <th scope="col" className="px-4 py-3 text-left font-medium text-muted">Assigned</th>
                <th scope="col" className="px-4 py-3 text-left font-medium text-muted">Status</th>
                <th scope="col" className="px-4 py-3 text-left font-medium text-muted">Priority</th>
                <th scope="col" className="px-4 py-3 text-right font-medium text-muted">Actions</th>
              </tr>
            </TableHead>
            <tbody className="divide-y divide-surface-divider">
              {requests.map(request => {
                const status = statusMeta(request.status)
                const priority = priorityMeta(request.priority)
                return (
                  <tr key={request.id} onClick={() => setDetailRequest(request)} className="group cursor-pointer transition-colors hover:bg-surface-hover">
                    <td className="max-w-[260px] px-4 py-3">
                      <span className="flex items-center gap-1.5">
                        <span className="block truncate text-sm font-medium text-ink transition-colors group-hover:text-primary">{request.title}</span>
                        {request.is_confidential && <EyeOff size={13} strokeWidth={1.5} className="shrink-0 text-error-text" aria-label="Confidential" />}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted">{categoryLabel(request.category)}</span>
                    </td>
                    <td className="px-4 py-3 text-muted">{request.member?.name ?? <span className="italic">-</span>}</td>
                    <td className="px-4 py-3 text-muted">{request.assignee?.name ?? <span className="italic">Unassigned</span>}</td>
                    <td className="px-4 py-3"><span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${status.className}`}>{status.label}</span></td>
                    <td className="px-4 py-3"><span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${priority.className}`}>{priority.label}</span></td>
                    <td className="space-x-2 px-4 py-3 text-right" onClick={(evt) => evt.stopPropagation()}>
                      <button onClick={() => openEdit(request)} className="inline-flex min-h-[44px] items-center gap-1 rounded px-3 py-2 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Pencil size={14} strokeWidth={1.5} />Edit</button>
                      <button onClick={() => handleDelete(request.id)} className="inline-flex min-h-[44px] items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        </>
      )}
    </div>
  )
}
