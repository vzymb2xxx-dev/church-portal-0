import { useCallback, useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  createPrayerRequest,
  deletePrayerRequest,
  fetchPrayerRequests,
  updatePrayerRequest,
  type PrayerCategory,
  type PrayerRequest,
  type PrayerRequestPayload,
  type PrayerStatus,
  type PrayerVisibility,
  type User,
} from '../lib/api'
import {
  EmptyState,
  ErrorBanner,
  FieldError,
  FormModal,
  MemberTableSkeleton,
  parseValidationErrors,
  Table,
  TableHead,
  TableRow,
  TableCell,
  useConfirm,
  useToast,
  useUndoToast,
  fmtDate,
} from '../lib/ui'
import { ChevronLeft, ChevronRight, EyeOff, Pencil, Plus, Search, Trash2, X } from 'lucide-react'

const LEADER_ROLES = ['super_admin', 'head_pastor', 'lead_pastor', 'life_group_leader'] as const

const CATEGORIES: { value: PrayerCategory; label: string }[] = [
  { value: 'health',    label: 'Health'    },
  { value: 'family',   label: 'Family'    },
  { value: 'financial',label: 'Financial' },
  { value: 'spiritual',label: 'Spiritual' },
  { value: 'work',     label: 'Work'      },
  { value: 'other',    label: 'Other'     },
]

const STATUSES: { value: PrayerStatus; label: string; className: string }[] = [
  { value: 'active',   label: 'Active',   className: 'bg-primary-light text-primary-text'  },
  { value: 'answered', label: 'Answered', className: 'bg-success-light text-success-text'  },
  { value: 'closed',   label: 'Closed',   className: 'bg-surface text-muted'               },
  { value: 'archived', label: 'Archived', className: 'bg-warning-light text-warning-text'  },
]

const VISIBILITY: { value: PrayerVisibility; label: string }[] = [
  { value: 'church_members', label: 'Church members' },
  { value: 'leaders_only',   label: 'Leaders only'   },
]

const categoryLabel = (v: PrayerCategory) => CATEGORIES.find(c => c.value === v)?.label ?? v
const statusMeta    = (v: PrayerStatus)   => STATUSES.find(s => s.value === v) ?? STATUSES[0]

// ── PrayerRequestForm ──────────────────────────────────────────────────────

function PrayerRequestForm({
  request,
  isLeader,
  onSave,
  onCancel,
  saving,
  onDirtyChange,
}: {
  request?: PrayerRequest | null
  isLeader: boolean
  onSave: (payload: PrayerRequestPayload) => Promise<void>
  onCancel: () => void
  saving: boolean
  onDirtyChange?: (dirty: boolean) => void
}) {
  const [form, setForm] = useState<PrayerRequestPayload>({
    title:       request?.title       ?? '',
    description: request?.description ?? '',
    category:    request?.category    ?? 'other',
    visibility:  request?.visibility  ?? 'church_members',
    status:      request?.status      ?? 'active',
    anonymous:   request?.anonymous   ?? false,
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
      await onSave({ ...form, description: form.description || null })
    } catch (err) {
      setFieldErrors(parseValidationErrors(err))
    }
  }

  const inputCls = (field: string) =>
    `w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${fieldErrors[field] ? 'border-error' : 'border-input-border'}`

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {fieldErrors._form && (
        <div role="alert" className="rounded-lg bg-error-light px-3 py-2 text-sm text-error-text">{fieldErrors._form}</div>
      )}

      <div>
        <label htmlFor="pr-title" className="mb-1 block text-sm font-medium text-ink">Title</label>
        <input id="pr-title" value={form.title} maxLength={255} required
          onChange={e => setForm({ ...form, title: e.target.value })}
          className={inputCls('title')} />
        <FieldError message={fieldErrors.title} />
      </div>

      <div>
        <label htmlFor="pr-desc" className="mb-1 block text-sm font-medium text-ink">
          Description <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea id="pr-desc" rows={3} value={form.description ?? ''}
          onChange={e => setForm({ ...form, description: e.target.value })}
          className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pr-category" className="mb-1 block text-sm font-medium text-ink">Category</label>
          <select id="pr-category" value={form.category}
            onChange={e => setForm({ ...form, category: e.target.value as PrayerCategory })}
            className={inputCls('category')}>
            {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="pr-visibility" className="mb-1 block text-sm font-medium text-ink">Visibility</label>
          <select id="pr-visibility" value={form.visibility}
            onChange={e => setForm({ ...form, visibility: e.target.value as PrayerVisibility })}
            className={inputCls('visibility')}>
            {VISIBILITY.filter(v => isLeader || v.value !== 'leaders_only').map(v =>
              <option key={v.value} value={v.value}>{v.label}</option>
            )}
          </select>
          <FieldError message={fieldErrors.visibility} />
        </div>
      </div>

      {request && (
        <div>
          <label htmlFor="pr-status" className="mb-1 block text-sm font-medium text-ink">Status</label>
          <select id="pr-status" value={form.status}
            onChange={e => setForm({ ...form, status: e.target.value as PrayerStatus })}
            className={inputCls('status')}>
            {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      )}

      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={form.anonymous ?? false}
          onChange={e => setForm({ ...form, anonymous: e.target.checked })}
          className="h-4 w-4 rounded border-input-border text-primary focus:ring-input-focus-ring" />
        Submit anonymously
      </label>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={saving}
          className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">
          Cancel
        </button>
        <button type="submit" disabled={saving}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">
          {saving ? 'Saving…' : request ? 'Update Request' : 'Add Request'}
        </button>
      </div>
    </form>
  )
}

// ── PrayerRequestDetailModal ───────────────────────────────────────────────

function PrayerRequestDetailModal({
  request,
  isLeader,
  canMutate,
  token,
  onClose,
  onEdit,
  onDelete,
  onLoad,
}: {
  request: PrayerRequest
  isLeader: boolean
  canMutate: boolean
  token: string
  onClose: () => void
  onEdit: () => void
  onDelete: () => void
  onLoad: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const status = statusMeta(request.status)
  const [closing, setClosing] = useState(false)

  useEffect(() => { dialogRef.current?.showModal() }, [])

  function handleClose() { dialogRef.current?.close(); onClose() }
  function handleEdit()  { dialogRef.current?.close(); onEdit() }
  function handleDelete(){ dialogRef.current?.close(); onDelete() }

  async function handleCloseRequest() {
    setClosing(true)
    try {
      await updatePrayerRequest(token, request.id, { status: 'closed' })
      onLoad()
      handleClose()
    } finally {
      setClosing(false)
    }
  }

  const submittedBy = (request.anonymous && !isLeader) ? 'Anonymous' : (request.creator?.name ?? '—')

  return (
    <dialog ref={dialogRef} onClose={handleClose}
      aria-label={`${request.title} details`}
      className="m-auto w-full max-w-[560px] rounded-xl border border-surface-border bg-bg p-0 shadow-card backdrop:bg-ink/30">
      <div className="px-6 py-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-ink">{request.title}</h2>
              {request.visibility === 'leaders_only' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-error-light px-2 py-0.5 text-xs font-medium text-error-text">
                  <EyeOff size={12} strokeWidth={1.5} aria-hidden="true" />Leaders only
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-muted">Submitted by {submittedBy} · {fmtDate(request.created_at)}</p>
          </div>
          <button onClick={handleClose} aria-label="Close"
            className="rounded-lg p-1.5 text-muted hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${status.className}`}>{status.label}</span>
          <span className="inline-block rounded-full bg-surface px-2.5 py-0.5 text-xs font-medium text-ink">{categoryLabel(request.category)}</span>
        </div>

        {request.description ? (
          <div className="whitespace-pre-wrap rounded-lg border border-surface-border bg-surface p-3 text-sm leading-relaxed text-ink">
            {request.description}
          </div>
        ) : (
          <p className="text-sm italic text-muted">No description provided.</p>
        )}

        <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-surface-divider pt-4">
          <button onClick={handleClose}
            className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
            Close
          </button>
          {canMutate && (
            <>
              <button onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-lg border border-surface-border px-4 py-2 text-sm text-error-text hover:bg-error-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
                <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />Delete
              </button>
              <button onClick={handleEdit}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
                <Pencil size={14} strokeWidth={1.5} aria-hidden="true" />Edit
              </button>
            </>
          )}
          {isLeader && request.status !== 'closed' && (
            <button onClick={handleCloseRequest} disabled={closing}
              className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">
              {closing ? 'Closing…' : 'Close Request'}
            </button>
          )}
        </div>
      </div>
    </dialog>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────

export function PrayerRequestsPage() {
  const { token, user } = useOutletContext<{ token: string; user: User }>()
  const isLeader = LEADER_ROLES.includes(user.role as typeof LEADER_ROLES[number])

  const [requests, setRequests]           = useState<PrayerRequest[]>([])
  const [meta, setMeta]                   = useState<{ current_page: number; last_page: number; total: number } | null>(null)
  const [page, setPage]                   = useState(1)
  const [search, setSearch]               = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter]   = useState('')
  const [loading, setLoading]             = useState(true)
  const [error, setError]                 = useState('')
  const [showForm, setShowForm]           = useState(false)
  const [editing, setEditing]             = useState<PrayerRequest | null>(null)
  const [detailRequest, setDetailRequest] = useState<PrayerRequest | null>(null)
  const [saving, setSaving]               = useState(false)
  const [formDirty, setFormDirty]         = useState(false)

  const { confirm, dialog }     = useConfirm()
  const { toast, toastElements } = useToast()
  const { showUndo, undoToastElement } = useUndoToast()

  const canMutate = (req: PrayerRequest) => isLeader || req.created_by === user.id

  function submittedBy(req: PrayerRequest) {
    if (req.anonymous && !isLeader) return 'Anonymous'
    return req.creator?.name ?? '—'
  }

  // debounce search → debouncedSearch
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(t)
  }, [search])

  // reset page on filter change
  useEffect(() => { setPage(1) }, [debouncedSearch, statusFilter])

  const load = useCallback(() => {
    const params: Record<string, string> = { page: String(page) }
    if (debouncedSearch) params.search = debouncedSearch
    if (statusFilter)    params.status = statusFilter
    setLoading(true)
    setError('')
    fetchPrayerRequests(token, params)
      .then(r => { setRequests(r.data); setMeta(r.meta) })
      .catch(err => { setError(err instanceof Error ? err.message : 'Failed to load'); setRequests([]) })
      .finally(() => setLoading(false))
  }, [token, debouncedSearch, statusFilter, page])

  useEffect(() => { void Promise.resolve().then(load) }, [load])

  function closeForm() { setShowForm(false); setEditing(null); setFormDirty(false) }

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
      closeForm()
      load()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(req: PrayerRequest) {
    const ok = await confirm(`Delete "${req.title}"?`)
    if (!ok) return
    setRequests(prev => prev.filter(r => r.id !== req.id))
    showUndo(
      `${req.title} deleted`,
      () => setRequests(prev => [...prev, req]),
      async () => {
        try {
          await deletePrayerRequest(token, req.id)
        } catch (err: unknown) {
          const status = (err as { status?: number }).status
          if (status === 403) {
            setError('You do not have permission to delete this request.')
          } else {
            setError('Failed to delete prayer request.')
          }
          load()
        }
      }
    )
  }

  function openEdit(req: PrayerRequest) { setEditing(req); setShowForm(true) }
  function clearFilters() { setSearch(''); setStatusFilter('') }

  return (
    <div className="space-y-4">
      {dialog}
      {toastElements}
      {undoToastElement}

      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-ink">Prayer Requests</h1>
        <button onClick={() => { setEditing(null); setShowForm(true) }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
          <Plus size={18} strokeWidth={1.5} aria-hidden="true" />Add Request
        </button>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      {/* Search + filter */}
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[10rem] flex-1">
          <label htmlFor="pr-search" className="sr-only">Search prayer requests</label>
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input id="pr-search" type="search" placeholder="Search title or description…" value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full rounded-lg border border-input-border bg-bg py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
          <option value="">All statuses</option>
          {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      {/* Form modal */}
      {showForm && (
        <FormModal title={editing ? 'Edit Prayer Request' : 'New Prayer Request'} onClose={closeForm} dirty={formDirty}>
          <PrayerRequestForm request={editing} isLeader={isLeader} onSave={handleSave} onCancel={closeForm} saving={saving} onDirtyChange={setFormDirty} />
        </FormModal>
      )}

      {/* Detail modal */}
      {detailRequest && (
        <PrayerRequestDetailModal
          request={detailRequest}
          isLeader={isLeader}
          canMutate={canMutate(detailRequest)}
          token={token}
          onClose={() => setDetailRequest(null)}
          onEdit={() => { setDetailRequest(null); openEdit(detailRequest) }}
          onDelete={() => { setDetailRequest(null); void handleDelete(detailRequest) }}
          onLoad={load}
        />
      )}

      {/* Body */}
      {loading ? (
        <div className="overflow-x-auto rounded-xl border border-surface-border bg-bg shadow-card">
          <MemberTableSkeleton />
        </div>
      ) : requests.length === 0 && !debouncedSearch && !statusFilter ? (
        <EmptyState
          title="No prayer requests yet"
          description="Add a request to guide prayer and follow-up ministry."
          actionLabel="Add Request"
          onAction={() => { setEditing(null); setShowForm(true) }}
        />
      ) : requests.length === 0 ? (
        <div className="rounded-xl border border-surface-border bg-bg p-8 text-center shadow-card">
          <p className="text-sm font-semibold text-ink">No prayer requests match your filters</p>
          <button onClick={clearFilters}
            className="mt-4 rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
            Clear filters
          </button>
        </div>
      ) : (
        <Table>
          <TableHead>
            <tr>
              <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-muted">Title</th>
              <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-muted">Category</th>
              <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-muted">Status</th>
              <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-muted">Submitted By</th>
              <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-muted">Date</th>
              <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-muted">Actions</th>
            </tr>
          </TableHead>
          <tbody className="divide-y divide-surface-divider">
            {requests.map(req => {
              const sm = statusMeta(req.status)
              const mutable = canMutate(req)
              return (
                <TableRow key={req.id} clickable onClick={() => setDetailRequest(req)}>
                  <TableCell maxW="max-w-[260px]" truncate>
                    <span className="flex items-center gap-1.5">
                      <span className="text-sm font-medium text-ink transition-colors group-hover:text-primary">{req.title}</span>
                      {req.visibility === 'leaders_only' && (
                        <EyeOff size={13} strokeWidth={1.5} className="shrink-0 text-muted" aria-label="Leaders only" />
                      )}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted">{categoryLabel(req.category)}</TableCell>
                  <TableCell>
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${sm.className}`}>{sm.label}</span>
                  </TableCell>
                  <TableCell className="text-muted">{submittedBy(req)}</TableCell>
                  <TableCell className="text-muted">{fmtDate(req.created_at)}</TableCell>
                  <td className="space-x-1 px-4 py-3 text-right" onClick={e => e.stopPropagation()}>
                    <button
                      onClick={() => openEdit(req)}
                      disabled={!mutable}
                      aria-disabled={!mutable}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded px-3 py-2 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Pencil size={14} strokeWidth={1.5} aria-hidden="true" />Edit
                    </button>
                    <button
                      onClick={() => void handleDelete(req)}
                      disabled={!mutable}
                      aria-disabled={!mutable}
                      className="inline-flex min-h-[44px] items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />Delete
                    </button>
                  </td>
                </TableRow>
              )
            })}
          </tbody>
        </Table>
      )}

      {/* Pagination */}
      {(meta?.last_page ?? 1) > 1 && (
        <div className="flex items-center justify-end gap-2">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} aria-label="Previous page"
            className="rounded p-1 text-muted hover:text-ink disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
            <ChevronLeft size={18} strokeWidth={1.5} />
          </button>
          <span className="text-sm text-muted">Page {page} of {meta?.last_page}</span>
          <button onClick={() => setPage(p => Math.min(meta?.last_page ?? 1, p + 1))} disabled={page === meta?.last_page} aria-label="Next page"
            className="rounded p-1 text-muted hover:text-ink disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
            <ChevronRight size={18} strokeWidth={1.5} />
          </button>
        </div>
      )}
    </div>
  )
}
