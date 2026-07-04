import { useState, useEffect, useCallback, useRef } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  fetchMinistries,
  fetchMinistry,
  createMinistry,
  updateMinistry,
  deleteMinistry,
  syncMinistryMember,
  removeMinistryMember,
  createMinistryJoinRequest,
  GROWTH_STAGES,
  type Ministry,
  type MinistryDetail,
  type MinistryPayload,
  type MinistryRole,
  type Member,
} from '../lib/api'
import { useConfirm, useToast, ErrorBanner, FieldError, EmptyState, FormModal } from '../lib/ui'
import { Plus, Pencil, Trash2, Search, X, Users, HeartHandshake, CheckCircle2 } from 'lucide-react'

const ROLE_COLORS: Record<MinistryRole, { bg: string; text: string }> = {
  leader: { bg: 'bg-primary-light', text: 'text-primary-text' },
  assistant: { bg: 'bg-accent-light', text: 'text-accent-text' },
  member: { bg: 'bg-surface', text: 'text-muted' },
}

function MinistryForm({ ministry, onSave, onCancel, saving, onDirtyChange }: {
  ministry?: Ministry | null
  onSave: (payload: MinistryPayload) => Promise<void>
  onCancel: () => void
  saving: boolean
  onDirtyChange: (dirty: boolean) => void
}) {
  const [name, setName] = useState(ministry?.name ?? '')
  const [description, setDescription] = useState(ministry?.description ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [dirty, setDirty] = useState(false)

  function setField<T>(setter: (v: T) => void, value: T) {
    setter(value)
    if (!dirty) { setDirty(true); onDirtyChange(true) }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})
    if (!name.trim()) { setErrors({ name: 'Name is required' }); return }
    await onSave({ name: name.trim(), description: description.trim() || null })
  }

  return (
    <FormModal title={ministry ? 'Edit Ministry' : 'New Ministry'} onClose={onCancel} dirty={dirty}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="ministry-name" className="mb-1 block text-sm font-medium text-ink">Name</label>
          <input id="ministry-name" type="text" value={name} onChange={e => setField(setName, e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" autoFocus />
          {errors.name && <FieldError message={errors.name} />}
        </div>
        <div>
          <label htmlFor="ministry-desc" className="mb-1 block text-sm font-medium text-ink">Description</label>
          <textarea id="ministry-desc" rows={3} value={description} onChange={e => setField(setDescription, e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">Cancel</button>
          <button type="submit" disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">{saving ? 'Saving…' : ministry ? 'Update' : 'Add Ministry'}</button>
        </div>
      </form>
    </FormModal>
  )
}

function MinistryDetailModal({ ministryId, token, onClose, onEdit, isGuest }: {
  ministryId: number
  token: string
  onClose: () => void
  onEdit: () => void
  isGuest: boolean
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [detail, setDetail] = useState<MinistryDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [addMemberId, setAddMemberId] = useState<number | null>(null)
  const [addRole, setAddRole] = useState<MinistryRole>('member')
  const [error, setError] = useState('')
  const [memberSearch, setMemberSearch] = useState('')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const dropRef = useRef<HTMLDivElement>(null)

  const allMembers = useOutletContext<{ members: Member[] }>().members

  useEffect(() => { dialogRef.current?.showModal() }, [])
  useEffect(() => {
    fetchMinistry(token, ministryId)
      .then(setDetail)
      .catch(() => setError('Failed to load ministry'))
      .finally(() => setLoading(false))
  }, [token, ministryId])

  useEffect(() => {
    function outside(e: MouseEvent) { if (dropRef.current && !dropRef.current.contains(e.target as Node)) setDropdownOpen(false) }
    document.addEventListener('mousedown', outside)
    return () => document.removeEventListener('mousedown', outside)
  }, [])

  const assignedIds = new Set(detail?.members.map(m => m.id) ?? [])
  const available = allMembers.filter(m => !assignedIds.has(m.id))
  const filtered = memberSearch
    ? available.filter(m => m.name.toLowerCase().includes(memberSearch.toLowerCase()))
    : available

  async function handleAddMember() {
    if (!addMemberId || !detail) return
    setBusy(true)
    setError('')
    try {
      const res = await syncMinistryMember(token, detail.id, addMemberId, addRole)
      setDetail({ ...detail, members: res.members, members_count: res.members_count })
      setAddMemberId(null)
      setMemberSearch('')
      setDropdownOpen(false)
    } catch { setError('Failed to add member') }
    finally { setBusy(false) }
  }

  async function handleRoleChange(memberId: number, role: MinistryRole) {
    if (!detail) return
    setBusy(true)
    try {
      const res = await syncMinistryMember(token, detail.id, memberId, role)
      setDetail({ ...detail, members: res.members })
    } catch { setError('Failed to update role') }
    finally { setBusy(false) }
  }

  async function handleRemove(memberId: number) {
    if (!detail) return
    setBusy(true)
    try {
      const res = await removeMinistryMember(token, detail.id, memberId)
      setDetail({ ...detail, members: res.members, members_count: res.members_count })
    } catch { setError('Failed to remove member') }
    finally { setBusy(false) }
  }

  function handleClose() { dialogRef.current?.close(); onClose() }
  function handleEdit() { dialogRef.current?.close(); onEdit() }

  return (
    <dialog ref={dialogRef} onClose={handleClose} aria-label="Ministry details" className="rounded-xl border border-surface-border bg-bg p-0 shadow-card backdrop:bg-ink/30 max-w-[600px] w-full m-auto">
      <div className="px-6 py-5">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-sm text-muted">Loading…</div>
          </div>
        ) : detail ? (
          <>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-semibold text-ink">{detail.name}</h2>
                <p className="text-xs text-muted mt-0.5">{detail.members_count} member{detail.members_count !== 1 ? 's' : ''}</p>
              </div>
              <button onClick={handleClose} className="rounded-lg p-1.5 text-muted hover:text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label="Close"><X size={20} strokeWidth={1.5} /></button>
            </div>

            {detail.description && (
              <p className="mb-4 text-sm text-muted leading-relaxed">{detail.description}</p>
            )}

            {error && <div className="mb-3 rounded-lg bg-error-light px-3 py-2 text-sm text-error-text" role="alert">{error}</div>}

            {/* Add member */}
            {!isGuest && (
            <div className="mb-4">
              <label className="mb-1 block text-sm font-medium text-ink">Add member</label>
              <div className="flex gap-2" ref={dropRef}>
                <div className="relative flex-1">
                  <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    type="text"
                    placeholder="Search member…"
                    value={memberSearch}
                    onChange={e => { setMemberSearch(e.target.value); setDropdownOpen(true); setAddMemberId(null) }}
                    onFocus={() => setDropdownOpen(true)}
                    className="w-full rounded-lg border border-input-border bg-bg pl-9 pr-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
                  />
                  {dropdownOpen && filtered.length > 0 && (
                    <ul className="absolute z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-surface-border bg-bg shadow-card">
                      {filtered.slice(0, 20).map(m => (
                        <li key={m.id}>
                          <button
                            type="button"
                            onClick={() => { setAddMemberId(m.id); setMemberSearch(m.name); setDropdownOpen(false) }}
                            className="w-full text-left px-3 py-2 text-sm text-ink hover:bg-surface-hover"
                          >
                            {m.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <select value={addRole} onChange={e => setAddRole(e.target.value as MinistryRole)} className="rounded-lg border border-input-border bg-bg px-2 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
                  <option value="member">Member</option>
                  <option value="assistant">Assistant</option>
                  <option value="leader">Leader</option>
                </select>
                <button onClick={handleAddMember} disabled={!addMemberId || busy} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">
                  <Plus size={18} strokeWidth={1.5} />
                </button>
              </div>
            </div>
            )}

            {/* Members list */}
            <div className="max-h-[16rem] overflow-y-auto rounded-xl border border-surface-border">
              {detail.members.length === 0 ? (
                <p className="px-3 py-4 text-sm text-muted text-center">No members assigned yet.</p>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="bg-surface border-b border-surface-divider sticky top-0 text-xs">
                    <tr>
                      <th scope="col" className="px-4 py-2 font-medium text-muted">Name</th>
                      <th scope="col" className="px-4 py-2 font-medium text-muted">Stage</th>
                      {!isGuest && <th scope="col" className="px-4 py-2 font-medium text-muted">Role</th>}
                      {!isGuest && <th scope="col" className="px-4 py-2 text-right font-medium text-muted">Remove</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-divider text-ink">
                    {detail.members.map(m => (
                      <tr key={m.id} className="hover:bg-surface-hover transition-colors">
                        <td className="px-4 py-2 font-medium">{m.name}</td>
                        <td className="px-4 py-2">
                          <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${GROWTH_STAGES[m.growth_stage].bg} ${GROWTH_STAGES[m.growth_stage].text}`}>
                            {GROWTH_STAGES[m.growth_stage].label}
                          </span>
                        </td>
                        {!isGuest && (
                          <td className="px-4 py-2">
                            <select
                              value={m.pivot.role}
                              onChange={e => handleRoleChange(m.id, e.target.value as MinistryRole)}
                              disabled={busy}
                              className={`rounded-full px-2 py-0.5 text-xs font-medium border-0 outline-none focus:ring-2 focus:ring-input-focus-ring ${ROLE_COLORS[m.pivot.role].bg} ${ROLE_COLORS[m.pivot.role].text}`}
                            >
                              <option value="leader">Leader</option>
                              <option value="assistant">Assistant</option>
                              <option value="member">Member</option>
                            </select>
                          </td>
                        )}
                        {!isGuest && (
                          <td className="px-4 py-2 text-right">
                            <button onClick={() => handleRemove(m.id)} disabled={busy} className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded p-1.5 text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60" aria-label={`Remove ${m.name}`}>
                              <X size={16} strokeWidth={1.5} />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="mt-5 pt-4 border-t border-surface-divider flex justify-end gap-2">
              <button onClick={handleClose} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Close</button>
              {!isGuest && (
                <button onClick={handleEdit} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Pencil size={14} strokeWidth={1.5} />Edit Ministry</button>
              )}
            </div>
          </>
        ) : (
          <div className="text-sm text-muted text-center py-12">{error || 'Ministry not found'}</div>
        )}
      </div>
    </dialog>
  )
}

// ── Guest join view ───────────────────────────────────────────────────────────

function GuestJoinForm({ ministry, token, onClose }: {
  ministry: Ministry
  token: string
  onClose: () => void
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) { setError('Please enter your name.'); return }
    setSaving(true)
    setError('')
    try {
      await createMinistryJoinRequest(token, ministry.id, {
        requester_name: name.trim(),
        email: email.trim() || null,
        message: message.trim() || null,
      })
      setSubmitted(true)
    } catch {
      setError('Failed to submit. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (submitted) {
    return (
      <div className="rounded-2xl border border-success-light bg-success-light px-6 py-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-success text-bg shadow">
          <CheckCircle2 size={28} strokeWidth={1.5} />
        </div>
        <h3 className="text-base font-bold text-success-text">Request Sent!</h3>
        <p className="mt-2 text-sm text-success-text/80">
          Your interest in <span className="font-semibold">{ministry.name}</span> has been sent to the team. They'll be in touch soon.
        </p>
        <button
          onClick={onClose}
          className="mt-5 rounded-lg border border-success/30 bg-bg px-4 py-2 text-sm font-medium text-success-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
        >
          Back to ministries
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-surface-border bg-bg p-6 shadow-card space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-ink">Join {ministry.name}</h3>
          {ministry.description && <p className="mt-0.5 text-xs text-muted">{ministry.description}</p>}
        </div>
        <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-muted hover:text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label="Cancel">
          <X size={18} strokeWidth={1.5} />
        </button>
      </div>

      {error && <p role="alert" className="rounded-lg bg-error-light px-3 py-2 text-sm text-error-text">{error}</p>}

      <div>
        <label htmlFor="join-name" className="mb-1 block text-sm font-medium text-ink">Your name <span className="text-error">*</span></label>
        <input id="join-name" type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Full name" className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" autoFocus />
      </div>
      <div>
        <label htmlFor="join-email" className="mb-1 block text-sm font-medium text-ink">Email <span className="text-xs font-normal text-muted">(optional)</span></label>
        <input id="join-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="so we can reach you" className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
      </div>
      <div>
        <label htmlFor="join-message" className="mb-1 block text-sm font-medium text-ink">Message <span className="text-xs font-normal text-muted">(optional)</span></label>
        <textarea id="join-message" rows={3} value={message} onChange={e => setMessage(e.target.value)} placeholder="Why do you want to join, or anything you'd like them to know…" className="w-full resize-none rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
      </div>

      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onClose} disabled={saving} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">Cancel</button>
        <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">
          <HeartHandshake size={15} strokeWidth={1.5} />
          {saving ? 'Sending…' : 'Request to Join'}
        </button>
      </div>
    </form>
  )
}

function GuestMinistriesView({ token }: { token: string }) {
  const [ministries, setMinistries] = useState<Ministry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [joining, setJoining] = useState<Ministry | null>(null)

  useEffect(() => {
    fetchMinistries(token)
      .then(r => setMinistries(r.data))
      .catch(() => setError('Failed to load ministries'))
      .finally(() => setLoading(false))
  }, [token])

  if (joining) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <GuestJoinForm ministry={joining} token={token} onClose={() => setJoining(null)} />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light text-primary">
          <HeartHandshake size={22} strokeWidth={1.5} />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-ink">Join a Ministry</h1>
          <p className="text-sm text-muted">Find a team and send a join request.</p>
        </div>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 rounded-xl bg-surface animate-pulse" />
          ))}
        </div>
      ) : ministries.length === 0 ? (
        <p className="text-sm text-muted text-center py-12">No ministries available yet.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {ministries.map(m => (
            <button
              key={m.id}
              onClick={() => setJoining(m)}
              className="flex flex-col items-start gap-1 rounded-xl border border-surface-border bg-bg p-4 shadow-card text-left hover:bg-surface-hover hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring transition"
            >
              <p className="text-sm font-semibold text-ink">{m.name}</p>
              {m.description && <p className="text-xs text-muted line-clamp-2">{m.description}</p>}
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-primary-light px-2.5 py-1 text-xs font-medium text-primary-text">
                <HeartHandshake size={11} strokeWidth={1.5} />
                Request to join
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function MinistriesPage() {
  const { token, user } = useOutletContext<{ token: string; user: { role: string } }>()
  const isGuest = user.role === 'guest'

  if (isGuest) return <GuestMinistriesView token={token} />

  const [ministries, setMinistries] = useState<Ministry[]>([])
  const [rosters, setRosters] = useState<Record<number, MinistryDetail>>({})
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Ministry | null>(null)
  const [detailId, setDetailId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { confirm, dialog } = useConfirm()
  const { toast, toastElements } = useToast()

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    const params: Record<string, string> = {}
    if (debouncedSearch) params.search = debouncedSearch
    fetchMinistries(token, params)
      .then(async r => {
        setMinistries(r.data)
        const details = await Promise.all(
          r.data.map(async ministry => {
            try {
              return [ministry.id, await fetchMinistry(token, ministry.id)] as const
            } catch {
              return null
            }
          })
        )
        setRosters(Object.fromEntries(details.filter(Boolean) as Array<readonly [number, MinistryDetail]>))
      })
      .catch(() => { setError('Failed to load ministries'); setMinistries([]) })
      .finally(() => setLoading(false))
  }, [token, debouncedSearch])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  async function handleSave(payload: MinistryPayload) {
    setSaving(true)
    try {
      if (editing) {
        await updateMinistry(token, editing.id, payload)
        toast('Ministry updated')
      } else {
        await createMinistry(token, payload)
        toast('Ministry created')
      }
      setShowForm(false)
      setEditing(null)
      load()
    } catch {
      setError('Failed to save ministry')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    const ministry = ministries.find(m => m.id === id)
    const name = ministry?.name ?? 'this ministry'
    const ok = await confirm(`Delete ${name}?${ministry && ministry.members_count > 0 ? ` ${ministry.members_count} member${ministry.members_count === 1 ? '' : 's'} will be unassigned.` : ''}`)
    if (!ok) return
    try {
      await deleteMinistry(token, id)
      toast(`${name} deleted`)
      load()
    } catch { setError('Failed to delete ministry') }
  }

  return (
    <div className="space-y-4">
      {dialog}
      {toastElements}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-ink">Ministries</h1>
        {!isGuest && (
          <div className="flex items-center gap-2">
            <button onClick={() => { setEditing(null); setShowForm(true) }} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Plus size={18} strokeWidth={1.5} />Add Ministry</button>
          </div>
        )}
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      <div className="flex flex-wrap gap-2">
        <div className="min-w-[10rem] flex-1 relative">
          <label htmlFor="ministries-search" className="sr-only">Search ministries</label>
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input id="ministries-search" type="search" placeholder="Search by ministry name…" value={search} onChange={e => setSearch(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg pl-9 pr-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
        </div>
      </div>

      {showForm && (
        <MinistryForm
          ministry={editing}
          onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditing(null) }}
          saving={saving}
          onDirtyChange={() => {}}
        />
      )}

      {detailId && (
        <MinistryDetailModal
          ministryId={detailId}
          token={token}
          isGuest={isGuest}
          onClose={() => {
            setDetailId(null)
            load()
          }}
          onEdit={() => {
            const m = ministries.find(m => m.id === detailId)
            setDetailId(null)
            if (m) { setEditing(m); setShowForm(true) }
          }}
        />
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-surface animate-pulse" />
          ))}
        </div>
      ) : ministries.length === 0 && !debouncedSearch ? (
        <EmptyState title="No ministries yet" description="Create your first ministry to organize functional teams and volunteer assignments." actionLabel="Add Ministry" onAction={() => { setEditing(null); setShowForm(true) }} />
      ) : ministries.length === 0 ? (
        <div className="rounded-xl border border-surface-border bg-bg p-8 shadow-card text-center">
          <h2 className="text-sm font-semibold text-ink">No ministries match your search</h2>
          <p className="mt-1 text-sm text-muted">Try a different search term.</p>
          <button onClick={() => setSearch('')} className="mt-4 rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Clear search</button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ministries.map(m => {
            const roster = rosters[m.id]?.members ?? []
            const preview = roster.slice(0, 5)
            const remaining = Math.max(roster.length - preview.length, 0)

            return (
              <div
                key={m.id}
                onClick={() => setDetailId(m.id)}
                className="group rounded-xl border border-surface-border bg-bg p-4 shadow-card cursor-pointer hover:bg-surface-hover transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink group-hover:text-primary transition-colors truncate">{m.name}</p>
                    {m.description && <p className="text-xs text-muted mt-1 line-clamp-2">{m.description}</p>}
                  </div>
                  {!isGuest && (
                    <div className="flex gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                      <button onClick={() => { setEditing(m); setShowForm(true) }} className="rounded p-2 text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label={`Edit ${m.name}`}><Pencil size={14} strokeWidth={1.5} /></button>
                      <button onClick={() => handleDelete(m.id)} className="rounded p-2 text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label={`Delete ${m.name}`}><Trash2 size={14} strokeWidth={1.5} /></button>
                    </div>
                  )}
                </div>

                <div className="mt-3 flex items-center gap-1.5 text-xs text-muted">
                  <Users size={14} strokeWidth={1.5} />
                  <span>{m.members_count} member{m.members_count !== 1 ? 's' : ''}</span>
                </div>

                <div className="mt-4 border-t border-surface-divider pt-3">
                  <p className="text-xs font-medium text-ink">Roster members</p>
                  {preview.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {preview.map(member => (
                        <span key={member.id} className="rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-ink">
                          {member.name}
                        </span>
                      ))}
                      {remaining > 0 && (
                        <span className="rounded-full bg-primary-light px-2.5 py-1 text-xs font-medium text-primary-text">
                          +{remaining} more
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-muted">No roster members yet.</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
