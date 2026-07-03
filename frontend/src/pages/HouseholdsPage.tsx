import { useCallback, useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  createHousehold,
  deleteHousehold,
  fetchHouseholds,
  updateHousehold,
  type Household,
  type HouseholdPayload,
  type Member,
  STATUSES,
} from '../lib/api'
import { EmptyState, ErrorBanner, FieldError, FormModal, ImportButton, ExportButton, MemberTableSkeleton, parseValidationErrors, SortHeader, Table, TableHead, useConfirm, useToast, useUndoToast } from '../lib/ui'
import { Check, Pencil, Plus, Search, Trash2, X } from 'lucide-react'

type SortKey = 'name' | 'members' | 'phone'
type SortDir = 'asc' | 'desc'

function HouseholdForm({ household, members, onSave, onCancel, saving, onDirtyChange }: {
  household?: Household | null
  members: Member[]
  onSave: (payload: HouseholdPayload) => Promise<void>
  onCancel: () => void
  saving: boolean
  onDirtyChange?: (dirty: boolean) => void
}) {
  const [form, setForm] = useState<HouseholdPayload>({
    name: household?.name ?? '',
    address: household?.address ?? '',
    phone: household?.phone ?? '',
    notes: household?.notes ?? '',
    member_ids: household?.members?.map(m => m.id) ?? [],
  })
  const [memberSearch, setMemberSearch] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const initialRef = useRef(JSON.stringify(form))

  useEffect(() => {
    onDirtyChange?.(JSON.stringify(form) !== initialRef.current)
  }, [form, onDirtyChange])

  const selected = new Set(form.member_ids ?? [])
  const filteredMembers = memberSearch
    ? members.filter(m => m.name.toLowerCase().includes(memberSearch.toLowerCase()))
    : members

  function toggleMember(id: number) {
    const next = new Set(form.member_ids ?? [])
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setForm({ ...form, member_ids: [...next] })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFieldErrors({})
    try {
      await onSave({
        ...form,
        address: form.address || null,
        phone: form.phone || null,
        notes: form.notes || null,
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
        <label htmlFor="household-name" className="mb-1 block text-sm font-medium text-ink">Household Name</label>
        <input id="household-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${fieldErrors.name ? 'border-error' : 'border-input-border'}`} required />
        <FieldError message={fieldErrors.name} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="household-phone" className="mb-1 block text-sm font-medium text-ink">Phone</label>
          <input id="household-phone" value={form.phone ?? ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
        </div>
        <div>
          <label htmlFor="household-address" className="mb-1 block text-sm font-medium text-ink">Address</label>
          <input id="household-address" value={form.address ?? ''} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
        </div>
      </div>

      <div>
        <label htmlFor="household-notes" className="mb-1 block text-sm font-medium text-ink">Notes</label>
        <textarea id="household-notes" value={form.notes ?? ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-sm font-medium text-ink">Members <span className="text-xs font-normal text-muted">({selected.size} selected)</span></label>
        </div>
        {members.length > 6 && (
          <div className="relative mb-1.5">
            <Search size={13} strokeWidth={1.5} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              type="search"
              placeholder="Filter members..."
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              className="w-full rounded-lg border border-input-border bg-bg py-1.5 pl-8 pr-3 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
            />
          </div>
        )}
        <div className="max-h-[12rem] overflow-y-auto rounded-xl border border-surface-border" role="group" aria-label="Household member selection">
          {filteredMembers.length === 0 ? (
            <p className="px-3 py-4 text-center text-sm text-muted">{members.length === 0 ? 'No members available' : 'No members match your search'}</p>
          ) : filteredMembers.map(member => (
            <button
              key={member.id}
              type="button"
              onClick={() => toggleMember(member.id)}
              aria-pressed={selected.has(member.id)}
              className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${selected.has(member.id) ? 'bg-primary-light font-medium text-primary-text' : 'text-ink'}`}
            >
              <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 transition ${selected.has(member.id) ? 'border-primary bg-primary' : 'border-input-border'}`}>
                {selected.has(member.id) && <Check size={10} strokeWidth={2.5} className="text-bg" />}
              </span>
              <span className="min-w-0 truncate">{member.name}</span>
              <span className={`ml-auto shrink-0 rounded-full px-1.5 py-0.5 text-xs font-medium ${STATUSES[member.status].bg} ${STATUSES[member.status].text}`}>
                {STATUSES[member.status].label}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">Cancel</button>
        <button type="submit" disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">{saving ? 'Saving...' : household ? 'Update Household' : 'Add Household'}</button>
      </div>
    </form>
  )
}

function HouseholdDetailModal({ household, onClose, onEdit }: { household: Household; onClose: () => void; onEdit: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const members = household.members ?? []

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
    <dialog ref={dialogRef} onClose={handleClose} aria-label={`${household.name} details`} className="m-auto w-full max-w-[560px] rounded-xl border border-surface-border bg-bg p-0 shadow-card backdrop:bg-ink/30">
      <div className="px-6 py-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">{household.name}</h2>
            <p className="mt-0.5 text-xs text-muted">{members.length} member{members.length === 1 ? '' : 's'}</p>
          </div>
          <button onClick={handleClose} className="rounded-lg p-1.5 text-muted hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label="Close">
            <X size={20} strokeWidth={1.5} />
          </button>
        </div>

        <div className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg border border-surface-border bg-surface p-3">
              <p className="text-xs text-muted">Phone</p>
              <p className="mt-1 text-sm font-medium text-ink">{household.phone || '-'}</p>
            </div>
            <div className="rounded-lg border border-surface-border bg-surface p-3">
              <p className="text-xs text-muted">Address</p>
              <p className="mt-1 text-sm font-medium text-ink">{household.address || '-'}</p>
            </div>
          </div>

          {household.notes && (
            <div>
              <p className="mb-1 text-xs font-medium text-muted">Notes</p>
              <div className="rounded-lg border border-surface-border bg-surface p-3 text-sm leading-relaxed text-ink">{household.notes}</div>
            </div>
          )}

          <div>
            <h3 className="mb-2 text-sm font-semibold text-ink">Members</h3>
            <div className="max-h-[16rem] overflow-y-auto rounded-xl border border-surface-border">
              {members.length === 0 ? (
                <p className="px-3 py-4 text-center text-sm text-muted">No members assigned to this household.</p>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 border-b border-surface-divider bg-surface">
                    <tr>
                      <th scope="col" className="px-4 py-2 text-xs font-medium uppercase text-muted">Name</th>
                      <th scope="col" className="px-4 py-2 text-xs font-medium uppercase text-muted">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-divider text-ink">
                    {members.map(member => (
                      <tr key={member.id}>
                        <td className="px-4 py-2 font-medium">{member.name}</td>
                        <td className="px-4 py-2">
                          <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${STATUSES[member.status].bg} ${STATUSES[member.status].text}`}>{STATUSES[member.status].label}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-surface-divider pt-4">
          <button onClick={handleClose} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Close</button>
          <button onClick={handleEdit} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
            <Pencil size={14} strokeWidth={1.5} />Edit Household
          </button>
        </div>
      </div>
    </dialog>
  )
}

export function HouseholdsPage() {
  const { token, members } = useOutletContext<{ token: string; members: Member[] }>()
  const [households, setHouseholds] = useState<Household[]>([])
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Household | null>(null)
  const [detailHousehold, setDetailHousehold] = useState<Household | null>(null)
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
    fetchHouseholds(token, params)
      .then(r => setHouseholds(r.data))
      .catch((err) => { setError(err instanceof Error ? err.message : 'Failed to load households'); setHouseholds([]) })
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

  const sortedHouseholds = [...households].sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1
    if (sortKey === 'name') return dir * a.name.localeCompare(b.name)
    if (sortKey === 'phone') return dir * (a.phone ?? '').localeCompare(b.phone ?? '')
    if (sortKey === 'members') return dir * ((a.members?.length ?? a.members_count ?? 0) - (b.members?.length ?? b.members_count ?? 0))
    return 0
  })

  async function handleSave(payload: HouseholdPayload) {
    setSaving(true)
    try {
      if (editing) {
        await updateHousehold(token, editing.id, payload)
        toast('Household updated')
      } else {
        await createHousehold(token, payload)
        toast('Household created')
      }
      setShowForm(false)
      setEditing(null)
      load()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    const household = households.find(h => h.id === id)
    const name = household?.name ?? 'this household'
    const memberCount = household?.members?.length ?? household?.members_count ?? 0
    const ok = await confirm(`Delete ${name}?${memberCount > 0 ? ` ${memberCount} member${memberCount === 1 ? '' : 's'} will lose their household assignment.` : ''}`)
    if (!ok) return

    setHouseholds(prev => prev.filter(h => h.id !== id))
    showUndo(
      `${name} deleted`,
      () => { setHouseholds(prev => household ? [...prev, household] : prev) },
      async () => {
        try {
          await deleteHousehold(token, id)
        } catch {
          setError('Failed to delete household.')
          load()
        }
      }
    )
  }

  function openEdit(household: Household) {
    setEditing(household)
    setShowForm(true)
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
        <h1 className="text-xl font-semibold text-ink">Households</h1>
        <div className="flex items-center gap-2">
          <ExportButton data={households} filename="households.json" />
          <ImportButton token={token} resource="households" onDone={load} toast={toast} />
          <button onClick={() => { setEditing(null); setShowForm(true) }} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
            <Plus size={18} strokeWidth={1.5} />Add Household
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[10rem] flex-1">
          <label htmlFor="households-search" className="sr-only">Search households</label>
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input id="households-search" type="search" placeholder="Search household, phone, address..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
        </div>
      </div>

      {showForm && (
        <FormModal title={editing ? 'Edit Household' : 'New Household'} onClose={() => { setShowForm(false); setEditing(null); setFormDirty(false) }} dirty={formDirty}>
          <HouseholdForm household={editing} members={members} onSave={handleSave} onCancel={() => { setShowForm(false); setEditing(null); setFormDirty(false) }} saving={saving} onDirtyChange={setFormDirty} />
        </FormModal>
      )}

      {detailHousehold && (
        <HouseholdDetailModal
          household={detailHousehold}
          onClose={() => setDetailHousehold(null)}
          onEdit={() => openEdit(detailHousehold)}
        />
      )}

      {loading ? (
        <div className="overflow-x-auto rounded-xl border border-surface-border bg-bg shadow-card"><MemberTableSkeleton /></div>
      ) : households.length === 0 && !debouncedSearch ? (
        <EmptyState title="No households yet" description="Create households to keep family context connected to member records." actionLabel="Add Household" onAction={() => { setEditing(null); setShowForm(true) }} />
      ) : households.length === 0 ? (
        <div className="rounded-xl border border-surface-border bg-bg p-8 text-center shadow-card">
          <h2 className="text-sm font-semibold text-ink">No households match your search</h2>
          <p className="mt-1 text-sm text-muted">Try a different search term.</p>
          <button onClick={clearSearch} className="mt-4 rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Clear search</button>
        </div>
      ) : (
        <>
          <div className="space-y-3 sm:hidden">
            {sortedHouseholds.map(household => {
              const memberCount = household.members?.length ?? household.members_count ?? 0
              return (
                <div key={household.id} onClick={() => setDetailHousehold(household)} className="group cursor-pointer rounded-xl border border-surface-border bg-bg p-4 shadow-card transition-colors hover:bg-surface-hover">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink transition-colors group-hover:text-primary">{household.name}</p>
                      <p className="mt-0.5 text-xs text-muted">{household.phone || 'No phone'}</p>
                    </div>
                    <div className="flex shrink-0 gap-1" onClick={(evt) => evt.stopPropagation()}>
                      <button onClick={() => openEdit(household)} className="inline-flex min-h-[44px] items-center gap-1 rounded px-3 py-2 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Pencil size={14} strokeWidth={1.5} />Edit</button>
                      <button onClick={() => handleDelete(household.id)} className="inline-flex min-h-[44px] items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-3 text-xs text-muted">
                    <span>{memberCount} member{memberCount === 1 ? '' : 's'}</span>
                    {household.address && <span className="truncate">{household.address}</span>}
                  </div>
                </div>
              )
            })}
          </div>

          <Table>
            <TableHead>
              <tr>
                <SortHeader label="Household" sortBy="name" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                <SortHeader label="Phone" sortBy="phone" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                <th scope="col" className="px-4 py-3 text-left font-medium text-muted">Address</th>
                <SortHeader label="Members" sortBy="members" sortKey={sortKey} sortDir={sortDir} onSort={toggleSort} />
                <th scope="col" className="px-4 py-3 text-right font-medium text-muted">Actions</th>
              </tr>
            </TableHead>
            <tbody className="divide-y divide-surface-divider">
              {sortedHouseholds.map(household => {
                const memberCount = household.members?.length ?? household.members_count ?? 0
                return (
                  <tr key={household.id} onClick={() => setDetailHousehold(household)} className="group cursor-pointer transition-colors hover:bg-surface-hover">
                    <td className="max-w-[220px] px-4 py-3">
                      <span className="block truncate text-sm font-medium text-ink transition-colors group-hover:text-primary">{household.name}</span>
                    </td>
                    <td className="px-4 py-3 text-muted">{household.phone || <span className="italic">-</span>}</td>
                    <td className="max-w-[260px] px-4 py-3 text-muted"><span className="block truncate">{household.address || <span className="italic">-</span>}</span></td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-block rounded-full bg-surface px-2.5 py-0.5 text-xs font-medium text-ink">{memberCount}</span>
                    </td>
                    <td className="space-x-2 px-4 py-3 text-right" onClick={(evt) => evt.stopPropagation()}>
                      <button onClick={() => openEdit(household)} className="inline-flex min-h-[44px] items-center gap-1 rounded px-3 py-2 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Pencil size={14} strokeWidth={1.5} />Edit</button>
                      <button onClick={() => handleDelete(household.id)} className="inline-flex min-h-[44px] items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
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
