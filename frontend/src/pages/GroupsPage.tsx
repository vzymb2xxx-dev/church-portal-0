import { useState, useEffect, useCallback, useRef } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  fetchGroups,
  fetchMembers,
  createGroup,
  updateGroup,
  deleteGroup,
  type Group,
  type GroupPayload,
  type Member,
  STATUSES,
} from '../lib/api'
import { useConfirm, useToast, useUndoToast, ErrorBanner, FieldError, parseValidationErrors, GroupCardSkeleton, EmptyState, FormModal, GrowthPathPopover } from '../lib/ui'
import { Plus, Pencil, Trash2, Search, ChevronDown, ChevronUp } from 'lucide-react'

function GroupForm({ group, members, onSave, onCancel, saving, onDirtyChange }: {
  group?: Group | null
  members: Member[]
  onSave: (payload: GroupPayload) => Promise<void>
  onCancel: () => void
  saving: boolean
  onDirtyChange?: (dirty: boolean) => void
}) {
  const [form, setForm] = useState<GroupPayload>({
    name: group?.name ?? '',
    coordinator_id: group?.coordinator_id ?? null,
    description: group?.description ?? '',
  })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const initialRef = useRef(JSON.stringify(form))

  useEffect(() => {
    const isDirty = JSON.stringify(form) !== initialRef.current
    onDirtyChange?.(isDirty)
  }, [form, onDirtyChange])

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
      <div>
        <label htmlFor="group-name" className="mb-1 block text-sm font-medium text-ink">Group Name</label>
        <input id="group-name" type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${fieldErrors.name ? 'border-error' : 'border-input-border'}`} required aria-describedby={fieldErrors.name ? 'group-name-error' : undefined} />
        <FieldError message={fieldErrors.name} id="group-name-error" />
      </div>
      <div>
        <label htmlFor="group-coordinator" className="mb-1 block text-sm font-medium text-ink">Coordinator</label>
        <select id="group-coordinator" value={form.coordinator_id ?? ''} onChange={(e) => setForm({ ...form, coordinator_id: e.target.value ? Number(e.target.value) : null })} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
          <option value="">None</option>
          {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="group-desc" className="mb-1 block text-sm font-medium text-ink">Description</label>
        <textarea id="group-desc" value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} rows={3} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">Cancel</button>
        <button type="submit" disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">{saving ? 'Saving…' : group ? 'Update' : 'Add Group'}</button>
      </div>
    </form>
  )
}

export function GroupsPage() {
  const { token } = useOutletContext<{ token: string }>()
  const [groups, setGroups] = useState<Group[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Group | null>(null)
  const [saving, setSaving] = useState(false)
  const [expanded, setExpanded] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formDirty, setFormDirty] = useState(false)
  const { confirm, dialog } = useConfirm()
  const { toast, toastElements } = useToast()
  const { showUndo, undoToastElement } = useUndoToast()

  const load = useCallback(() => {
    const params: Record<string, string> = {}
    if (debouncedSearch) params.search = debouncedSearch
    setLoading(true)
    setError('')
    fetchGroups(token, params)
      .then(setGroups)
      .catch((err) => { setError(err instanceof Error ? err.message : 'Failed to load groups'); setGroups([]) })
      .finally(() => setLoading(false))
  }, [token, debouncedSearch])

  useEffect(() => { load() }, [load])
  useEffect(() => { fetchMembers(token).then(setMembers).catch(() => setMembers([])) }, [token])

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  async function handleSave(payload: GroupPayload) {
    setSaving(true)
    try {
      if (editing) {
        await updateGroup(token, editing.id, payload)
        toast('Group updated')
      } else {
        await createGroup(token, payload)
        toast('Group created')
      }
      setShowForm(false)
      setEditing(null)
      load()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    const group = groups.find((g) => g.id === id)
    const name = group?.name ?? 'this group'
    const memberCount = group?.members.length ?? 0
    const ok = await confirm(`Delete ${name}?${memberCount > 0 ? ` ${memberCount} member${memberCount === 1 ? '' : 's'} will lose their group assignment.` : ''}`)
    if (!ok) return

    setGroups((prev) => prev.filter((g) => g.id !== id))
    showUndo(
      `${name} deleted`,
      () => { setGroups((prev) => group ? [...prev, group] : prev) },
      async () => {
        try {
          await deleteGroup(token, id)
        } catch {
          setError('Failed to delete group.')
          load()
        }
      }
    )
  }

  function clearSearch() {
    setSearch('')
  }

  return (
    <div className="space-y-4">
      {dialog}
      {toastElements}
      {undoToastElement}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-ink">Small Groups</h1>
        <button onClick={() => { setEditing(null); setShowForm(true) }} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Plus size={18} strokeWidth={1.5} />Add Group</button>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      <div className="flex flex-wrap gap-2">
        <div className="min-w-[10rem] flex-1 relative">
          <label htmlFor="groups-search" className="sr-only">Search groups</label>
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input id="groups-search" type="search" placeholder="Search by group name…" value={search} onChange={(e) => setSearch(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg pl-9 pr-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
        </div>
      </div>

      {showForm && (
        <FormModal title={editing ? 'Edit Group' : 'New Group'} onClose={() => { setShowForm(false); setEditing(null); setFormDirty(false) }} dirty={formDirty}>
          <GroupForm group={editing} members={members} onSave={handleSave} onCancel={() => { setShowForm(false); setEditing(null); setFormDirty(false) }} saving={saving} onDirtyChange={setFormDirty} />
        </FormModal>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <GroupCardSkeleton key={i} />)}
        </div>
      ) : groups.length === 0 && !debouncedSearch ? (
        <EmptyState title="No groups yet" description="Create your first small group to organize members into communities." actionLabel="Add Group" onAction={() => { setEditing(null); setShowForm(true) }} />
      ) : groups.length === 0 ? (
        <div className="rounded-xl border border-surface-border bg-bg p-8 shadow-card text-center">
          <h2 className="text-sm font-semibold text-ink">No groups match your search</h2>
          <p className="mt-1 text-sm text-muted">Try a different search term to find what you're looking for.</p>
          <button onClick={clearSearch} className="mt-4 rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Clear search</button>
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map((g) => (
            <div key={g.id} className="rounded-xl border border-surface-border bg-bg shadow-card">
              <div className="flex items-center justify-between px-5 py-4">
                <button className="flex items-center gap-2 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded-lg" onClick={() => setExpanded(expanded === g.id ? null : g.id)} aria-expanded={expanded === g.id}>
                  {expanded === g.id ? <ChevronUp size={16} strokeWidth={1.5} className="text-muted shrink-0" /> : <ChevronDown size={16} strokeWidth={1.5} className="text-muted shrink-0" />}
                  <div>
                    <p className="text-sm font-semibold text-ink truncate">{g.name}</p>
                    <p className="text-xs text-muted">
                      {g.coordinator?.name ?? 'No coordinator'} · {g.members.length} members
                    </p>
                  </div>
                </button>
                <div className="space-x-2 shrink-0">
                  <button onClick={() => { setEditing(g); setShowForm(true) }} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Pencil size={14} strokeWidth={1.5} />Edit</button>
                  <button onClick={() => handleDelete(g.id)} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
                </div>
              </div>
              {expanded === g.id && g.members.length > 0 && (
                <div className="border-t border-surface-divider px-5 py-3">
                  {/* Mobile card list */}
                  <div className="space-y-2 sm:hidden">
                    {g.members.map((m) => (
                      <div key={m.id} className="flex items-center gap-2">
                        <span className="text-sm font-medium text-ink">{m.name}</span>
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUSES[m.status].bg} ${STATUSES[m.status].text}`}>{STATUSES[m.status].label}</span>
                        <GrowthPathPopover currentStage={m.growth_stage} />
                      </div>
                    ))}
                  </div>
                  {/* Desktop table */}
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-muted">
                          <th scope="col" className="pb-2 text-left font-medium">Name</th>
                          <th scope="col" className="pb-2 text-left font-medium">Status</th>
                          <th scope="col" className="pb-2 text-left font-medium">Stage</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-surface-divider">
                        {g.members.map((m) => (
                          <tr key={m.id}>
                            <td className="py-2 text-ink">{m.name}</td>
                            <td className="py-2">
                              <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUSES[m.status].bg} ${STATUSES[m.status].text}`}>{STATUSES[m.status].label}</span>
                            </td>
                            <td className="py-2">
                              <GrowthPathPopover currentStage={m.growth_stage} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              {expanded === g.id && g.members.length === 0 && (
                <div className="border-t border-surface-divider px-5 py-3 text-xs text-muted">No members in this group.</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
