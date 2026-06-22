import { useState, useEffect, useCallback, useRef } from 'react'
import { useOutletContext, useLocation, useNavigate } from 'react-router-dom'
import {
  fetchMembers,
  fetchMember,
  createMember,
  updateMember,
  deleteMember,
  fetchGroups,
  type Member,
  type MemberPayload,
  type Group,
  STATUSES,
  GROWTH_STAGES,
} from '../lib/api'
import { useConfirm, useToast, useUndoToast, ErrorBanner, FieldError, parseValidationErrors, MemberTableSkeleton, EmptyState, GrowthHistory, MemberDetailModal, FormModal, GrowthPathPopover, SearchableSelect } from '../lib/ui'
import { Plus, Pencil, Trash2, Search, ArrowUpDown, Loader2, X } from 'lucide-react'

type SortKey = 'name' | 'status' | 'growth_stage' | 'group'
type SortDir = 'asc' | 'desc'

function MemberForm({ member, groups, members, onSave, onCancel, saving, onDirtyChange }: {
  member?: Member | null
  groups: Group[]
  members: Member[]
  onSave: (payload: MemberPayload) => Promise<void>
  onCancel: () => void
  saving: boolean
  onDirtyChange?: (dirty: boolean) => void
}) {
  const [form, setForm] = useState<MemberPayload>({
    name: member?.name ?? '',
    phone: member?.phone ?? '',
    email: member?.email ?? '',
    status: member?.status ?? 'visitor',
    group_id: member?.group_id ?? null,
    leader_id: member?.leader_id ?? null,
    growth_stage: member?.growth_stage ?? 'new',
    growth_stage_note: null,
    notes: member?.notes ?? '',
  })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const initialRef = useRef(JSON.stringify(form))

  useEffect(() => {
    const isDirty = JSON.stringify(form) !== initialRef.current
    onDirtyChange?.(isDirty)
  }, [form, onDirtyChange])

  const stageChanged = member && form.growth_stage !== member.growth_stage

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFieldErrors({})
    try {
      await onSave(form)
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
          <label htmlFor="member-name" className="mb-1 block text-sm font-medium text-ink">Name</label>
          <input id="member-name" type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${fieldErrors.name ? 'border-error' : 'border-input-border'}`} required aria-describedby={fieldErrors.name ? 'member-name-error' : undefined} />
          <FieldError message={fieldErrors.name} id="member-name-error" />
        </div>
        <div>
          <label htmlFor="member-phone" className="mb-1 block text-sm font-medium text-ink">Phone</label>
          <input id="member-phone" type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${fieldErrors.phone ? 'border-error' : 'border-input-border'}`} required aria-describedby={fieldErrors.phone ? 'member-phone-error' : undefined} />
          <FieldError message={fieldErrors.phone} id="member-phone-error" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="member-email" className="mb-1 block text-sm font-medium text-ink">Email</label>
          <input id="member-email" type="email" value={form.email ?? ''} onChange={(e) => setForm({ ...form, email: e.target.value || null })} className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${fieldErrors.email ? 'border-error' : 'border-input-border'}`} aria-describedby={fieldErrors.email ? 'member-email-error' : undefined} />
          <FieldError message={fieldErrors.email} id="member-email-error" />
        </div>
        <div>
          <label htmlFor="member-status" className="mb-1 block text-sm font-medium text-ink">Status</label>
          <select id="member-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as MemberPayload['status'] })} className={`w-full rounded-lg border bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${fieldErrors.status ? 'border-error' : 'border-input-border'}`}>
            {Object.entries(STATUSES).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <FieldError message={fieldErrors.status} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="member-group" className="mb-1 block text-sm font-medium text-ink">Group</label>
          <select id="member-group" value={form.group_id ?? ''} onChange={(e) => setForm({ ...form, group_id: e.target.value ? Number(e.target.value) : null })} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
            <option value="">None</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
        <SearchableSelect
          items={members.filter(m => m.id !== member?.id).map(m => ({ id: m.id, name: m.name }))}
          value={form.leader_id ?? null}
          onChange={(id) => setForm({ ...form, leader_id: id })}
          label="Leader (Upline)"
          inputId="member-leader"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="member-stage" className="mb-1 block text-sm font-medium text-ink">Growth Stage</label>
          <select id="member-stage" value={form.growth_stage} onChange={(e) => setForm({ ...form, growth_stage: e.target.value as MemberPayload['growth_stage'], growth_stage_note: null })} className={`w-full rounded-lg border bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${fieldErrors.growth_stage ? 'border-error' : 'border-input-border'}`}>
            {Object.entries(GROWTH_STAGES).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <FieldError message={fieldErrors.growth_stage} />
        </div>
      </div>
      {stageChanged && (
        <div>
          <label htmlFor="member-stage-note" className="mb-1 block text-sm font-medium text-primary-text">What changed in their journey?</label>
          <p className="text-xs text-muted mb-1.5">You moved this person from {GROWTH_STAGES[member!.growth_stage].label} to {GROWTH_STAGES[form.growth_stage].label}. A brief note helps others understand the change.</p>
          <textarea id="member-stage-note" value={form.growth_stage_note ?? ''} onChange={(e) => setForm({ ...form, growth_stage_note: e.target.value || null })} rows={2} placeholder="e.g. Completed foundation class, stepped into leadership…" className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
        </div>
      )}
      <div>
        <label htmlFor="member-notes" className="mb-1 block text-sm font-medium text-ink">Notes</label>
        <textarea id="member-notes" value={form.notes ?? ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} rows={3} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">Cancel</button>
        <button type="submit" disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">{saving ? 'Saving…' : member ? 'Update' : 'Add Member'}</button>
      </div>
    </form>
  )
}

export function MembersPage() {
  const { token } = useOutletContext<{ token: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const [members, setMembers] = useState<Member[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterStage, setFilterStage] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Member | null>(null)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCount, setShowCount] = useState(50)
  const [viewing, setViewing] = useState<Member | null>(null)
  const [showDetail, setShowDetail] = useState(false)
  const [sortKey, setSortKey] = useState<SortKey>('name')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [loadingId, setLoadingId] = useState<number | null>(null)
  const [formDirty, setFormDirty] = useState(false)
  const { confirm, dialog } = useConfirm()
  const { toast, toastElements } = useToast()
  const { showUndo, undoToastElement } = useUndoToast()

  const load = useCallback(() => {
    const params: Record<string, string> = {}
    if (debouncedSearch) params.search = debouncedSearch
    if (filterStatus) params.status = filterStatus
    if (filterStage) params.growth_stage = filterStage

    setLoading(true)
    setError('')
    fetchMembers(token, params)
      .then(setMembers)
      .catch((err) => { setError(err instanceof Error ? err.message : 'Failed to load members'); setMembers([]) })
      .finally(() => setLoading(false))
  }, [token, debouncedSearch, filterStatus, filterStage])

  useEffect(() => { load() }, [load])
  useEffect(() => { fetchGroups(token).then(setGroups).catch(() => setGroups([])) }, [token])

  useEffect(() => { setShowCount(50) }, [debouncedSearch, filterStatus, filterStage])

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    const state = location.state as { openMemberId?: number; openForEdit?: boolean } | null
    if (!state?.openMemberId) return

    const memberId = state.openMemberId
    const forEdit = state.openForEdit ?? false
    navigate(location.pathname, { replace: true, state: null })

    fetchMember(token, memberId)
      .then((full) => {
        if (forEdit) {
          setEditing(full)
          setFormDirty(false)
          setShowForm(true)
        } else {
          setViewing(full)
          setShowDetail(true)
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load member')
      })
  }, [location.state, location.pathname, navigate, token])

  function sortAria(key: SortKey): 'none' | 'ascending' | 'descending' {
    if (sortKey !== key) return 'none'
    return sortDir === 'asc' ? 'ascending' : 'descending'
  }

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  const sortedMembers = [...members].sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1
    if (sortKey === 'name') return dir * a.name.localeCompare(b.name)
    if (sortKey === 'status') return dir * a.status.localeCompare(b.status)
    if (sortKey === 'growth_stage') return dir * a.growth_stage.localeCompare(b.growth_stage)
    if (sortKey === 'group') return dir * (a.group?.name ?? '').localeCompare(b.group?.name ?? '')
    return 0
  })

  async function startEditing(m: Member) {
    if (loadingId) return
    setLoadingId(m.id)
    try {
      const full = await fetchMember(token, m.id)
      setEditing(full)
      setFormDirty(false)
      setShowForm(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load member for editing')
    } finally {
      setLoadingId(null)
    }
  }

  async function startViewing(m: Member) {
    if (loadingId) return
    setLoadingId(m.id)
    try {
      const full = await fetchMember(token, m.id)
      setViewing(full)
      setShowDetail(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load member details')
    } finally {
      setLoadingId(null)
    }
  }

  async function handleSave(payload: MemberPayload) {
    setSaving(true)
    try {
      if (editing) {
        await updateMember(token, editing.id, payload)
        toast('Member updated')
      } else {
        await createMember(token, payload)
        toast('Member added')
      }
      setShowForm(false)
      setEditing(null)
      load()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    const member = members.find((m) => m.id === id)
    const name = member?.name ?? 'this member'
    const ok = await confirm(`Delete ${name}? Their record, growth history, and notes will be permanently removed.`)
    if (!ok) return

    setMembers((prev) => prev.filter((m) => m.id !== id))
    showUndo(
      `${name} deleted`,
      () => { setMembers((prev) => member ? [...prev, member] : prev) },
      async () => {
        try {
          await deleteMember(token, id)
        } catch {
          setError('Failed to delete member.')
          load()
        }
      }
    )
  }

  function clearFilters() {
    setSearch('')
    setFilterStatus('')
    setFilterStage('')
  }

  return (
    <div className="space-y-4">
      {dialog}
      {toastElements}
      {undoToastElement}
      {showDetail && viewing && (
        <MemberDetailModal
          member={viewing}
          onClose={() => { setViewing(null); setShowDetail(false) }}
          onEdit={() => { setEditing(viewing); setShowDetail(false); setShowForm(true) }}
        />
      )}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-ink">Members</h1>
        <button onClick={() => { setEditing(null); setShowForm(true) }} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Plus size={18} strokeWidth={1.5} />Add Member</button>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      <div className="flex flex-wrap gap-2">
        <div className="min-w-[10rem] flex-1 relative">
          <label htmlFor="members-search" className="sr-only">Search members</label>
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input id="members-search" type="search" placeholder="Search name, phone, email…" value={search} onChange={(e) => setSearch(e.target.value)} className={`w-full rounded-lg border bg-bg pl-9 pr-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${search ? 'border-primary' : 'border-input-border'}`} />
        </div>
        <div>
          <label htmlFor="members-filter-status" className="sr-only">Filter by status</label>
          <select id="members-filter-status" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className={`rounded-lg border bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${filterStatus ? 'border-primary' : 'border-input-border'}`}>
            <option value="">All statuses</option>
            {Object.entries(STATUSES).map(([k, { label }]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="members-filter-stage" className="sr-only">Filter by growth stage</label>
          <select id="members-filter-stage" value={filterStage} onChange={(e) => setFilterStage(e.target.value)} className={`rounded-lg border bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${filterStage ? 'border-primary' : 'border-input-border'}`}>
            <option value="">All stages</option>
            {Object.entries(GROWTH_STAGES).map(([k, { label }]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </div>
      </div>

      {(debouncedSearch || filterStatus || filterStage) && members.length > 0 && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted">{members.length} result{members.length === 1 ? '' : 's'}</span>
          <div className="flex flex-wrap gap-1.5">
            {debouncedSearch && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-0.5 text-xs font-medium text-primary-text">
                Search: {debouncedSearch}
                <button onClick={() => setSearch('')} className="hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded" aria-label="Clear search"><X size={12} strokeWidth={1.5} /></button>
              </span>
            )}
            {filterStatus && (
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUSES[filterStatus as Member['status']].bg} ${STATUSES[filterStatus as Member['status']].text}`}>
                {STATUSES[filterStatus as Member['status']].label}
                <button onClick={() => setFilterStatus('')} className="hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded" aria-label="Clear status filter"><X size={12} strokeWidth={1.5} /></button>
              </span>
            )}
            {filterStage && (
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${GROWTH_STAGES[filterStage as Member['growth_stage']].bg} ${GROWTH_STAGES[filterStage as Member['growth_stage']].text}`}>
                {GROWTH_STAGES[filterStage as Member['growth_stage']].label}
                <button onClick={() => setFilterStage('')} className="hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded" aria-label="Clear stage filter"><X size={12} strokeWidth={1.5} /></button>
              </span>
            )}
          </div>
          <button onClick={clearFilters} className="text-xs text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded underline">Clear all</button>
        </div>
      )}

      {showForm && (
        <FormModal title={editing ? 'Edit Member' : 'New Member'} onClose={() => { setShowForm(false); setEditing(null); setFormDirty(false) }} dirty={formDirty}>
          <MemberForm member={editing} groups={groups} members={members} onSave={handleSave} onCancel={() => { setShowForm(false); setEditing(null); setFormDirty(false) }} saving={saving} onDirtyChange={setFormDirty} />
          {editing?.growth_logs && editing.growth_logs.length > 0 && (
            <div className="mt-5 pt-4 border-t border-surface-divider">
              <h3 className="mb-3 text-sm font-semibold text-ink">Growth History</h3>
              <GrowthHistory logs={editing.growth_logs} />
            </div>
          )}
        </FormModal>
      )}

      {loading ? (
        <div className="overflow-x-auto rounded-xl border border-surface-border bg-bg shadow-card"><MemberTableSkeleton /></div>
      ) : members.length === 0 && !debouncedSearch && !filterStatus && !filterStage ? (
          <EmptyState title="No members yet" description="Add your first member to start tracking your church community." actionLabel="Add Member" onAction={() => { setEditing(null); setShowForm(true) }} />
        ) : members.length === 0 ? (
          <div className="rounded-xl border border-surface-border bg-bg p-8 shadow-card text-center">
            <h2 className="text-sm font-semibold text-ink">No members match your filters</h2>
            <p className="mt-1 text-sm text-muted">Try adjusting your search or filters to find what you're looking for.</p>
            <button onClick={clearFilters} className="mt-4 rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Clear filters</button>
          </div>
        ) : (<>
          {/* Mobile card list */}
          <div className="space-y-3 sm:hidden">
            {sortedMembers.slice(0, showCount).map((m) => (
              <div key={m.id} className={`rounded-xl border border-surface-border bg-bg p-4 shadow-card ${loadingId === m.id ? 'opacity-60' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <button onClick={() => startViewing(m)} disabled={loadingId === m.id} className="text-sm font-medium text-primary-text truncate hover:text-primary-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded disabled:opacity-60">{m.name}</button>
                    <p className="text-xs text-muted">{m.phone}</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button onClick={() => startEditing(m)} disabled={loadingId === m.id} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px] disabled:opacity-60">
                      {loadingId === m.id ? <Loader2 size={14} strokeWidth={1.5} className="animate-spin" /> : <Pencil size={14} strokeWidth={1.5} />}Edit
                    </button>
                    <button onClick={() => handleDelete(m.id)} disabled={loadingId === m.id} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px] disabled:opacity-60"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUSES[m.status].bg} ${STATUSES[m.status].text}`}>{STATUSES[m.status].label}</span>
                  <GrowthPathPopover currentStage={m.growth_stage} />
                  <span className="text-xs text-muted">{m.group?.name ?? '—'}</span>
                  {m.leader && <span className="text-xs text-muted">↑ {m.leader.name}</span>}
                </div>
                {m.latest_growth_log && (
                  <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
                    {m.latest_growth_log.old_stage ? (
                      <span className={`rounded-full px-1.5 py-0.5 text-xs font-medium ${GROWTH_STAGES[m.latest_growth_log.old_stage].bg} ${GROWTH_STAGES[m.latest_growth_log.old_stage].text}`}>{GROWTH_STAGES[m.latest_growth_log.old_stage].label}</span>
                    ) : null}
                    <span>→</span>
                    <span className={`rounded-full px-1.5 py-0.5 text-xs font-medium ${GROWTH_STAGES[m.latest_growth_log.new_stage].bg} ${GROWTH_STAGES[m.latest_growth_log.new_stage].text}`}>{GROWTH_STAGES[m.latest_growth_log.new_stage].label}</span>
                    {m.latest_growth_log.notes && <span className="truncate max-w-[120px]">{m.latest_growth_log.notes}</span>}
                  </div>
                )}
              </div>
            ))}
          </div>
          {/* Desktop table */}
          <div className="hidden sm:block overflow-x-auto rounded-xl border border-surface-border bg-bg shadow-card">
            <table className="w-full text-sm">
              <thead className="border-b border-surface-divider bg-surface">
                <tr>
                  <th scope="col" className="px-4 py-3 text-left font-medium text-muted" aria-sort={sortAria('name')}><button onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded">Name <ArrowUpDown size={12} strokeWidth={1.5} className={sortKey === 'name' ? 'text-primary' : 'text-muted'} /></button></th>
                  <th scope="col" className="px-4 py-3 text-left font-medium text-muted">Phone</th>
                  <th scope="col" className="px-4 py-3 text-left font-medium text-muted" aria-sort={sortAria('status')}><button onClick={() => toggleSort('status')} className="inline-flex items-center gap-1 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded">Status <ArrowUpDown size={12} strokeWidth={1.5} className={sortKey === 'status' ? 'text-primary' : 'text-muted'} /></button></th>
                  <th scope="col" className="px-4 py-3 text-left font-medium text-muted" aria-sort={sortAria('growth_stage')}><button onClick={() => toggleSort('growth_stage')} className="inline-flex items-center gap-1 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded">Stage <ArrowUpDown size={12} strokeWidth={1.5} className={sortKey === 'growth_stage' ? 'text-primary' : 'text-muted'} /></button></th>
                  <th scope="col" className="px-4 py-3 text-left font-medium text-muted" aria-sort={sortAria('group')}><button onClick={() => toggleSort('group')} className="inline-flex items-center gap-1 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded">Group <ArrowUpDown size={12} strokeWidth={1.5} className={sortKey === 'group' ? 'text-primary' : 'text-muted'} /></button></th>
                  <th scope="col" className="px-4 py-3 text-left font-medium text-muted">Leader</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium text-muted">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-divider">
                {sortedMembers.slice(0, showCount).map((m) => (
                  <tr 
                    key={m.id} 
                    onClick={() => startViewing(m)}
                    className={`group cursor-pointer hover:bg-surface-hover transition-colors ${loadingId === m.id ? 'opacity-60' : ''}`}
                  >
                    <td className="px-4 py-3 min-w-0 max-w-[200px]">
                      <span className="text-sm font-medium text-ink group-hover:text-primary group-hover:underline transition-colors truncate">
                        {m.name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted">{m.phone}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUSES[m.status].bg} ${STATUSES[m.status].text}`}>{STATUSES[m.status].label}</span>
                    </td>
                    <td className="px-4 py-3" onClick={(evt) => evt.stopPropagation()}>
                      <GrowthPathPopover currentStage={m.growth_stage} />
                      {m.latest_growth_log && (
                        <div className="mt-1 flex items-center gap-1 text-xs text-muted">
                          {m.latest_growth_log.old_stage ? (
                            <span className={`rounded-full px-1.5 py-0.5 text-xs font-medium ${GROWTH_STAGES[m.latest_growth_log.old_stage].bg} ${GROWTH_STAGES[m.latest_growth_log.old_stage].text}`}>{GROWTH_STAGES[m.latest_growth_log.old_stage].label}</span>
                          ) : null}
                          <span>→</span>
                          <span className={`rounded-full px-1.5 py-0.5 text-xs font-medium ${GROWTH_STAGES[m.latest_growth_log.new_stage].bg} ${GROWTH_STAGES[m.latest_growth_log.new_stage].text}`}>{GROWTH_STAGES[m.latest_growth_log.new_stage].label}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted min-w-0 max-w-[150px] truncate">{m.group?.name ?? '—'}</td>
                    <td className="px-4 py-3 text-muted min-w-0 max-w-[150px] truncate">{m.leader?.name ?? '—'}</td>
                    <td className="px-4 py-3 text-right space-x-2" onClick={(evt) => evt.stopPropagation()}>
                      <button onClick={() => startEditing(m)} disabled={loadingId === m.id} className="inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px] disabled:opacity-60">
                        {loadingId === m.id ? <Loader2 size={14} strokeWidth={1.5} className="animate-spin" /> : <Pencil size={14} strokeWidth={1.5} />}Edit
                      </button>
                      <button onClick={() => handleDelete(m.id)} disabled={loadingId === m.id} className="inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px] disabled:opacity-60"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Pagination footer */}
          {members.length > 50 && (
            <div className="flex items-center justify-between text-sm text-muted">
              <span>Showing {Math.min(showCount, members.length)} of {members.length}</span>
              {showCount < members.length && (
                <button onClick={() => setShowCount((c) => c + 50)} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Load more</button>
              )}
            </div>
          )}
        </>)}
    </div>
  )
}
