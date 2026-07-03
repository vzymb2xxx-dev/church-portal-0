import { useState, useEffect, useCallback, useRef } from 'react'
import { useOutletContext, useParams, useNavigate } from 'react-router-dom'
import {
  fetchMinistries,
  fetchMinistry,
  createMinistry,
  createMinistryJoinRequest,
  syncMinistryMember,
  removeMinistryMember,
  type Ministry,
  type MinistryDetail,
  type MinistryRole,
  type Member,
} from '../lib/api'
import { useToast, useAccent, ErrorBanner, Skeleton } from '../lib/ui'
import { DepartmentPage, type DeptTabGroup } from '../lib/DepartmentPage'
import {
  Shield, Users, Plus, Search, X, Loader2,
  Award, Sparkles, Hammer, Activity
} from 'lucide-react'

type OutletContext = {
  token: string
  user: { role: string }
  members: Member[]
  refreshMembers: () => void
}

export interface TeamMetadata {
  name: string
  dbName: string
  coordinator: string
  assistant?: string
  description: string
  icon: string // to choose visual styling
}

export const TECHNICAL_TEAMS: TeamMetadata[] = [
  {
    name: 'Worship Team',
    dbName: 'Worship Team',
    coordinator: '',
    description: 'Leads the congregation in praise, worship, and musical celebration during services.',
    icon: 'music'
  },
  {
    name: 'Media and Sound Team',
    dbName: 'Media and Sound Team',
    coordinator: '',
    description: 'Manages audiovisual production, live streaming, camera operations, and audio engineering.',
    icon: 'video'
  },
  {
    name: 'Electrical Maintenance',
    dbName: 'Electrical Maintenance',
    coordinator: 'Technical Team Staff',
    description: 'Maintains sound fixtures, power grids, lighting rigs, and electrical safety protocols.',
    icon: 'power'
  }
]

export const ENVIRONMENTAL_TEAMS: TeamMetadata[] = [
  {
    name: 'Ushering Team',
    dbName: 'Ushering Team',
    coordinator: '',
    description: 'Welcomes attendees, manages seating, assists with collection of tithes, and maintains order.',
    icon: 'heart'
  },
  {
    name: 'Kitchen Team',
    dbName: 'Kitchen Team',
    coordinator: '',
    description: 'Organizes food service, catering for special events, and maintains clean culinary operations.',
    icon: 'coffee'
  },
  {
    name: 'Marshal Team',
    dbName: 'Marshal Team',
    coordinator: '',
    description: 'Ensures safety, manages parking, handles emergency response, and coordinates logistics.',
    icon: 'shield'
  },
  {
    name: 'Arts and Design',
    dbName: 'Arts and Design',
    coordinator: '',
    description: 'Creates service stage layouts, themes, banner illustrations, and graphic assets for events.',
    icon: 'paint'
  },
  {
    name: 'Landscaping and Exterior',
    dbName: 'Landscaping and Exterior Development',
    coordinator: '',
    description: 'Beautifies outdoor areas, plant arrangements, grounds landscaping, and aesthetic design.',
    icon: 'tree'
  },
  {
    name: 'Building Maintenance',
    dbName: 'Church Building Maintenance',
    coordinator: '',
    description: 'Repairs building components, cleaning rosters, structural enhancements, and utilities.',
    icon: 'hammer'
  }
]

export const ASSOCIATION_TEAMS: TeamMetadata[] = [
  {
    name: "Brotherhood Dep't",
    dbName: 'Brotherhood Ministry',
    coordinator: '',
    description: 'Men coming together for discipleship, moral encouragement, and community service projects.',
    icon: 'users'
  },
  {
    name: "Women's Dep't",
    dbName: 'Womens Ministry',
    coordinator: '',
    description: 'Women interceding, growing, and mentoring the female community through intentional discipleship.',
    icon: 'users'
  },
  {
    name: "Young Professionals Dep't",
    dbName: 'Young Professionals Ministry',
    coordinator: '',
    description: 'Engaging working professionals in career growth, integrity teachings, and marketplace discipleship.',
    icon: 'award'
  },
  {
    name: "Youth Org. Dep't",
    dbName: 'Youth Organization',
    coordinator: '',
    description: 'Inspiring secondary and university students in faith development, creative arts, and missions.',
    icon: 'sparkles'
  },
  {
    name: "Celeb Kids Dep't",
    dbName: 'Celeb Kids Ministry',
    coordinator: '',
    description: 'Caring for infants and children, providing values teaching and Sunday School activities.',
    icon: 'star'
  }
]

export function AuxiliaryPage() {
  useAccent()
  const { token, user } = useOutletContext<OutletContext>()
  const { tab = 'technical' } = useParams<{ tab: string }>()
  const navigate = useNavigate()

  const [dbMinistries, setDbMinistries] = useState<Ministry[]>([])
  const [loading, setLoading] = useState(true)
  const [initializing, setInitializing] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [selectedMinistryId, setSelectedMinistryId] = useState<number | null>(null)
  const [joinMinistry, setJoinMinistry] = useState<Ministry | null>(null)

  const { toast, toastElements } = useToast()

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const list = await fetchMinistries(token)
      setDbMinistries(list.data)
    } catch {
      setError('Failed to load ministry links from database.')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => { load() }, [load])

  const handleInitialize = async (team: TeamMetadata) => {
    setInitializing(team.dbName)
    try {
      await createMinistry(token, {
        name: team.dbName,
        description: team.description
      })
      toast(`${team.name} linked in database!`)
      load()
    } catch {
      setError(`Failed to link ${team.name} in database.`)
    } finally {
      setInitializing(null)
    }
  }

  const activeTeams = tab === 'technical' 
    ? TECHNICAL_TEAMS 
    : tab === 'environmental' 
      ? ENVIRONMENTAL_TEAMS 
      : ASSOCIATION_TEAMS

  const tabGroups: DeptTabGroup[] = [
    {
      items: [
        { key: 'technical', label: 'Technical', icon: Shield },
        { key: 'environmental', label: 'Environmental', icon: Users },
        { key: 'associations', label: 'Associations', icon: Users },
      ],
    },
  ]

  return (
    <DepartmentPage
      title="Auxiliary Department"
      subtitle="Department Head"
      icon={Shield}
      tabGroups={tabGroups}
      activeTab={tab}
      onTabChange={(key) => navigate(`/auxiliary/${key}`)}
    >
      <div className="space-y-6">
        {toastElements}
        {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

        {loading ? (
          <Skeleton className="h-64" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {activeTeams.map((team, index) => (
              <TeamRosterCard
                key={index}
                team={team}
                dbMinistries={dbMinistries}
                token={token}
                userRole={user.role}
                initializing={initializing}
                onInitialize={handleInitialize}
                onRosterOpen={setSelectedMinistryId}
                onJoinRequest={setJoinMinistry}
              />
            ))}
          </div>
        )}

        {selectedMinistryId && (
          <MinistryRosterModal
            ministryId={selectedMinistryId}
            token={token}
            onClose={() => {
              setSelectedMinistryId(null)
              load()
            }}
          />
        )}

        {joinMinistry && (
          <MinistryJoinRequestModal
            ministry={joinMinistry}
            token={token}
            onClose={() => setJoinMinistry(null)}
          />
        )}
      </div>
    </DepartmentPage>
  )
}

// ─── TeamRosterCard ─────────────────────────────────────────────────────────
// Extracted from AuxiliaryPage so that AuxiliaryTeamPage can reuse it without
// duplicating the Initialize Link / Manage Roster button logic.

export interface TeamRosterCardProps {
  team: TeamMetadata
  dbMinistries: Ministry[]
  token: string
  userRole: string
  initializing: string | null
  onInitialize: (team: TeamMetadata) => void
  onRosterOpen: (id: number) => void
  onJoinRequest: (ministry: Ministry) => void
}

export function TeamRosterCard({
  team,
  dbMinistries,
  token: _token,
  userRole,
  initializing,
  onInitialize,
  onRosterOpen,
  onJoinRequest,
}: TeamRosterCardProps) {
  const dbMatch = dbMinistries.find(m => m.name.toLowerCase() === team.dbName.toLowerCase())
  const isInit = !!dbMatch
  const isGuest = userRole === 'guest'

  return (
    <div className="rounded-xl border border-surface-border bg-surface p-5 hover:shadow-card transition flex flex-col justify-between">
      <div>
        <div className="flex justify-between items-start gap-2 mb-2">
          <h3 className="text-sm font-bold text-ink flex items-center gap-2">
            <TeamIcon type={team.icon} />
            {team.name}
          </h3>
          {isInit ? (
            <span className="text-[10px] font-bold text-success bg-success-light px-2.5 py-0.5 rounded-full whitespace-nowrap">
              Connected
            </span>
          ) : (
            <span className="text-[10px] font-bold text-muted bg-surface-hover px-2.5 py-0.5 rounded-full whitespace-nowrap">
              Unlinked
            </span>
          )}
        </div>
        <p className="text-xs text-muted mb-4 leading-relaxed line-clamp-3">{team.description}</p>

        <div className="text-xs space-y-1 text-muted border-t border-surface-divider pt-3 mt-4">
          <p>Coordinator: <span className="font-semibold text-ink/80">{team.coordinator || 'Unassigned'}</span></p>
          {isInit && (
            <p>Roster Members: <span className="font-semibold text-ink/80">{dbMatch.members_count ?? 0} active</span></p>
          )}
        </div>
      </div>

      <div className="pt-4 border-t border-surface-divider/40 mt-4 flex justify-end">
        {isInit && isGuest ? (
          <button
            type="button"
            onClick={() => onJoinRequest(dbMatch)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-bg transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
          >
            <Users size={14} />
            Request to Join
          </button>
        ) : isInit ? (
          <button
            onClick={() => onRosterOpen(dbMatch.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-light text-primary-text hover:bg-primary-light/80 text-xs font-semibold rounded-lg transition"
          >
            <Users size={14} />
            Manage Roster
          </button>
        ) : isGuest ? null : (
          <button
            onClick={() => onInitialize(team)}
            disabled={initializing === team.dbName}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-surface-border text-ink hover:bg-surface-hover text-xs font-semibold rounded-lg transition disabled:opacity-50"
          >
            {initializing === team.dbName ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Linking...
              </>
            ) : (
              <>
                <Plus size={14} />
                Initialize Link
              </>
            )}
          </button>
        )}
      </div>
    </div>
  )
}

export function MinistryJoinRequestModal({ ministry, token, onClose }: {
  ministry: Ministry
  token: string
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [requesterName, setRequesterName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => { dialogRef.current?.showModal() }, [])

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError('')

    if (!email.trim() && !phone.trim()) {
      setError('Add an email or phone number so the team can follow up.')
      return
    }

    setSubmitting(true)
    try {
      await createMinistryJoinRequest(token, ministry.id, {
        requester_name: requesterName.trim(),
        email: email.trim() || null,
        phone: phone.trim() || null,
        message: message.trim() || null,
      })
      setSubmitted(true)
    } catch {
      setError('Failed to send your request. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  function handleClose() {
    dialogRef.current?.close()
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      className="m-auto w-full max-w-md rounded-xl border border-surface-border bg-bg p-0 shadow-card backdrop:bg-ink/30"
    >
      <div className="px-6 py-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-ink">Request to Join</h2>
            <p className="mt-0.5 text-xs text-muted">{ministry.name}</p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close request form"
            className="rounded-lg p-1.5 text-muted hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
          >
            <X size={20} />
          </button>
        </div>

        {submitted ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-success/30 bg-success-light px-3 py-2 text-sm text-success-text">
              Your request has been sent. A ministry leader can follow up with you soon.
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <div className="rounded-lg bg-error-light px-3 py-2 text-sm text-error-text" role="alert">{error}</div>}
            <div>
              <label htmlFor="join-request-name" className="mb-1 block text-sm font-medium text-ink">Name</label>
              <input
                id="join-request-name"
                value={requesterName}
                onChange={e => setRequesterName(e.target.value)}
                maxLength={255}
                className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
                required
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="join-request-email" className="mb-1 block text-sm font-medium text-ink">Email</label>
                <input
                  id="join-request-email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  maxLength={255}
                  className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
                />
              </div>
              <div>
                <label htmlFor="join-request-phone" className="mb-1 block text-sm font-medium text-ink">Phone</label>
                <input
                  id="join-request-phone"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  maxLength={50}
                  className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
                />
              </div>
            </div>
            <div>
              <label htmlFor="join-request-message" className="mb-1 block text-sm font-medium text-ink">Message <span className="font-normal text-muted">(optional)</span></label>
              <textarea
                id="join-request-message"
                value={message}
                onChange={e => setMessage(e.target.value)}
                maxLength={1000}
                rows={3}
                className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg border border-input-border px-4 py-2 text-sm font-medium text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60"
              >
                {submitting && <Loader2 size={16} className="animate-spin" />}
                {submitting ? 'Sending…' : 'Send Request'}
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  )
}

// Icon helper component
function TeamIcon({ type }: { type: string }) {
  const styles = "text-primary shrink-0"
  switch (type) {
    case 'music': return <Activity size={18} className={styles} />
    case 'video': return <Activity size={18} className={styles} />
    case 'power': return <Hammer size={18} className={styles} />
    case 'heart': return <Users size={18} className={styles} />
    case 'coffee': return <Sparkles size={18} className={styles} />
    case 'shield': return <Shield size={18} className={styles} />
    case 'paint': return <Sparkles size={18} className={styles} />
    case 'tree': return <Sparkles size={18} className={styles} />
    case 'hammer': return <Hammer size={18} className={styles} />
    case 'award': return <Award size={18} className={styles} />
    case 'sparkles': return <Sparkles size={18} className={styles} />
    default: return <Shield size={18} className={styles} />
  }
}

// ==========================================
// --- ROSTER MANAGEMENT MODAL --------------
// ==========================================

export function MinistryRosterModal({ ministryId, token, onClose }: {
  ministryId: number
  token: string
  onClose: () => void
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
  
  const loadDetail = useCallback(() => {
    setLoading(true)
    fetchMinistry(token, ministryId)
      .then(setDetail)
      .catch(() => setError('Failed to load ministry details.'))
      .finally(() => setLoading(false))
  }, [token, ministryId])

  useEffect(() => { loadDetail() }, [loadDetail])

  useEffect(() => {
    function outside(e: MouseEvent) {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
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
    } catch {
      setError('Failed to add member to roster.')
    } finally {
      setBusy(false)
    }
  }

  async function handleRoleChange(memberId: number, role: MinistryRole) {
    if (!detail) return
    setBusy(true)
    try {
      const res = await syncMinistryMember(token, detail.id, memberId, role)
      setDetail({ ...detail, members: res.members })
    } catch {
      setError('Failed to update member role.')
    } finally {
      setBusy(false)
    }
  }

  async function handleRemove(memberId: number) {
    if (!detail) return
    setBusy(true)
    try {
      const res = await removeMinistryMember(token, detail.id, memberId)
      setDetail({ ...detail, members: res.members, members_count: res.members_count })
    } catch {
      setError('Failed to remove member from roster.')
    } finally {
      setBusy(false)
    }
  }

  function handleClose() {
    dialogRef.current?.close()
    onClose()
  }

  return (
    <dialog 
      ref={dialogRef} 
      onClose={handleClose} 
      className="rounded-xl border border-surface-border bg-bg p-0 shadow-card backdrop:bg-ink/30 max-w-[600px] w-full m-auto"
    >
      <div className="px-6 py-5">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-sm text-muted">Loading roster...</div>
          </div>
        ) : detail ? (
          <>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-ink">{detail.name} Roster</h2>
                <p className="text-xs text-muted mt-0.5">{detail.members_count} member{detail.members_count !== 1 ? 's' : ''} active</p>
              </div>
              <button 
                onClick={handleClose} 
                className="rounded-lg p-1.5 text-muted hover:text-ink hover:bg-surface-hover"
              >
                <X size={20} />
              </button>
            </div>

            {error && <div className="mb-3 rounded-lg bg-error-light px-3 py-2 text-xs text-error-text" role="alert">{error}</div>}

            {/* Add member search */}
            <div className="mb-6 space-y-2">
              <label className="block text-xs font-semibold text-ink">Add Member to Roster</label>
              <div className="flex gap-2" ref={dropRef}>
                <div className="relative flex-1">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    type="text"
                    placeholder="Search church members..."
                    value={memberSearch}
                    onChange={e => { setMemberSearch(e.target.value); setDropdownOpen(true); setAddMemberId(null) }}
                    onFocus={() => setDropdownOpen(true)}
                    className="w-full rounded-lg border border-input-border bg-bg pl-9 pr-3 py-1.5 text-xs text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
                  />
                  {dropdownOpen && filtered.length > 0 && (
                    <ul className="absolute z-10 mt-1 max-h-40 w-full overflow-y-auto rounded-lg border border-surface-border bg-bg shadow-card">
                      {filtered.slice(0, 10).map(m => (
                        <li key={m.id}>
                          <button
                            type="button"
                            onClick={() => { setAddMemberId(m.id); setMemberSearch(m.name); setDropdownOpen(false) }}
                            className="w-full text-left px-3 py-2 text-xs text-ink hover:bg-surface-hover"
                          >
                            {m.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <select
                  value={addRole}
                  onChange={e => setAddRole(e.target.value as MinistryRole)}
                  className="rounded-lg border border-input-border bg-bg px-2.5 py-1.5 text-xs text-ink outline-none focus:border-primary"
                >
                  <option value="member">Member</option>
                  <option value="assistant">Assistant</option>
                  <option value="leader">Leader</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddMember}
                  disabled={busy || !addMemberId}
                  className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-bg hover:bg-primary-hover disabled:opacity-50 transition shrink-0"
                >
                  Add
                </button>
              </div>
            </div>

            {/* Members List */}
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              <p className="text-xs font-semibold text-ink">Active Members Roster</p>
              {detail.members.length === 0 ? (
                <p className="text-xs text-muted italic">No members assigned to this roster yet.</p>
              ) : (
                <div className="divide-y divide-surface-divider border border-surface-border rounded-xl bg-surface overflow-hidden">
                  {detail.members.map(m => (
                    <div key={m.id} className="flex items-center justify-between p-3">
                      <div>
                        <p className="text-xs font-semibold text-ink">{m.name}</p>
                        <p className="text-[10px] text-muted">{(m as { phone?: string }).phone || 'No phone number'}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={m.pivot.role}
                          disabled={busy}
                          onChange={e => handleRoleChange(m.id, e.target.value as MinistryRole)}
                          className="rounded border border-input-border bg-bg px-2 py-0.5 text-[11px] text-ink outline-none focus:border-primary"
                        >
                          <option value="member">Member</option>
                          <option value="assistant">Assistant</option>
                          <option value="leader">Leader</option>
                        </select>
                        <button
                          onClick={() => handleRemove(m.id)}
                          disabled={busy}
                          className="text-error-text hover:text-error transition p-1"
                          title="Remove from roster"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="p-8 text-center text-sm text-error-text">Failed to load roster.</div>
        )}
      </div>
    </dialog>
  )
}
