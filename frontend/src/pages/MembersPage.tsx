import { useState, useEffect, useCallback } from 'react'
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
import { useConfirm, ErrorBanner, FieldError, parseValidationErrors, MemberTableSkeleton, EmptyState, GrowthHistory, MemberDetailModal } from '../lib/ui'
import { Plus, Pencil, Trash2, Search } from 'lucide-react'

function MemberForm({ member, groups, onSave, onCancel, saving }: {
  member?: Member | null
  groups: Group[]
  onSave: (payload: MemberPayload) => Promise<void>
  onCancel: () => void
  saving: boolean
}) {
  const [form, setForm] = useState<MemberPayload>({
    name: member?.name ?? '',
    phone: member?.phone ?? '',
    email: member?.email ?? '',
    status: member?.status ?? 'visitor',
    group_id: member?.group_id ?? null,
    growth_stage: member?.growth_stage ?? 'new',
    growth_stage_note: null,
    notes: member?.notes ?? '',
  })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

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
          <select id="member-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as MemberPayload['status'] })} className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${fieldErrors.status ? 'border-error' : 'border-input-border'}`}>
            {Object.entries(STATUSES).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <FieldError message={fieldErrors.status} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="member-group" className="mb-1 block text-sm font-medium text-ink">Group</label>
          <select id="member-group" value={form.group_id ?? ''} onChange={(e) => setForm({ ...form, group_id: e.target.value ? Number(e.target.value) : null })} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
            <option value="">None</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="member-stage" className="mb-1 block text-sm font-medium text-ink">Growth Stage</label>
          <select id="member-stage" value={form.growth_stage} onChange={(e) => setForm({ ...form, growth_stage: e.target.value as MemberPayload['growth_stage'], growth_stage_note: null })} className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${fieldErrors.growth_stage ? 'border-error' : 'border-input-border'}`}>
            {Object.entries(GROWTH_STAGES).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <FieldError message={fieldErrors.growth_stage} />
        </div>
      </div>
      {stageChanged && (
        <div>
          <label htmlFor="member-stage-note" className="mb-1 block text-sm font-medium text-primary-text">Why this stage change?</label>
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

export function MembersPage({ token }: { token: string }) {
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
  const { confirm, dialog } = useConfirm()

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

  // Reset pagination when filters change
  useEffect(() => { setShowCount(50) }, [debouncedSearch, filterStatus, filterStage])

  // Debounce search: 300ms delay
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  async function startEditing(m: Member) {
    const full = await fetchMember(token, m.id)
    setEditing(full)
    setShowForm(true)
  }

  async function startViewing(m: Member) {
    try {
      const full = await fetchMember(token, m.id)
      setViewing(full)
      setShowDetail(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load member details')
    }
  }

  async function handleSave(payload: MemberPayload) {
    setSaving(true)
    try {
      if (editing) {
        const updated = await updateMember(token, editing.id, payload)
        setEditing(updated)
      } else {
        await createMember(token, payload)
        setShowForm(false)
        setEditing(null)
      }
      load()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    const ok = await confirm('Delete this member? This action cannot be undone.')
    if (!ok) return
    try {
      await deleteMember(token, id)
      load()
    } catch {
      setError('Failed to delete member.')
    }
  }

  return (
    <div className="space-y-4">
      {dialog}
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
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input type="text" placeholder="Search name, phone, email…" value={search} onChange={(e) => setSearch(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg pl-9 pr-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
        </div>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
          <option value="">All statuses</option>
          {Object.entries(STATUSES).map(([k, { label }]) => <option key={k} value={k}>{label}</option>)}
        </select>
        <select value={filterStage} onChange={(e) => setFilterStage(e.target.value)} className="rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
          <option value="">All stages</option>
          {Object.entries(GROWTH_STAGES).map(([k, { label }]) => <option key={k} value={k}>{label}</option>)}
        </select>
      </div>

      {showForm && (
        <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
          <h2 className="mb-4 text-sm font-semibold text-ink">{editing ? 'Edit Member' : 'New Member'}</h2>
          <MemberForm member={editing} groups={groups} onSave={handleSave} onCancel={() => { setShowForm(false); setEditing(null) }} saving={saving} />
          {editing?.growth_logs && editing.growth_logs.length > 0 && (
            <div className="mt-5 pt-4 border-t border-surface-divider">
              <h3 className="mb-3 text-sm font-semibold text-ink">Growth History</h3>
              <GrowthHistory logs={editing.growth_logs} />
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="overflow-x-auto rounded-xl border border-surface-border bg-bg shadow-card">
          <MemberTableSkeleton />
        </div>
      ) : members.length === 0 && !debouncedSearch && !filterStatus && !filterStage ? (
        <EmptyState title="No members yet" description="Add your first member to start tracking your church community." actionLabel="Add Member" onAction={() => { setEditing(null); setShowForm(true) }} />
      ) : members.length === 0 ? (
        <p className="text-sm text-muted">No members match your filters.</p>
      ) : (<>
        {/* Mobile card list */}
        <div className="space-y-3 sm:hidden">
          {members.slice(0, showCount).map((m) => (
            <div key={m.id} className="rounded-xl border border-surface-border bg-bg p-4 shadow-card">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <button onClick={() => startViewing(m)} className="text-sm font-semibold text-ink truncate hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded">{m.name}</button>
                  <p className="text-xs text-muted">{m.phone}</p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => startEditing(m)} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Pencil size={14} strokeWidth={1.5} />Edit</button>
                  <button onClick={() => handleDelete(m.id)} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STATUSES[m.status].bg} ${STATUSES[m.status].text}`}>{STATUSES[m.status].label}</span>
                <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${GROWTH_STAGES[m.growth_stage].bg} ${GROWTH_STAGES[m.growth_stage].text}`}>{GROWTH_STAGES[m.growth_stage].label}</span>
                <span className="text-xs text-muted">{m.group?.name ?? '—'}</span>
              </div>
              {m.latest_growth_log && (
                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
                  {m.latest_growth_log.old_stage ? (
                    <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-medium ${GROWTH_STAGES[m.latest_growth_log.old_stage].bg} ${GROWTH_STAGES[m.latest_growth_log.old_stage].text}`}>{GROWTH_STAGES[m.latest_growth_log.old_stage].label}</span>
                  ) : null}
                  <span>→</span>
                  <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-medium ${GROWTH_STAGES[m.latest_growth_log.new_stage].bg} ${GROWTH_STAGES[m.latest_growth_log.new_stage].text}`}>{GROWTH_STAGES[m.latest_growth_log.new_stage].label}</span>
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
                <th className="px-4 py-3 text-left font-medium text-muted">Name</th>
                <th className="px-4 py-3 text-left font-medium text-muted">Phone</th>
                <th className="px-4 py-3 text-left font-medium text-muted">Status</th>
                <th className="px-4 py-3 text-left font-medium text-muted">Stage</th>
                <th className="px-4 py-3 text-left font-medium text-muted">Group</th>
                <th className="px-4 py-3 text-right font-medium text-muted">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-divider">
              {members.slice(0, showCount).map((m) => (
                <tr key={m.id} className="hover:bg-surface-hover">
                  <td className="px-4 py-3 min-w-0 max-w-[200px]"><button onClick={() => startViewing(m)} className="text-ink truncate hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded text-sm">{m.name}</button></td>
                  <td className="px-4 py-3 text-muted">{m.phone}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STATUSES[m.status].bg} ${STATUSES[m.status].text}`}>{STATUSES[m.status].label}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${GROWTH_STAGES[m.growth_stage].bg} ${GROWTH_STAGES[m.growth_stage].text}`}>{GROWTH_STAGES[m.growth_stage].label}</span>
                    {m.latest_growth_log && (
                      <div className="mt-1 flex items-center gap-1 text-[11px] text-muted">
                        {m.latest_growth_log.old_stage ? (
                          <span className={`rounded-full px-1.5 py-0.5 font-medium ${GROWTH_STAGES[m.latest_growth_log.old_stage].bg} ${GROWTH_STAGES[m.latest_growth_log.old_stage].text}`}>{GROWTH_STAGES[m.latest_growth_log.old_stage].label}</span>
                        ) : null}
                        <span>→</span>
                        <span className={`rounded-full px-1.5 py-0.5 font-medium ${GROWTH_STAGES[m.latest_growth_log.new_stage].bg} ${GROWTH_STAGES[m.latest_growth_log.new_stage].text}`}>{GROWTH_STAGES[m.latest_growth_log.new_stage].label}</span>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted min-w-0 max-w-[150px] truncate">{m.group?.name ?? '—'}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button onClick={() => startEditing(m)} className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[28px]"><Pencil size={14} strokeWidth={1.5} />Edit</button>
                    <button onClick={() => handleDelete(m.id)} className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[28px]"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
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
