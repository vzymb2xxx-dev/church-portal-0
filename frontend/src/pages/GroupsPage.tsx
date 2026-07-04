import { useState, useEffect, useCallback, useRef } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  fetchGroups,
  createGroup,
  updateGroup,
  updateMember,
  deleteGroup,
  type Group,
  type GroupPayload,
  type Member,
  STATUSES,
} from '../lib/api'
import { useConfirm, useToast, useUndoToast, ErrorBanner, FieldError, parseValidationErrors, MemberTableSkeleton, EmptyState, FormModal, SortHeader, Table, TableHead, TableRow, TableCell } from '../lib/ui'
import { Plus, Pencil, Trash2, Search, X, Check, LayoutGrid, List } from 'lucide-react'

function GroupForm({ group, members, onSave, onCancel, saving, onDirtyChange }: {
  group?: Group | null
  members: Member[]
  onSave: (payload: GroupPayload, memberIds: number[]) => Promise<void>
  onCancel: () => void
  saving: boolean
  onDirtyChange?: (dirty: boolean) => void
}) {
  const [form, setForm] = useState<GroupPayload>({
    name: group?.name ?? '',
    coordinator_id: group?.coordinator_id ?? null,
    description: group?.description ?? '',
  })
  const [selectedMemberIds, setSelectedMemberIds] = useState<Set<number>>(
    new Set(group?.members.map(m => m.id) ?? [])
  )
  const [memberSearch, setMemberSearch] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const initialRef = useRef(JSON.stringify({ form, memberIds: [...(group?.members.map(m => m.id) ?? [])].sort() }))

  useEffect(() => {
    const current = JSON.stringify({ form, memberIds: [...selectedMemberIds].sort() })
    onDirtyChange?.(current !== initialRef.current)
  }, [form, selectedMemberIds, onDirtyChange])

  function toggleMember(id: number) {
    setSelectedMemberIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const filteredMembers = memberSearch
    ? members.filter(m => m.name.toLowerCase().includes(memberSearch.toLowerCase()))
    : members

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFieldErrors({})
    try {
      await onSave(form, [...selectedMemberIds])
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
        <textarea id="group-desc" value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} rows={2} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
      </div>

      {/* Member checklist */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-sm font-medium text-ink">Members <span className="text-xs text-muted font-normal">({selectedMemberIds.size} selected)</span></label>
        </div>
        {members.length > 6 && (
          <div className="relative mb-1.5">
            <Search size={13} strokeWidth={1.5} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              id="group-member-search"
              type="search"
              placeholder="Filter members…"
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              className="w-full rounded-lg border border-input-border bg-bg pl-8 pr-3 py-1.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
            />
          </div>
        )}
        <div className="max-h-[12rem] overflow-y-auto rounded-xl border border-surface-border" role="group" aria-label="Member selection">
          {filteredMembers.length === 0 ? (
            <p className="px-3 py-4 text-sm text-muted text-center">
              {members.length === 0 ? 'No members available' : 'No members match your search'}
            </p>
          ) : filteredMembers.map(m => (
            <button
              key={m.id}
              type="button"
              onClick={() => toggleMember(m.id)}
              aria-pressed={selectedMemberIds.has(m.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm text-left transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
                selectedMemberIds.has(m.id) ? 'bg-primary-light text-primary-text font-medium' : 'text-ink'
              }`}
            >
              <span className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition ${
                selectedMemberIds.has(m.id) ? 'border-primary bg-primary' : 'border-input-border'
              }`}>
                {selectedMemberIds.has(m.id) && <Check size={10} strokeWidth={2.5} className="text-bg" />}
              </span>
              <span className="min-w-0 truncate">{m.name}</span>
              <span className={`ml-auto text-xs shrink-0 rounded-full px-1.5 py-0.5 font-medium ${STATUSES[m.status].bg} ${STATUSES[m.status].text}`}>
                {STATUSES[m.status].label}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">Cancel</button>
        <button type="submit" disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">{saving ? 'Saving…' : group ? 'Update Group' : 'Add Group'}</button>
      </div>
    </form>
  )
}

function GroupDetailModal({ group, onClose, onEdit }: { group: Group; onClose: () => void; onEdit?: () => void }) {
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
    onEdit?.()
  }

  return (
    <dialog ref={dialogRef} onClose={handleClose} aria-label="Group details" className="rounded-xl border border-surface-border bg-bg p-0 shadow-card backdrop:bg-ink/30 max-w-[560px] w-full m-auto">
      <div className="px-6 py-5">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-ink">{group.name}</h2>
            <p className="text-xs text-muted mt-0.5">Coordinator: {group.coordinator?.name ?? 'No coordinator'}</p>
          </div>
          <button onClick={handleClose} className="rounded-lg p-1.5 text-muted hover:text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label="Close"><X size={20} strokeWidth={1.5} /></button>
        </div>

        <div className="space-y-4">
          {group.health && (
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="rounded-lg border border-surface-border bg-surface p-3">
                <p className="text-xs text-muted">Members</p>
                <p className="text-lg font-semibold text-ink">{group.health.member_count}</p>
              </div>
              <div className="rounded-lg border border-surface-border bg-surface p-3">
                <p className="text-xs text-muted">Cell attendance</p>
                <p className="text-lg font-semibold text-ink">{group.health.recent_cell_attendance_count}</p>
              </div>
              <div className="rounded-lg border border-surface-border bg-surface p-3">
                <p className="text-xs text-muted">Growing or serving</p>
                <p className="text-lg font-semibold text-ink">{(group.health.growth_stage_mix.growing ?? 0) + (group.health.growth_stage_mix.serving ?? 0) + (group.health.growth_stage_mix.leader_ready ?? 0)}</p>
              </div>
            </div>
          )}

          {group.description && (
            <div className="text-sm">
              <p className="text-xs text-muted mb-1 font-medium">Description</p>
              <div className="rounded-lg border border-surface-border bg-surface p-3 text-ink leading-relaxed">
                {group.description}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-sm font-semibold text-ink mb-2">Members ({group.members.length})</h3>
            <div className="max-h-[16rem] overflow-y-auto rounded-xl border border-surface-border">
              {group.members.length === 0 ? (
                <p className="px-3 py-4 text-sm text-muted text-center">No members in this group.</p>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="bg-surface border-b border-surface-divider sticky top-0 text-xs">
                    <tr>
                      <th scope="col" className="px-4 py-2 font-medium text-muted">Name</th>
                      <th scope="col" className="px-4 py-2 font-medium text-muted">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-divider text-ink">
                    {group.members.map((m) => (
                      <tr key={m.id} className="hover:bg-surface-hover transition-colors">
                        <td className="px-4 py-2 font-medium">{m.name}</td>
                        <td className="px-4 py-2">
                          <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STATUSES[m.status].bg} ${STATUSES[m.status].text}`}>{STATUSES[m.status].label}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-5 pt-4 border-t border-surface-divider flex justify-end gap-2">
          <button onClick={handleClose} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
            Close
          </button>
          {onEdit && (
            <button onClick={handleEdit} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
              <Pencil size={14} strokeWidth={1.5} />Edit Group
            </button>
          )}
        </div>
      </div>
    </dialog>
  )
}

type SortKey = 'name' | 'coordinator' | 'members'
type SortDir = 'asc' | 'desc'

const STAGE_COLORS: Record<string, string> = {
  new:          'bg-surface-hover',
  connected:    'bg-growth-2',
  growing:      'bg-growth-3',
  serving:      'bg-growth-4',
  leader_ready: 'bg-growth-5',
}
const STAGE_LABELS: Record<string, string> = {
  new: 'New', connected: 'Connected', growing: 'Growing',
  serving: 'Serving', leader_ready: 'Leader Ready',
}

function GroupCard({ group, members, onView, onEdit, onDelete }: {
  group: Group
  members: Member[]
  onView: () => void
  onEdit?: () => void
  onDelete?: () => void
}) {
  // Pull richer member data from context (includes growth_stage)
  const groupMembers = members.filter(m => m.group_id === group.id)
  const total = groupMembers.length || group.members.length
  const serving = groupMembers.filter(m => m.growth_stage === 'serving' || m.growth_stage === 'leader_ready').length
  const stageCounts = ['new', 'connected', 'growing', 'serving', 'leader_ready'].map(s => ({
    stage: s,
    count: groupMembers.filter(m => m.growth_stage === s).length,
  }))

  return (
    <div
      onClick={onView}
      className="group relative flex flex-col rounded-xl border border-surface-border bg-bg p-5 shadow-card hover:border-primary/30 hover:shadow-card-hover cursor-pointer transition-all"
    >
      {/* Header */}
      <div className="flex items-start gap-3 mb-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-light text-xs font-bold text-primary-text">
          {group.name.match(/LG\s*(\d+)/)?.[1] ?? '?'}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink group-hover:text-primary transition-colors truncate">{group.name}</p>
          <p className="text-xs text-muted mt-0.5 truncate">
            {group.coordinator?.name ?? <span className="italic">No coordinator</span>}
          </p>
        </div>
        {(onEdit || onDelete) && (
          <div className="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
            {onEdit && (
              <button onClick={onEdit} title="Edit" className="rounded-lg p-1.5 text-muted hover:text-primary hover:bg-primary-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
                <Pencil size={13} strokeWidth={1.5} />
              </button>
            )}
            {onDelete && (
              <button onClick={onDelete} title="Delete" className="rounded-lg p-1.5 text-muted hover:text-error-text hover:bg-error-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
                <Trash2 size={13} strokeWidth={1.5} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="rounded-lg bg-surface p-2 text-center">
          <p className="text-base font-bold text-ink">{total}</p>
          <p className="text-[10px] text-muted">Members</p>
        </div>
        <div className="rounded-lg bg-surface p-2 text-center">
          <p className="text-base font-bold text-primary">{serving}</p>
          <p className="text-[10px] text-muted">Serving+</p>
        </div>
        <div className="rounded-lg bg-surface p-2 text-center">
          <p className="text-base font-bold text-ink">{total > 0 ? Math.round((serving / total) * 100) : 0}%</p>
          <p className="text-[10px] text-muted">Maturity</p>
        </div>
      </div>

      {/* Growth stage bar */}
      {total > 0 && (
        <div className="mt-auto">
          <div className="mb-1 flex justify-between text-[10px] text-muted">
            <span>Growth Stages</span>
          </div>
          <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-surface-hover">
            {stageCounts.map(({ stage, count }) => count > 0 && (
              <div
                key={stage}
                title={`${STAGE_LABELS[stage]}: ${count}`}
                className={`h-full transition-all ${STAGE_COLORS[stage]}`}
                style={{ width: `${(count / total) * 100}%` }}
              />
            ))}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1">
            {stageCounts.filter(sc => sc.count > 0).map(({ stage, count }) => (
              <span key={stage} className="text-[10px] text-muted">
                <span className={`inline-block h-1.5 w-1.5 rounded-full align-middle mr-0.5 ${STAGE_COLORS[stage]}`} />
                {STAGE_LABELS[stage]} ({count})
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function GroupsPage() {
  const { token, members, user } = useOutletContext<{ token: string; members: Member[]; user: { role: string } }>()
  const isGuest = user.role === 'guest'
  const [groups, setGroups] = useState<Group[]>([])
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Group | null>(null)
  const [detailGroup, setDetailGroup] = useState<Group | null>(null)
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formDirty, setFormDirty] = useState(false)
  const [sortKey, setSortKey] = useState<SortKey>('name')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const { confirm, dialog } = useConfirm()
  const { toast, toastElements } = useToast()
  const { showUndo, undoToastElement } = useUndoToast()

  const load = useCallback(() => {
    const params: Record<string, string> = {}
    if (debouncedSearch) params.search = debouncedSearch
    setLoading(true)
    setError('')
    fetchGroups(token, params)
      .then(r => setGroups(r.data))
      .catch((err) => { setError(err instanceof Error ? err.message : 'Failed to load groups'); setGroups([]) })
      .finally(() => setLoading(false))
  }, [token, debouncedSearch])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  function toggleSort(key: string) {
    const k = key as SortKey
    if (sortKey === k) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(k); setSortDir('asc') }
  }

  const sortedGroups = [...groups].sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1
    if (sortKey === 'name') return dir * a.name.localeCompare(b.name)
    if (sortKey === 'coordinator') return dir * (a.coordinator?.name ?? '').localeCompare(b.coordinator?.name ?? '')
    if (sortKey === 'members') return dir * (a.members.length - b.members.length)
    return 0
  })

  async function handleSave(payload: GroupPayload, memberIds: number[]) {
    if (isGuest) return
    setSaving(true)
    try {
      let group: Group
      if (editing) {
        group = await updateGroup(token, editing.id, payload)
      } else {
        group = await createGroup(token, payload)
      }

      // Batch-update member group_id assignments
      const prevMemberIds = new Set((editing?.members ?? []).map(m => m.id))
      const nextMemberIds = new Set(memberIds)

      const toAdd    = memberIds.filter(id => !prevMemberIds.has(id))
      const toRemove = [...prevMemberIds].filter(id => !nextMemberIds.has(id))

      await Promise.all([
        ...toAdd.map(id => updateMember(token, id, { group_id: group.id })),
        ...toRemove.map(id => updateMember(token, id, { group_id: null })),
      ])

      toast(editing ? 'Group updated' : 'Group created')
      setShowForm(false)
      setEditing(null)
      load()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    if (isGuest) return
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
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="text-xl font-semibold text-ink">Life Groups</h1>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex gap-0.5 rounded-lg border border-surface-border bg-surface-hover p-0.5">
            <button
              onClick={() => setViewMode('card')}
              title="Card view"
              className={`rounded-md p-1.5 transition ${viewMode === 'card' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
            >
              <LayoutGrid size={16} strokeWidth={1.5} />
            </button>
            <button
              onClick={() => setViewMode('table')}
              title="Table view"
              className={`rounded-md p-1.5 transition ${viewMode === 'table' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
            >
              <List size={16} strokeWidth={1.5} />
            </button>
          </div>
          {!isGuest && (
            <button onClick={() => { setEditing(null); setShowForm(true) }} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Plus size={18} strokeWidth={1.5} />Add Group</button>
          )}
        </div>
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

      {detailGroup && (
        <GroupDetailModal 
          group={detailGroup} 
          onClose={() => setDetailGroup(null)} 
          onEdit={isGuest ? undefined : () => {
            setEditing(detailGroup)
            setShowForm(true)
          }}
        />
      )}

      {loading ? (
        <div className="overflow-x-auto rounded-xl border border-surface-border bg-bg shadow-card"><MemberTableSkeleton /></div>
      ) : groups.length === 0 && !debouncedSearch ? (
        <EmptyState title="No groups yet" description="No life groups are available to view yet." />
      ) : groups.length === 0 ? (
        <div className="rounded-xl border border-surface-border bg-bg p-8 shadow-card text-center">
          <h2 className="text-sm font-semibold text-ink">No groups match your search</h2>
          <p className="mt-1 text-sm text-muted">Try a different search term to find what you're looking for.</p>
          <button onClick={clearSearch} className="mt-4 rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Clear search</button>
        </div>
      ) : (
        <>
          {/* Card grid view */}
          {viewMode === 'card' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {sortedGroups.map((g) => (
                <GroupCard
                  key={g.id}
                  group={g}
                  members={members}
                  onView={() => setDetailGroup(g)}
                  onEdit={isGuest ? undefined : () => { setEditing(g); setShowForm(true) }}
                  onDelete={isGuest ? undefined : () => handleDelete(g.id)}
                />
              ))}
            </div>
          )}

          {/* Table view */}
          {viewMode === 'table' && (
            <Table>
              <TableHead>
                <tr>
                  <SortHeader label="Group Name" sortBy="name" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                  <SortHeader label="Coordinator" sortBy="coordinator" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-muted">Description</th>
                  <SortHeader label="Members" sortBy="members" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                  {!isGuest && <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-muted">Actions</th>}
                </tr>
              </TableHead>
              <tbody className="divide-y divide-surface-divider">
                {sortedGroups.map((g) => (
                  <TableRow
                    key={g.id}
                    clickable
                    onClick={() => setDetailGroup(g)}
                  >
                    <TableCell truncate>
                      <span className="text-sm font-medium text-ink group-hover:text-primary transition-colors">{g.name}</span>
                    </TableCell>
                    <TableCell truncate maxW="max-w-[150px]" className="text-muted">{g.coordinator?.name ?? <span className="italic">—</span>}</TableCell>
                    <TableCell truncate maxW="max-w-[240px]" className="text-muted">{g.description ?? <span className="italic">—</span>}</TableCell>
                    <TableCell className="text-center">
                      <span className="inline-block rounded-full bg-surface px-2.5 py-0.5 text-xs font-medium text-ink">{g.members.length}</span>
                    </TableCell>
                    {!isGuest && (
                      <td className="px-4 py-3 text-right space-x-2" onClick={(evt) => evt.stopPropagation()}>
                        <button onClick={() => { setEditing(g); setShowForm(true) }} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Pencil size={14} strokeWidth={1.5} />Edit</button>
                        <button onClick={() => handleDelete(g.id)} className="inline-flex items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
                      </td>
                    )}
                  </TableRow>
                ))}
              </tbody>
            </Table>
          )}
        </>
      )}
    </div>
  )
}
