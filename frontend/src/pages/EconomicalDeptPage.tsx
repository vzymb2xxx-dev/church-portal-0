import { useState, useEffect, useCallback } from 'react'
import { useOutletContext, useParams, useNavigate } from 'react-router-dom'
import {
  fetchMonitoring,
  toggleLesson,
  fetchLessons,
  createLesson,
  updateLesson,
  deleteLesson,
  fetchGroups,
  fetchKenosisEnrollment,
  type Member,
  type Group,
  type MonitoringData,
  type MonitoringMember,
  type Lesson,
  type LessonPayload,
  type KenosisEnrollment,
  type KenosisMember,
} from '../lib/api'
import { ErrorBanner, Skeleton, FormModal, FieldError, useConfirm, useToast, useAccent, Table, TableHead, SortHeader } from '../lib/ui'
import {
  Search, Check, GraduationCap, Plus, Pencil, Trash2,
  Calendar, CheckSquare, PlusCircle, Heart,
  ArrowRight, UserCheck
} from 'lucide-react'

type OutletContext = {
  token: string
  user: { role: string }
  members: Member[]
  refreshMembers: () => void
}

// --- Kenosis Timeline Data ---
interface KenosisStage {
  name: string
  months: string[]
  description: string
  activities: string[]
}

const KENOSIS_STAGES: KenosisStage[] = [
  {
    name: 'Immersion Stage',
    months: ['January', 'July'],
    description: 'Period of incubation, prayer nights, and leadership consolidation.',
    activities: [
      'Kenosis Leadership Prayer night (Incubation)',
      'Kenosis Leadership Training launch',
      'Px3 List Gathering',
      'NLJ Retreat & Graduation'
    ]
  },
  {
    name: 'Cultivation Stage',
    months: ['February', 'August'],
    description: 'Focusing on evangelism and cultivation of target lists.',
    activities: [
      'Prayer for 3 (BHS)',
      'Kenosis Leadership Training course',
      'Evangelism & Follow up Training'
    ]
  },
  {
    name: 'Casting Stage',
    months: ['March', 'September'],
    description: 'Practicum application of leadership skills and active outreach.',
    activities: [
      'Kenosis Leadership Practicum',
      'Evangelism campaigns',
      'Follow-up & consolidation',
      'Invitation to Life Groups & Church services'
    ]
  },
  {
    name: 'Nurturing Stage',
    months: ['April', 'October'],
    description: 'Nurturing new decisions and setting up discipleship structures.',
    activities: [
      'Follow-up & Winning consolidation',
      'Personal invitations',
      'General Data Monitoring',
      'New Life Journey Orientation'
    ]
  },
  {
    name: 'Sprouting Stage',
    months: ['May', 'November'],
    description: 'Starting the class lessons and commands of Christ training.',
    activities: [
      'New Life Journey Class (Commands of Christ Part 1)',
      'General Data Monitoring updates'
    ]
  },
  {
    name: 'Harvest Stage',
    months: ['June', 'December'],
    description: 'Completing the cycle, training orientations, and retreat preparation.',
    activities: [
      'New Life Journey Class (Commands of Christ Part 2)',
      'Kenosis Leadership Training Orientation for next cycle',
      'NLJ Retreat Preparation'
    ]
  }
]

// --- Local Storage Mock Data Setup ---

interface PrayerTarget {
  id: string
  name: string
  relationship: string
  leader: string
  praying: boolean
  invited: boolean
  attended: boolean
  converted: boolean
}

interface FollowUpCard {
  id: string
  name: string
  phone: string
  consolidator: string
  visitDate: string
  stage: 'New Visitor' | 'First Call' | 'Home Visit' | 'In Life Group'
}

export function EconomicalDeptPage() {
  useAccent()
  const { token, members } = useOutletContext<OutletContext>()
  const { tab = 'nlj' } = useParams<{ tab: string }>()
  const navigate = useNavigate()

  // NLJ Class Sub-Tabs: 'monitoring' | 'lessons'
  const [nljSubTab, setNljSubTab] = useState<'monitoring' | 'lessons'>('monitoring')

  // Data Monitoring Sub-Tabs: 'prayer3' | 'followup' | 'threef'
  const [monitoringSubTab, setMonitoringSubTab] = useState<'prayer3' | 'followup' | 'threef'>('prayer3')

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light">
            <GraduationCap size={22} strokeWidth={1.5} className="text-primary-text" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-ink">Economical Department</h1>
            <p className="text-xs text-muted">Coordinator & Assistant Coordinator</p>
          </div>
        </div>
      </div>

      {/* Main Tabs */}
      <div className="flex border-b border-surface-border overflow-x-auto gap-1">
        <button
          onClick={() => navigate('/admin/economical/nlj')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
            tab === 'nlj' ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          <GraduationCap size={18} strokeWidth={1.5} />
          New Life Journey Class
        </button>
        <button
          onClick={() => navigate('/admin/economical/kenosis')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
            tab === 'kenosis' ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          <Calendar size={18} strokeWidth={1.5} />
          Kenosis Leadership Training
        </button>
        <button
          onClick={() => navigate('/admin/economical/monitoring')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
            tab === 'monitoring' ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          <CheckSquare size={18} strokeWidth={1.5} />
          General Data Monitoring
        </button>
      </div>

      {/* Tab content */}
      <div className="space-y-6">
        
        {/* --- New Life Journey Class --- */}
        {tab === 'nlj' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-surface border border-surface-border rounded-xl p-4">
              <div>
                <h2 className="text-sm font-bold text-ink">New Life Journey Class Operations</h2>
                <p className="text-xs text-muted">Coordinators</p>
              </div>
              <div className="flex gap-1.5 rounded-lg bg-surface-hover p-1">
                <button
                  onClick={() => setNljSubTab('monitoring')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    nljSubTab === 'monitoring' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  Student Monitoring
                </button>
                <button
                  onClick={() => setNljSubTab('lessons')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    nljSubTab === 'lessons' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  Lesson Catalog
                </button>
              </div>
            </div>

            {nljSubTab === 'monitoring' ? (
              <MonitoringSheet token={token} />
            ) : (
              <LessonsManager token={token} />
            )}
          </div>
        )}

        {/* --- Kenosis Leadership Training --- */}
        {tab === 'kenosis' && (
          <div className="space-y-8">
            <div className="bg-surface border border-surface-border rounded-xl p-5 md:p-6 space-y-4">
              <div>
                <h2 className="text-sm font-bold text-ink">Kenosis Leadership Training Management</h2>
                <p className="text-xs text-muted">Coordinators</p>
              </div>
              <p className="text-xs text-muted leading-relaxed">
                Kenosis is our annual intensive discipleship and leadership training program, preparing mature members to lead Life Groups and serve as coordinators.
              </p>
            </div>

            {/* Annual Timeline Stage View */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-ink px-1 flex items-center gap-2">
                <Calendar size={18} className="text-primary" />
                Annual Timeline Process
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {KENOSIS_STAGES.map((stage, i) => (
                  <div key={i} className="rounded-xl border border-surface-border bg-surface p-5 hover:shadow-card transition flex flex-col">
                    <div className="flex justify-between items-start gap-2 mb-2">
                      <h4 className="text-sm font-bold text-ink">{stage.name}</h4>
                      <span className="text-[10px] font-bold text-primary bg-primary-light px-2.5 py-0.5 rounded-full whitespace-nowrap">
                        {stage.months.join(' / ')}
                      </span>
                    </div>
                    <p className="text-xs text-muted mb-4 flex-1">{stage.description}</p>
                    <ul className="space-y-1.5 border-t border-surface-divider pt-3">
                      {stage.activities.map((act, j) => (
                        <li key={j} className="text-xs text-muted flex items-start gap-2">
                          <Check size={14} className="text-primary shrink-0 mt-0.5" />
                          <span>{act}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Students List Component */}
            <KenosisStudentsManager />
          </div>
        )}

        {/* --- General Data Monitoring --- */}
        {tab === 'monitoring' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-surface border border-surface-border rounded-xl p-4 overflow-x-auto gap-4">
              <div>
                <h2 className="text-sm font-bold text-ink">General Data Monitoring Dashboard</h2>
                <p className="text-xs text-muted">G12 Consolidation & Expansion Records</p>
              </div>
              <div className="flex gap-1.5 rounded-lg bg-surface-hover p-1 shrink-0">
                <button
                  onClick={() => setMonitoringSubTab('prayer3')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    monitoringSubTab === 'prayer3' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  Prayer for 3 List
                </button>
                <button
                  onClick={() => setMonitoringSubTab('followup')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    monitoringSubTab === 'followup' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  Follow-up Board
                </button>
                <button
                  onClick={() => setMonitoringSubTab('threef')}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    monitoringSubTab === 'threef' ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
                  }`}
                >
                  Three F Categorization
                </button>
              </div>
            </div>

            {monitoringSubTab === 'prayer3' && <PrayerThreeList token={token} members={members} />}
            {monitoringSubTab === 'followup' && <FollowUpManager token={token} members={members} />}
            {monitoringSubTab === 'threef' && <ThreeFCategorizer token={token} members={members} />}
          </div>
        )}

      </div>
    </div>
  )
}

// ==========================================
// --- NLJ MONITORING & LESSONS (Adapted) ---
// ==========================================

function MonitoringSheet({ token }: { token: string }) {
  const [data, setData] = useState<MonitoringData | null>(null)
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [groupId, setGroupId] = useState('')
  const [toggling, setToggling] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [monitoring, groupList] = await Promise.all([
        fetchMonitoring(token, groupId ? { group_id: groupId } : undefined),
        fetchGroups(token),
      ])
      setData(monitoring)
      setGroups(groupList.data)
    } catch {
      setError('Failed to load discipleship data.')
    } finally {
      setLoading(false)
    }
  }, [token, groupId])

  useEffect(() => { load() }, [load])

  async function handleToggle(lessonId: number, memberId: number) {
    const key = `${lessonId}-${memberId}`
    setToggling(key)
    try {
      const result = await toggleLesson(token, lessonId, memberId)
      setData(prev => {
        if (!prev) return prev
        return {
          ...prev,
          members: prev.members.map(m =>
            m.id === memberId
              ? {
                  ...m,
                  completed_lessons: result.completed
                    ? [...m.completed_lessons, lessonId]
                    : m.completed_lessons.filter((id) => id !== lessonId),
                }
              : m
          ),
        }
      })
    } catch {
      setError('Failed to toggle lesson.')
    } finally {
      setToggling(null)
    }
  }

  const filteredMembers = data?.members.filter(m =>
    !search || m.name.toLowerCase().includes(search.toLowerCase())
  ) ?? []

  const followUpLessons = data?.lessons?.follow_up ?? []
  const nljLessons = data?.lessons?.nlj ?? []
  const milestones = data?.lessons?.milestone ?? []

  return (
    <div className="space-y-4">
      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[160px]">
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search members…"
            className="w-full rounded-lg border border-input-border bg-bg pl-9 pr-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
          />
        </div>
        <select
          value={groupId}
          onChange={(e) => setGroupId(e.target.value)}
          className="rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
        >
          <option value="">All Groups</option>
          {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </div>

      {loading ? (
        <Skeleton className="h-96" />
      ) : filteredMembers.length === 0 ? (
        <div className="rounded-xl border border-surface-border bg-surface p-8 text-center text-sm text-muted">
          No members found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-surface-border bg-surface-hover text-left">
                <th className="sticky left-0 z-10 bg-surface-hover px-3 py-2.5 font-semibold text-ink whitespace-nowrap" rowSpan={2}>Name</th>
                <th className="px-2 py-1.5 text-center font-semibold text-muted" colSpan={followUpLessons.length}>Follow-Up</th>
                <th className="px-2 py-1.5 text-center font-semibold text-muted" colSpan={nljLessons.length}>New Life Journey</th>
                <th className="px-2 py-1.5 text-center font-semibold text-muted" colSpan={milestones.length}>Milestones</th>
              </tr>
              <tr className="border-b border-surface-border bg-surface-hover text-center">
                {followUpLessons.map(l => (
                  <th key={l.id} className="px-1 py-1.5 font-medium text-muted" title={l.name}>L{l.sort_order}</th>
                ))}
                {nljLessons.map(l => (
                  <th key={l.id} className="px-1 py-1.5 font-medium text-muted" title={l.name}>L{l.sort_order}</th>
                ))}
                {milestones.map(l => (
                  <th key={l.id} className="px-1 py-1.5 font-medium text-muted whitespace-nowrap" title={l.name}>
                    {l.name === 'NLJ Orientation' ? 'Orient' :
                     l.name === 'Water Baptism' ? 'WB' :
                     l.name === 'NLJ Retreat' ? 'Retreat' :
                     l.name === 'NLJ Graduation' ? 'Grad.' : l.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map(member => (
                <tr key={member.id} className="border-b border-surface-divider hover:bg-surface-hover/50">
                  <td className="sticky left-0 z-10 bg-surface px-3 py-2 whitespace-nowrap">
                    <div className="font-medium text-ink">{member.name}</div>
                    {member.church_role && (
                      <div className="text-[10px] text-muted truncate max-w-[140px]">{member.church_role}</div>
                    )}
                  </td>
                  {followUpLessons.map(lesson => (
                    <LessonCell
                      key={lesson.id}
                      lesson={lesson}
                      member={member}
                      toggling={toggling}
                      onToggle={handleToggle}
                    />
                  ))}
                  {nljLessons.map(lesson => (
                    <LessonCell
                      key={lesson.id}
                      lesson={lesson}
                      member={member}
                      toggling={toggling}
                      onToggle={handleToggle}
                    />
                  ))}
                  {milestones.map(lesson => (
                    <LessonCell
                      key={lesson.id}
                      lesson={lesson}
                      member={member}
                      toggling={toggling}
                      onToggle={handleToggle}
                      isMilestone
                    />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-2 text-xs text-muted">
        Click a cell to toggle lesson completion. {filteredMembers.length} member{filteredMembers.length !== 1 ? 's' : ''} shown.
      </p>
    </div>
  )
}

function LessonCell({
  lesson,
  member,
  toggling,
  onToggle,
  isMilestone = false,
}: {
  lesson: Lesson
  member: MonitoringMember
  toggling: string | null
  onToggle: (lessonId: number, memberId: number) => void
  isMilestone?: boolean
}) {
  const completed = member.completed_lessons.includes(lesson.id)
  const isToggling = toggling === `${lesson.id}-${member.id}`

  return (
    <td className="px-1 py-1 text-center">
      <button
        onClick={() => onToggle(lesson.id, member.id)}
        disabled={isToggling}
        title={completed ? `${lesson.name} — completed` : `Mark ${lesson.name} as complete`}
        aria-label={completed ? `${lesson.name} completed` : `Mark ${lesson.name} as complete`}
        className={`inline-flex h-6 w-6 items-center justify-center rounded text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-50 ${
          completed
            ? isMilestone
              ? 'bg-accent-light text-accent-text'
              : 'bg-primary-light text-primary-text'
            : 'bg-surface-hover text-transparent hover:bg-surface-divider hover:text-muted'
        }`}
      >
        {completed && <Check size={14} strokeWidth={2} />}
      </button>
    </td>
  )
}

const TRACK_LABELS: Record<Lesson['track'], string> = {
  follow_up: 'Follow-Up',
  nlj: 'New Life Journey',
  milestone: 'Milestone',
  kenosis: 'Kenosis',
}

const TRACK_BADGE: Record<Lesson['track'], string> = {
  follow_up: 'bg-primary-light text-primary-text',
  nlj: 'bg-accent-light text-accent-text',
  milestone: 'bg-growth-4 text-growth-4-text',
  kenosis: 'bg-growth-5 text-growth-5-text',
}

function LessonForm({ lesson, onSave, onCancel, saving }: {
  lesson?: Lesson | null
  onSave: (payload: LessonPayload) => Promise<void>
  onCancel: () => void
  saving: boolean
}) {
  const [name, setName] = useState(lesson?.name ?? '')
  const [track, setTrack] = useState<Lesson['track']>(lesson?.track ?? 'follow_up')
  const [sortOrder, setSortOrder] = useState(lesson?.sort_order?.toString() ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [dirty, setDirty] = useState(false)

  function setField<T>(setter: (v: T) => void, value: T) {
    setter(value)
    setDirty(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})
    if (!name.trim()) { setErrors({ name: 'Name is required' }); return }
    const payload: LessonPayload = {
      name: name.trim(),
      track,
      ...(sortOrder ? { sort_order: parseInt(sortOrder, 10) } : {}),
    }
    await onSave(payload)
  }

  return (
    <FormModal title={lesson ? 'Edit Lesson' : 'New Lesson'} onClose={onCancel} dirty={dirty}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="lesson-name" className="mb-1 block text-sm font-medium text-ink">Name</label>
          <input id="lesson-name" type="text" value={name} onChange={e => setField(setName, e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" autoFocus />
          {errors.name && <FieldError message={errors.name} />}
        </div>
        <div>
          <label htmlFor="lesson-track" className="mb-1 block text-sm font-medium text-ink">Track</label>
          <select id="lesson-track" value={track} onChange={e => setField(setTrack, e.target.value as Lesson['track'])} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
            <option value="follow_up">Follow-Up</option>
            <option value="nlj">New Life Journey</option>
            <option value="milestone">Milestone</option>
          </select>
        </div>
        <div>
          <label htmlFor="lesson-sort" className="mb-1 block text-sm font-medium text-ink">Sort order <span className="text-muted font-normal">(optional)</span></label>
          <input id="lesson-sort" type="number" min={1} value={sortOrder} onChange={e => setField(setSortOrder, e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">Cancel</button>
          <button type="submit" disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">{saving ? 'Saving…' : lesson ? 'Update' : 'Add Lesson'}</button>
        </div>
      </form>
    </FormModal>
  )
}

function LessonsManager({ token }: { token: string }) {
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Lesson | null>(null)
  const [saving, setSaving] = useState(false)
  const { confirm, dialog } = useConfirm()
  const { toast, toastElements } = useToast()

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    fetchLessons(token)
      .then(setLessons)
      .catch(() => { setError('Failed to load lessons'); setLessons([]) })
      .finally(() => setLoading(false))
  }, [token])

  useEffect(() => { load() }, [load])

  async function handleSave(payload: LessonPayload) {
    setSaving(true)
    try {
      if (editing) {
        await updateLesson(token, editing.id, payload)
        toast('Lesson updated')
      } else {
        await createLesson(token, payload)
        toast('Lesson created')
      }
      setShowForm(false)
      setEditing(null)
      load()
    } catch {
      setError('Failed to save lesson')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    const lesson = lessons.find(l => l.id === id)
    const name = lesson?.name ?? 'this lesson'
    const ok = await confirm(`Delete ${name}? Member completion records for this lesson will also be removed.`)
    if (!ok) return
    try {
      await deleteLesson(token, id)
      toast(`${name} deleted`)
      load()
    } catch { setError('Failed to delete lesson') }
  }

  const grouped: Record<Lesson['track'], Lesson[]> = {
    follow_up: lessons.filter(l => l.track === 'follow_up'),
    nlj: lessons.filter(l => l.track === 'nlj'),
    milestone: lessons.filter(l => l.track === 'milestone'),
    kenosis: lessons.filter(l => l.track === 'kenosis'),
  }

  return (
    <div className="space-y-4">
      {dialog}
      {toastElements}
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted">Manage lesson catalog across all three tracks.</p>
        <button onClick={() => { setEditing(null); setShowForm(true) }} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Plus size={18} strokeWidth={1.5} />Add Lesson</button>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      {showForm && (
        <LessonForm
          lesson={editing}
          onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditing(null) }}
          saving={saving}
        />
      )}

      {loading ? (
        <Skeleton className="h-64" />
      ) : (
        <div className="space-y-6">
          {(['follow_up', 'nlj', 'milestone', 'kenosis'] as const).map(track => (
            <div key={track}>
              <div className="mb-2 flex items-center gap-2">
                <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${TRACK_BADGE[track]}`}>{TRACK_LABELS[track]}</span>
                <span className="text-[11px] text-muted">{grouped[track].length} lesson{grouped[track].length !== 1 ? 's' : ''}</span>
              </div>
              {grouped[track].length === 0 ? (
                <p className="rounded-lg border border-surface-border bg-surface px-4 py-3 text-xs text-muted">No lessons in this track yet.</p>
              ) : (
                <div className="overflow-hidden rounded-xl border border-surface-border bg-surface">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-surface-hover border-b border-surface-divider">
                      <tr>
                        <th scope="col" className="px-4 py-2 font-medium text-muted text-[10px] uppercase tracking-wider">Name</th>
                        <th scope="col" className="px-4 py-2 font-medium text-muted text-[10px] uppercase tracking-wider">Order</th>
                        <th scope="col" className="px-4 py-2 text-right font-medium text-muted text-[10px] uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-divider text-ink">
                      {grouped[track].sort((a, b) => a.sort_order - b.sort_order).map(l => (
                        <tr key={l.id}>
                          <td className="px-4 py-2.5 font-medium">{l.name}</td>
                          <td className="px-4 py-2.5 text-muted">{l.sort_order}</td>
                          <td className="px-4 py-2.5 text-right">
                            <div className="flex justify-end gap-1">
                              <button onClick={() => { setEditing(l); setShowForm(true) }} className="rounded p-1.5 text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label={`Edit ${l.name}`}><Pencil size={14} strokeWidth={1.5} /></button>
                              <button onClick={() => handleDelete(l.id)} className="rounded p-1.5 text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label={`Delete ${l.name}`}><Trash2 size={14} strokeWidth={1.5} /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ==========================================
// --- KENOSIS STUDENTS CRUD MANAGER -------
// ==========================================

// ── Row type used across KenosisStudentsManager ──
type KRow = KenosisMember & { categories: string[]; groupName: string; roleName: string }

// ── Detail modal ──
function KenosisDetailModal({ student, tracks, trackColors, onClose, onEdit }: {
  student: KRow; tracks: KenosisEnrollment['tracks']
  trackColors: Record<string, string>; onClose: () => void; onEdit: () => void
}) {
  return (
    <FormModal title={student.name} onClose={onClose}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {student.roleName && (
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${student.roleName === 'Leader' ? 'bg-growth-5 text-growth-5-text' : 'bg-accent-light text-accent-text'}`}>
              {student.roleName}
            </span>
          )}
          {student.groupName && (
            <span className="rounded-full bg-surface-hover px-2.5 py-0.5 text-xs text-muted">{student.groupName}</span>
          )}
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Kenosis Category</p>
          <div className="flex flex-wrap gap-2">
            {student.categories.length > 0 ? student.categories.map(cat => (
              <span key={cat} className={`rounded px-2.5 py-1 text-xs font-medium ${trackColors[cat] ?? 'bg-surface-hover text-muted'}`}>{cat}</span>
            )) : <span className="text-sm text-muted">No category assigned</span>}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">All Tracks</p>
          <div className="space-y-1.5">
            {tracks.map(t => {
              const enrolled = t.id.toString() in student.enrolled_tracks
              return (
                <div key={t.id} className="flex items-center justify-between rounded-lg bg-surface-hover px-3 py-2">
                  <span className="text-sm text-ink">{t.label}</span>
                  {enrolled
                    ? <span className={`rounded px-2 py-0.5 text-[11px] font-medium ${trackColors[t.label] ?? 'bg-surface-hover text-muted'}`}>Enrolled</span>
                    : <span className="text-xs text-muted">—</span>}
                </div>
              )
            })}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Close</button>
          <button onClick={onEdit} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
            <Pencil size={14} strokeWidth={1.5} />Edit
          </button>
        </div>
      </div>
    </FormModal>
  )
}

// ── Edit form modal ──
function KenosisEditModal({ student, tracks, trackColors, token, onClose, onSaved }: {
  student: KRow; tracks: KenosisEnrollment['tracks']
  trackColors: Record<string, string>; token: string
  onClose: () => void; onSaved: () => void
}) {
  const [checked, setChecked] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(tracks.map(t => [t.id.toString(), t.id.toString() in student.enrolled_tracks]))
  )
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  async function handleSave() {
    setSaving(true); setErr('')
    try {
      for (const t of tracks) {
        const key = t.id.toString()
        if ((key in student.enrolled_tracks) !== (checked[key] ?? false)) {
          await toggleLesson(token, t.id, student.id)
        }
      }
      onSaved()
    } catch { setErr('Failed to save changes.') }
    finally { setSaving(false) }
  }

  return (
    <FormModal title={`Edit — ${student.name}`} onClose={onClose}>
      <div className="space-y-4">
        {err && <div className="rounded-lg bg-error-light px-3 py-2 text-sm text-error-text">{err}</div>}
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">Kenosis Category Enrollment</p>
        <div className="space-y-2">
          {tracks.map(t => (
            <label key={t.id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-surface-border bg-bg px-3 py-2.5 hover:bg-surface-hover">
              <input type="checkbox" checked={checked[t.id.toString()] ?? false}
                onChange={e => setChecked(prev => ({ ...prev, [t.id.toString()]: e.target.checked }))}
                className="h-4 w-4 rounded border-input-border accent-primary" />
              <span className={`rounded px-2 py-0.5 text-xs font-medium ${trackColors[t.label] ?? 'bg-surface-hover text-muted'}`}>{t.label}</span>
              <span className="flex-1 text-xs text-muted">{t.name}</span>
            </label>
          ))}
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} disabled={saving} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </div>
    </FormModal>
  )
}

function KenosisStudentsManager() {
  const { token } = useOutletContext<OutletContext>()
  const [data, setData] = useState<KenosisEnrollment | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filterTrack, setFilterTrack] = useState('')
  const [sortKey, setSortKey] = useState<'name' | 'group' | 'role' | 'category'>('name')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [viewing, setViewing] = useState<KRow | null>(null)
  const [editing, setEditing] = useState<KRow | null>(null)
  const { confirm, dialog } = useConfirm()
  const { toast, toastElements } = useToast()

  const load = useCallback(() => {
    setLoading(true)
    fetchKenosisEnrollment(token)
      .then(setData)
      .catch(() => setError('Failed to load Kenosis enrollment data.'))
      .finally(() => setLoading(false))
  }, [token])

  useEffect(() => { load() }, [load])

  const TRACK_COLORS: Record<string, string> = {
    'ANT': 'bg-growth-2 text-growth-2-text',
    'ANT · C-STEP Training': 'bg-growth-2 text-growth-2-text',
    'ELEPHANT': 'bg-growth-3 text-growth-3-text',
    'DOVE': 'bg-primary-light text-primary-text',
    'DOVE · For Requirements': 'bg-primary-light text-primary-text',
    'OX': 'bg-accent-light text-accent-text',
    'LION': 'bg-accent-light text-accent-text',
    'MTC': 'bg-growth-5 text-growth-5-text',
  }

  function toggleSort(key: typeof sortKey) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('asc') }
  }

  const rows: KRow[] = (data?.members ?? []).map(m => ({
    ...m,
    categories: (data?.tracks ?? [])
      .filter(t => t.id.toString() in m.enrolled_tracks)
      .map(t => t.label),
    groupName: m.group?.name ?? '',
    roleName: m.church_role === 'Life Group Leader' ? 'Leader'
      : m.church_role ? 'Potential Leader'
      : '',
  }))

  const filtered = rows
    .filter(r =>
      (!search || r.name.toLowerCase().includes(search.toLowerCase())) &&
      (!filterTrack || r.categories.includes(filterTrack))
    )
    .sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1
      if (sortKey === 'name')     return dir * a.name.localeCompare(b.name)
      if (sortKey === 'group')    return dir * a.groupName.localeCompare(b.groupName)
      if (sortKey === 'role')     return dir * a.roleName.localeCompare(b.roleName)
      if (sortKey === 'category') return dir * (a.categories[0] ?? '').localeCompare(b.categories[0] ?? '')
      return 0
    })

  const allTrackLabels = (data?.tracks ?? []).map(t => t.label)

  async function handleDelete(student: KRow) {
    const ok = await confirm(`Remove ${student.name} from all Kenosis tracks?`)
    if (!ok) return
    try {
      for (const t of (data?.tracks ?? [])) {
        if (t.id.toString() in student.enrolled_tracks) {
          await toggleLesson(token, t.id, student.id)
        }
      }
      toast(`${student.name} removed`)
      load()
    } catch { setError('Failed to remove student.') }
  }

  function openView(s: KRow) { setViewing(s); setEditing(null) }
  function openEdit(s: KRow) { setEditing(s); setViewing(null) }

  return (
    <div className="space-y-4">
      {dialog}
      {toastElements}

      {viewing && data && (
        <KenosisDetailModal student={viewing} tracks={data.tracks} trackColors={TRACK_COLORS}
          onClose={() => setViewing(null)} onEdit={() => { openEdit(viewing); setViewing(null) }} />
      )}
      {editing && data && (
        <KenosisEditModal student={editing} tracks={data.tracks} trackColors={TRACK_COLORS}
          token={token} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); toast('Enrollment updated'); load() }} />
      )}
      {/* Header + filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[160px]">
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search students…"
            className="w-full rounded-lg border border-input-border bg-bg pl-9 pr-3 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
          />
        </div>
        <select
          value={filterTrack}
          onChange={e => setFilterTrack(e.target.value)}
          className={`rounded-lg border bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${filterTrack ? 'border-primary' : 'border-input-border'}`}
        >
          <option value="">All categories</option>
          {allTrackLabels.map(label => (
            <option key={label} value={label}>{label}</option>
          ))}
        </select>
      </div>

      {error && <div className="rounded-lg bg-error-light px-3 py-2 text-sm text-error-text">{error}</div>}

      {/* Mobile cards */}
      {!loading && filtered.length > 0 && (
        <div className="space-y-3 sm:hidden">
          {filtered.map(student => (
            <div
              key={student.id}
              onClick={() => openView(student)}
              className="cursor-pointer rounded-xl border border-surface-border bg-bg p-4 shadow-card hover:bg-surface-hover transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium text-ink">{student.name}</p>
                {student.roleName && (
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${student.roleName === 'Leader' ? 'bg-growth-5 text-growth-5-text' : 'bg-accent-light text-accent-text'}`}>
                    {student.roleName}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-muted">{student.groupName || '—'}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {student.categories.map(cat => (
                  <span key={cat} className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${TRACK_COLORS[cat] ?? 'bg-surface-hover text-muted'}`}>{cat}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Desktop table */}
      {loading ? (
        <Skeleton className="h-64" />
      ) : filtered.length === 0 ? (
        <div className="hidden sm:flex rounded-xl border border-surface-border bg-bg p-8 text-center text-sm text-muted justify-center">
          No students match your filters.
        </div>
      ) : (
        <Table>
          <TableHead>
            <tr>
              <SortHeader label="Name"     sortBy="name"     sortKey={sortKey} sortDir={sortDir} onSort={k => toggleSort(k as typeof sortKey)} />
              <SortHeader label="Group"    sortBy="group"    sortKey={sortKey} sortDir={sortDir} onSort={k => toggleSort(k as typeof sortKey)} />
              <SortHeader label="Role"     sortBy="role"     sortKey={sortKey} sortDir={sortDir} onSort={k => toggleSort(k as typeof sortKey)} />
              <SortHeader label="Category" sortBy="category" sortKey={sortKey} sortDir={sortDir} onSort={k => toggleSort(k as typeof sortKey)} />
              <th scope="col" className="px-4 py-3 text-right font-medium text-muted">Actions</th>
            </tr>
          </TableHead>
          <tbody className="divide-y divide-surface-divider">
            {filtered.map(student => (
              <tr
                key={student.id}
                onClick={() => openView(student)}
                className="group cursor-pointer hover:bg-surface-hover transition-colors"
              >
                <td className="px-4 py-3 text-sm font-medium text-ink group-hover:text-primary group-hover:underline transition-colors">
                  {student.name}
                </td>
                <td className="px-4 py-3 text-sm text-muted">{student.groupName || '—'}</td>
                <td className="px-4 py-3">
                  {student.roleName ? (
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${student.roleName === 'Leader' ? 'bg-growth-5 text-growth-5-text' : 'bg-accent-light text-accent-text'}`}>
                      {student.roleName}
                    </span>
                  ) : <span className="text-sm text-muted">—</span>}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {student.categories.map(cat => (
                      <span key={cat} className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${TRACK_COLORS[cat] ?? 'bg-surface-hover text-muted'}`}>{cat}</span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 text-right space-x-1" onClick={e => e.stopPropagation()}>
                  <button
                    onClick={() => openEdit(student)}
                    className="inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"
                  >
                    <Pencil size={14} strokeWidth={1.5} />Edit
                  </button>
                  <button
                    onClick={() => handleDelete(student)}
                    className="inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring min-h-[44px]"
                  >
                    <Trash2 size={14} strokeWidth={1.5} />Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      {!loading && (
        <div className="flex items-center justify-between rounded-lg bg-surface px-4 py-2.5 text-sm text-muted">
          <span>{filtered.length} student{filtered.length !== 1 ? 's' : ''}</span>
          {filterTrack && (
            <button onClick={() => setFilterTrack('')} className="text-xs text-primary hover:underline focus-visible:outline-none">
              Clear filter
            </button>
          )}
        </div>
      )}
    </div>
  )
}

// ==========================================
// --- PRAYER FOR 3 LISTS -------------------
// ==========================================

function PrayerThreeList({ token: _token, members }: { token: string; members: Member[] }) {
  const [list, setList] = useState<PrayerTarget[]>([])
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [rel, setRel] = useState('')
  const [leader, setLeader] = useState('')

  useEffect(() => {
    const raw = localStorage.getItem('cc_prayer_three_lists')
    if (raw) {
      setList(JSON.parse(raw))
    } else {
      // Seed default prayer targets
      const defaults: PrayerTarget[] = [
        { id: '1', name: 'John Doe', relationship: 'Friend', leader: 'Leader A', praying: true, invited: true, attended: false, converted: false },
        { id: '2', name: 'Maria Santos', relationship: 'Family', leader: 'Leader B', praying: true, invited: true, attended: true, converted: false },
        { id: '3', name: 'Pedro Penduko', relationship: 'Co-worker', leader: 'Leader C', praying: true, invited: false, attended: false, converted: false }
      ]
      localStorage.setItem('cc_prayer_three_lists', JSON.stringify(defaults))
      setList(defaults)
    }
  }, [])

  const save = (newList: PrayerTarget[]) => {
    localStorage.setItem('cc_prayer_three_lists', JSON.stringify(newList))
    setList(newList)
  }

  const handleToggleCheck = (id: string, field: 'praying' | 'invited' | 'attended' | 'converted') => {
    const updated = list.map(item => {
      if (item.id === id) {
        return { ...item, [field]: !item[field] }
      }
      return item
    })
    save(updated)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !rel.trim() || !leader.trim()) return

    const newTarget: PrayerTarget = {
      id: Date.now().toString(),
      name: name.trim(),
      relationship: rel.trim(),
      leader,
      praying: true,
      invited: false,
      attended: false,
      converted: false
    }

    save([...list, newTarget])
    setName('')
    setRel('')
    setLeader('')
    setShowForm(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <div>
          <h3 className="text-sm font-bold text-ink">Prayer for 3 lists (BHS - Bless, Help, Share)</h3>
          <p className="text-xs text-muted">Core group members praying and evangelizing 3 targets daily</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-bg hover:bg-primary-hover transition"
        >
          <PlusCircle size={16} />
          Add Target
        </button>
      </div>

      {/* Grid of Targets */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map(target => (
          <div key={target.id} className="rounded-xl border border-surface-border bg-surface p-4 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start">
                <h4 className="text-sm font-bold text-ink">{target.name}</h4>
                <span className="text-[10px] text-muted bg-surface-hover px-2 py-0.5 rounded-full">{target.relationship}</span>
              </div>
              <p className="text-[11px] text-muted mt-1">Interceding Leader: <span className="font-semibold text-ink/80">{target.leader}</span></p>
            </div>

            {/* Checkbox pipeline */}
            <div className="grid grid-cols-4 gap-1 border-t border-surface-divider pt-3 mt-4 text-center">
              <button 
                onClick={() => handleToggleCheck(target.id, 'praying')}
                className={`flex flex-col items-center gap-1 p-1.5 rounded transition ${target.praying ? 'bg-primary-light text-primary-text' : 'bg-surface-hover text-muted hover:text-ink'}`}
              >
                <Heart size={14} fill={target.praying ? 'currentColor' : 'none'} />
                <span className="text-[9px]">Praying</span>
              </button>
              <button 
                onClick={() => handleToggleCheck(target.id, 'invited')}
                className={`flex flex-col items-center gap-1 p-1.5 rounded transition ${target.invited ? 'bg-accent-light text-accent-text' : 'bg-surface-hover text-muted hover:text-ink'}`}
              >
                <Plus size={14} />
                <span className="text-[9px]">Invited</span>
              </button>
              <button 
                onClick={() => handleToggleCheck(target.id, 'attended')}
                className={`flex flex-col items-center gap-1 p-1.5 rounded transition ${target.attended ? 'bg-warning-light text-warning-text' : 'bg-surface-hover text-muted hover:text-ink'}`}
              >
                <Calendar size={14} />
                <span className="text-[9px]">Attended</span>
              </button>
              <button 
                onClick={() => handleToggleCheck(target.id, 'converted')}
                className={`flex flex-col items-center gap-1 p-1.5 rounded transition ${target.converted ? 'bg-success-light text-success-text' : 'bg-surface-hover text-muted hover:text-ink'}`}
              >
                <UserCheck size={14} />
                <span className="text-[9px]">Decided</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {showForm && (
        <FormModal title="Add Evangelism Target (Prayer for 3)" onClose={() => setShowForm(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Target Name</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Samuel Cruz" className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Relationship</label>
                <input type="text" value={rel} onChange={e => setRel(e.target.value)} placeholder="e.g. Neighbor" className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Praying Leader</label>
                <select value={leader} onChange={e => setLeader(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" required>
                  <option value="">Select Leader</option>
                  {members.slice(0, 15).map(m => <option key={m.id} value={m.name}>{m.name}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-surface-border px-4 py-2 text-xs text-ink hover:bg-surface-hover">Cancel</button>
              <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-bg hover:bg-primary-hover">Add Target</button>
            </div>
          </form>
        </FormModal>
      )}
    </div>
  )
}

// ==========================================
// --- FOLLOW UP MONITORING BOARD -----------
// ==========================================

function FollowUpManager({ token: _token, members }: { token: string; members: Member[] }) {
  const [cards, setCards] = useState<FollowUpCard[]>([])
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [consolidator, setConsolidator] = useState('')
  
  useEffect(() => {
    const raw = localStorage.getItem('cc_follow_up_cards')
    if (raw) {
      setCards(JSON.parse(raw))
    } else {
      const defaults: FollowUpCard[] = [
        { id: '1', name: 'Robert Reyes', phone: '0917-888-1234', consolidator: 'Leader A', visitDate: '2026-06-25', stage: 'New Visitor' },
        { id: '2', name: 'Cecilia Cruz', phone: '0918-999-5678', consolidator: 'Leader B', visitDate: '2026-06-20', stage: 'First Call' },
        { id: '3', name: 'Grace Santos', phone: '0922-333-4444', consolidator: 'Leader C', visitDate: '2026-06-18', stage: 'Home Visit' },
        { id: '4', name: 'Eduardo Gomez', phone: '0905-111-2222', consolidator: 'Leader A', visitDate: '2026-06-10', stage: 'In Life Group' }
      ]
      localStorage.setItem('cc_follow_up_cards', JSON.stringify(defaults))
      setCards(defaults)
    }
  }, [])

  const save = (newCards: FollowUpCard[]) => {
    localStorage.setItem('cc_follow_up_cards', JSON.stringify(newCards))
    setCards(newCards)
  }

  const handleMoveCard = (id: string, direction: 'forward' | 'backward') => {
    const stages: FollowUpCard['stage'][] = ['New Visitor', 'First Call', 'Home Visit', 'In Life Group']
    const updated = cards.map(c => {
      if (c.id === id) {
        const idx = stages.indexOf(c.stage)
        let nextIdx = idx
        if (direction === 'forward' && idx < stages.length - 1) nextIdx = idx + 1
        if (direction === 'backward' && idx > 0) nextIdx = idx - 1
        return { ...c, stage: stages[nextIdx] }
      }
      return c
    })
    save(updated)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !phone.trim() || !consolidator.trim()) return

    const newCard: FollowUpCard = {
      id: Date.now().toString(),
      name: name.trim(),
      phone: phone.trim(),
      consolidator,
      visitDate: new Date().toISOString().split('T')[0],
      stage: 'New Visitor'
    }

    save([...cards, newCard])
    setName('')
    setPhone('')
    setConsolidator('')
    setShowForm(false)
  }

  const columns: { title: FollowUpCard['stage']; color: string }[] = [
    { title: 'New Visitor', color: 'border-t-2 border-t-primary' },
    { title: 'First Call', color: 'border-t-2 border-t-warning' },
    { title: 'Home Visit', color: 'border-t-2 border-t-accent' },
    { title: 'In Life Group', color: 'border-t-2 border-t-success' }
  ]

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <div>
          <h3 className="text-sm font-bold text-ink">Visitor Consolidation follow-up</h3>
          <p className="text-xs text-muted">Consolidation pipeline tracking visitors to stable disciples</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-bg hover:bg-primary-hover transition"
        >
          <PlusCircle size={16} />
          Register Visitor
        </button>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
        {columns.map(col => {
          const colCards = cards.filter(c => c.stage === col.title)
          return (
            <div key={col.title} className="rounded-xl border border-surface-border bg-surface/50 p-3 min-h-[300px]">
              <div className={`flex justify-between items-center pb-2 mb-3 border-b border-surface-divider ${col.color}`}>
                <h4 className="text-xs font-bold text-ink">{col.title}</h4>
                <span className="text-[10px] bg-surface-divider px-2 py-0.5 rounded-full font-semibold">{colCards.length}</span>
              </div>
              <div className="space-y-3">
                {colCards.map(card => (
                  <div key={card.id} className="rounded-lg border border-surface-border bg-surface p-3 shadow-sm hover:shadow-md transition space-y-2">
                    <div>
                      <h5 className="text-xs font-bold text-ink">{card.name}</h5>
                      <p className="text-[10px] text-muted font-mono">{card.phone}</p>
                    </div>
                    <div className="text-[10px] text-muted">
                      <p>Consolidator: <span className="font-semibold text-ink/75">{card.consolidator}</span></p>
                      <p className="mt-0.5">Visit: {card.visitDate}</p>
                    </div>
                    {/* Move controls */}
                    <div className="flex justify-end gap-1 border-t border-surface-divider/40 pt-2 mt-2">
                      {col.title !== 'New Visitor' && (
                        <button 
                          onClick={() => handleMoveCard(card.id, 'backward')}
                          className="p-1 rounded hover:bg-surface-divider text-muted hover:text-ink transition text-[10px] font-bold"
                          title="Move back"
                        >
                          ←
                        </button>
                      )}
                      {col.title !== 'In Life Group' && (
                        <button 
                          onClick={() => handleMoveCard(card.id, 'forward')}
                          className="p-1 rounded hover:bg-surface-divider text-muted hover:text-ink transition text-[10px] font-bold flex items-center gap-0.5"
                          title="Move forward"
                        >
                          Next <ArrowRight size={10} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {showForm && (
        <FormModal title="Register New Visitor for Follow-up" onClose={() => setShowForm(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Visitor Name</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Jane Doe" className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Phone Number</label>
                <input type="text" value={phone} onChange={e => setPhone(e.target.value)} placeholder="e.g. 0917-000-0000" className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Consolidator</label>
                <select value={consolidator} onChange={e => setConsolidator(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" required>
                  <option value="">Select Consolidator</option>
                  {members.slice(0, 15).map(m => <option key={m.id} value={m.name}>{m.name}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-surface-border px-4 py-2 text-xs text-ink hover:bg-surface-hover">Cancel</button>
              <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-bg hover:bg-primary-hover">Register Follow-up</button>
            </div>
          </form>
        </FormModal>
      )}
    </div>
  )
}

// ==========================================
// --- THREE F CATEGORIZATION ----------------
// ==========================================

function ThreeFCategorizer({ token: _token, members }: { token: string; members: Member[] }) {
  const [search, setSearch] = useState('')
  const [categoryMap, setCategoryMap] = useState<Record<number, 'Functional' | 'Feasible' | 'Foundational' | ''>>({})

  useEffect(() => {
    const raw = localStorage.getItem('cc_three_f_life_group')
    if (raw) {
      setCategoryMap(JSON.parse(raw))
    } else {
      // Seed defaults
      const seed: Record<number, 'Functional' | 'Feasible' | 'Foundational'> = {}
      members.slice(0, 12).forEach((m, idx) => {
        const cats: ('Functional' | 'Feasible' | 'Foundational')[] = ['Functional', 'Feasible', 'Foundational']
        seed[m.id] = cats[idx % 3]
      })
      localStorage.setItem('cc_three_f_life_group', JSON.stringify(seed))
      setCategoryMap(seed)
    }
  }, [members])

  const save = (updated: Record<number, 'Functional' | 'Feasible' | 'Foundational' | ''>) => {
    localStorage.setItem('cc_three_f_life_group', JSON.stringify(updated))
    setCategoryMap(updated)
  }

  const handleSetCategory = (memberId: number, cat: 'Functional' | 'Feasible' | 'Foundational' | '') => {
    save({ ...categoryMap, [memberId]: cat })
  }

  const functional   = members.filter(m => categoryMap[m.id] === 'Functional')
  const feasible     = members.filter(m => categoryMap[m.id] === 'Feasible')
  const foundational = members.filter(m => categoryMap[m.id] === 'Foundational')

  const filteredMembers = members.filter(m =>
    !search || m.name.toLowerCase().includes(search.toLowerCase())
  )

  const COLUMNS = [
    {
      key: 'Functional' as const,
      label: 'Functional',
      subtitle: 'Do 2–4 Basic Lifestyles',
      badge: 'bg-success-light text-success-text',
      bar: 'bg-success',
      members: functional,
    },
    {
      key: 'Feasible' as const,
      label: 'Feasible',
      subtitle: 'Do 1 Basic Lifestyle',
      badge: 'bg-accent-light text-accent-text',
      bar: 'bg-accent',
      members: feasible,
    },
    {
      key: 'Foundational' as const,
      label: 'Foundational',
      subtitle: 'Under Follow-Up',
      badge: 'bg-primary-light text-primary-text',
      bar: 'bg-primary',
      members: foundational,
    },
  ]

  const totalCategorized = functional.length + feasible.length + foundational.length

  return (
    <div className="space-y-6">
      {/* Header + search */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-ink">Life Group Member Categorization</h3>
          <p className="text-xs text-muted">Classify members by their current discipleship lifestyle — Functional · Feasible · Foundational</p>
        </div>
        <div className="relative w-full sm:w-48 shrink-0">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search member..."
            className="w-full rounded-lg border border-input-border bg-bg pl-8 pr-3 py-1.5 text-xs text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
          />
        </div>
      </div>

      {/* Summary bar cards */}
      <div className="grid grid-cols-3 gap-4">
        {COLUMNS.map(col => {
          const pct = totalCategorized > 0 ? Math.round((col.members.length / totalCategorized) * 100) : 0
          return (
            <div key={col.key} className="rounded-xl border border-surface-border bg-surface p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${col.badge}`}>{col.label}</span>
                <span className="text-lg font-bold text-ink">{col.members.length}</span>
              </div>
              <p className="text-[10px] text-muted">{col.subtitle}</p>
              <div className="h-1.5 rounded-full bg-surface-divider overflow-hidden">
                <div className={`h-full rounded-full transition-all ${col.bar}`} style={{ width: `${pct}%` }} />
              </div>
              <p className="text-[10px] text-muted text-right">{pct}%</p>
            </div>
          )
        })}
      </div>

      {/* Assignment table */}
      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface">
        <table className="w-full text-xs text-left">
          <thead className="bg-surface-hover border-b border-surface-divider text-muted uppercase tracking-wider font-semibold text-[9px] sticky top-0 z-10">
            <tr>
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Growth Stage</th>
              <th className="px-4 py-2.5">Category</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-divider text-ink">
            {filteredMembers.length === 0 ? (
              <tr>
                <td colSpan={3} className="py-8 text-center text-muted">No members found.</td>
              </tr>
            ) : (
              filteredMembers.map(m => {
                const cat = categoryMap[m.id] || ''
                const badge =
                  cat === 'Functional'   ? 'bg-success-light text-success-text' :
                  cat === 'Feasible'     ? 'bg-accent-light text-accent-text' :
                  cat === 'Foundational' ? 'bg-primary-light text-primary-text' : ''
                return (
                  <tr key={m.id} className="hover:bg-surface-hover/20">
                    <td className="px-4 py-2.5 font-medium">{m.name}</td>
                    <td className="px-4 py-2.5 text-muted capitalize">{m.growth_stage?.replace('_', ' ') ?? '—'}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <select
                          value={cat}
                          onChange={e => handleSetCategory(m.id, e.target.value as any)}
                          className="rounded border border-input-border bg-bg px-2 py-0.5 text-xs text-ink outline-none focus:border-primary"
                        >
                          <option value="">Unclassified</option>
                          <option value="Functional">Functional</option>
                          <option value="Feasible">Feasible</option>
                          <option value="Foundational">Foundational</option>
                        </select>
                        {cat && (
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${badge}`}>{cat}</span>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Three-column roster view */}
      <div className="space-y-2">
        <h4 className="text-xs font-semibold text-ink px-1">Roster Summary by Category</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {COLUMNS.map(col => (
            <div key={col.key} className="rounded-xl border border-surface-border bg-surface p-4">
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-surface-divider">
                <div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${col.badge}`}>{col.label}</span>
                  <p className="text-[10px] text-muted mt-1">{col.subtitle}</p>
                </div>
                <span className="text-sm font-bold text-ink">{col.members.length}</span>
              </div>
              <ol className="space-y-1">
                {col.members.length === 0 ? (
                  <li className="text-[11px] text-muted italic">No members yet</li>
                ) : (
                  col.members.map((m, i) => (
                    <li key={m.id} className="text-xs text-ink flex items-center gap-2">
                      <span className="text-[10px] text-muted w-4 shrink-0">{i + 1}.</span>
                      {m.name}
                    </li>
                  ))
                )}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
