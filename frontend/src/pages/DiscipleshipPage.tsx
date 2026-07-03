import { useState, useEffect, useCallback } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  fetchMonitoring,
  toggleLesson,
  fetchLifeGroupReport,
  fetchLessons,
  fetchKenosisEnrollment,
  createLesson,
  updateLesson,
  deleteLesson,
  fetchGroups,
  STATUSES,
  type Member,
  type Group,
  type MonitoringData,
  type MonitoringMember,
  type LifeGroupReport as LifeGroupReportData,
  type Lesson,
  type LessonPayload,
  type KenosisEnrollment,
} from '../lib/api'
import { ErrorBanner, Skeleton, FormModal, FieldError, useConfirm, useToast } from '../lib/ui'
import { Search, Check, GraduationCap, Users, Filter, Plus, Pencil, Trash2, BookOpen, Award } from 'lucide-react'

type OutletContext = {
  token: string
  user: { role: string }
  members: Member[]
  refreshMembers: () => void
}

type Tab = 'monitoring' | 'life-group' | 'kenosis' | 'lessons'

export function DiscipleshipPage() {
  const { token } = useOutletContext<OutletContext>()
  const [tab, setTab] = useState<Tab>('monitoring')

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light">
          <GraduationCap size={22} strokeWidth={1.5} className="text-primary-text" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-ink">Discipleship</h1>
          <p className="text-sm text-muted">NLJ lesson tracking and life group reports</p>
        </div>
      </div>

      <div className="mb-4 flex gap-1 border-b border-surface-border">
        <TabButton active={tab === 'monitoring'} onClick={() => setTab('monitoring')} icon={<Check size={16} strokeWidth={1.5} />}>
          NLJ Monitoring
        </TabButton>
        <TabButton active={tab === 'life-group'} onClick={() => setTab('life-group')} icon={<Users size={16} strokeWidth={1.5} />}>
          Life Group Report
        </TabButton>
        <TabButton active={tab === 'kenosis'} onClick={() => setTab('kenosis')} icon={<Award size={16} strokeWidth={1.5} />}>
          Kenosis Training
        </TabButton>
        <TabButton active={tab === 'lessons'} onClick={() => setTab('lessons')} icon={<BookOpen size={16} strokeWidth={1.5} />}>
          Lessons
        </TabButton>
      </div>

      {tab === 'monitoring' ? <MonitoringSheet token={token} /> :
       tab === 'life-group' ? <LifeGroupReport token={token} /> :
       tab === 'kenosis' ? <KenosisEnrollmentSheet token={token} /> :
       <LessonsManager token={token} />}
    </div>
  )
}

function TabButton({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
        active ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-ink'
      }`}
    >
      {icon}
      {children}
    </button>
  )
}

// ── NLJ Monitoring Sheet ──

export function MonitoringSheet({ token }: { token: string }) {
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
    <div>
      {error && <div className="mb-4"><ErrorBanner message={error} onDismiss={() => setError('')} /></div>}

      <div className="mb-4 flex flex-wrap items-center gap-2">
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

// ── Kenosis Leadership Training Enrollment Sheet ──

const KENOSIS_TRACK_COLORS: Record<string, string> = {
  'ANT': 'bg-growth-2 text-growth-2-text',
  'ANT · C-STEP': 'bg-growth-2 text-growth-2-text',
  'ELEPHANT': 'bg-growth-3 text-growth-3-text',
  'DOVE': 'bg-primary-light text-primary-text',
  'DOVE · For Requirements': 'bg-primary-light text-primary-text',
  'OX': 'bg-accent-light text-accent-text',
  'LION': 'bg-accent-light text-accent-text',
  'MTC': 'bg-growth-5 text-growth-5-text',
}

function trackColor(label: string): string {
  // Strip "Kenosis " prefix if it slipped through, then look up
  const key = label.replace(/^Kenosis\s+/, '')
  return KENOSIS_TRACK_COLORS[key] ?? 'bg-surface-hover text-muted'
}

function KenosisEnrollmentSheet({ token }: { token: string }) {
  const [data, setData] = useState<KenosisEnrollment | null>(null)
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [groupId, setGroupId] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [enrollment, groupList] = await Promise.all([
        fetchKenosisEnrollment(token, groupId ? { group_id: groupId } : undefined),
        fetchGroups(token),
      ])
      setData(enrollment)
      setGroups(groupList.data)
    } catch {
      setError('Failed to load Kenosis enrollment data.')
    } finally {
      setLoading(false)
    }
  }, [token, groupId])

  useEffect(() => { load() }, [load])

  const filteredMembers = (data?.members ?? []).filter(m =>
    !search || m.name.toLowerCase().includes(search.toLowerCase())
  )

  // Summary: count members per track
  const trackCounts = (data?.tracks ?? []).map(t => ({
    ...t,
    count: (data?.members ?? []).filter(m => t.id.toString() in m.enrolled_tracks).length,
  }))

  return (
    <div>
      {error && <div className="mb-4"><ErrorBanner message={error} onDismiss={() => setError('')} /></div>}

      {/* Legend */}
      <div className="mb-4 rounded-xl border border-surface-border bg-surface p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Training Tracks</p>
        <div className="flex flex-wrap gap-2">
          {(data?.tracks ?? []).map(t => (
            <div key={t.id} className="flex items-center gap-1.5">
              <span className={`rounded px-2 py-0.5 text-xs font-medium ${trackColor(t.label)}`}>{t.label}</span>
              <span className="text-xs text-muted">
                {trackCounts.find(tc => tc.id === t.id)?.count ?? 0}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[160px]">
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search students…"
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
      ) : !data || filteredMembers.length === 0 ? (
        <div className="rounded-xl border border-surface-border bg-surface p-8 text-center text-sm text-muted">
          No Kenosis students found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-surface-border bg-surface-hover text-left">
                <th className="sticky left-0 z-10 bg-surface-hover px-3 py-2.5 font-semibold text-ink whitespace-nowrap">
                  Student
                </th>
                {data.tracks.map(t => (
                  <th
                    key={t.id}
                    className={`px-2 py-2 text-center font-semibold whitespace-nowrap ${trackColor(t.label)}`}
                    title={t.name}
                  >
                    {t.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map(member => (
                <tr key={member.id} className="border-b border-surface-divider hover:bg-surface-hover/50">
                  <td className="sticky left-0 z-10 bg-surface px-3 py-2 whitespace-nowrap">
                    <div className="font-medium text-ink">{member.name}</div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-medium ${STATUSES[member.status].bg} ${STATUSES[member.status].text}`}>
                        {STATUSES[member.status].label}
                      </span>
                      {member.church_role && (
                        <span className="text-[10px] text-muted truncate max-w-[100px]">{member.church_role}</span>
                      )}
                    </div>
                    {member.group && (
                      <div className="text-[10px] text-muted mt-0.5">{member.group.name}</div>
                    )}
                  </td>
                  {data.tracks.map(t => {
                    const enrolled = t.id.toString() in member.enrolled_tracks
                    const completedAt = member.enrolled_tracks[t.id.toString()]
                    return (
                      <td key={t.id} className="px-1 py-1 text-center">
                        {enrolled ? (
                          <span
                            title={completedAt ? `Completed ${completedAt}` : 'Enrolled — in progress'}
                            className={`inline-flex h-6 w-6 items-center justify-center rounded text-xs ${
                              completedAt
                                ? 'bg-growth-5 text-growth-5-text'
                                : trackColor(t.label)
                            }`}
                          >
                            {completedAt ? <Check size={14} strokeWidth={2} /> : '·'}
                          </span>
                        ) : (
                          <span className="inline-block h-6 w-6" aria-hidden="true" />
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-2 text-xs text-muted">
        <span className="inline-flex items-center gap-1 mr-3">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-surface-hover text-[9px]">·</span>
          Enrolled / in progress
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-growth-5 text-growth-5-text"><Check size={10} strokeWidth={2} /></span>
          Completed
        </span>
        <span className="ml-3 text-muted">{filteredMembers.length} student{filteredMembers.length !== 1 ? 's' : ''}</span>
      </p>
    </div>
  )
}

// ── Life Group Report ──

function LifeGroupReport({ token }: { token: string }) {
  const [data, setData] = useState<LifeGroupReportData | null>(null)
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [groupId, setGroupId] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [report, groupList] = await Promise.all([
        fetchLifeGroupReport(token, groupId ? { group_id: groupId } : undefined),
        fetchGroups(token),
      ])
      setData(report)
      setGroups(groupList.data)
    } catch {
      setError('Failed to load life group report.')
    } finally {
      setLoading(false)
    }
  }, [token, groupId])

  useEffect(() => { load() }, [load])

  const tiers = [
    {
      key: 'functional' as const,
      label: 'Functional',
      description: 'Do 2–4 Basic Lifestyle',
      color: 'bg-growth-4 text-growth-4-text',
      count: data?.totals.functional ?? 0,
      members: data?.tiers.functional ?? [],
    },
    {
      key: 'feasible' as const,
      label: 'Feasible',
      description: 'Do 1 Basic Lifestyle',
      color: 'bg-growth-2 text-growth-2-text',
      count: data?.totals.feasible ?? 0,
      members: data?.tiers.feasible ?? [],
    },
    {
      key: 'foundational' as const,
      label: 'Foundational',
      description: 'Under Follow Up',
      color: 'bg-growth-1 text-growth-1-text',
      count: data?.totals.foundational ?? 0,
      members: data?.tiers.foundational ?? [],
    },
  ]

  return (
    <div>
      {error && <div className="mb-4"><ErrorBanner message={error} onDismiss={() => setError('')} /></div>}

      <div className="mb-4 flex items-center gap-2">
        <Filter size={16} strokeWidth={1.5} className="text-muted" />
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
      ) : !data ? (
        <div className="rounded-xl border border-surface-border bg-surface p-8 text-center text-sm text-muted">No data.</div>
      ) : (
        <>
          {/* Summary stats */}
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Total Members" value={data.totals.total} />
            {tiers.map(t => (
              <StatCard key={t.key} label={t.label} value={t.count} accent={t.color} />
            ))}
          </div>

          {/* Three tier columns */}
          <div className="grid gap-4 lg:grid-cols-3">
            {tiers.map(tier => (
              <div key={tier.key} className="rounded-xl border border-surface-border bg-surface overflow-hidden">
                <div className={`flex items-center justify-between px-4 py-3 ${tier.color}`}>
                  <div>
                    <h3 className="text-sm font-bold">{tier.label}</h3>
                    <p className="text-xs opacity-80">{tier.description}</p>
                  </div>
                  <span className="text-2xl font-bold">{tier.count}</span>
                </div>
                <div className="max-h-[400px] overflow-y-auto">
                  {tier.members.length === 0 ? (
                    <p className="px-4 py-6 text-center text-xs text-muted">No members</p>
                  ) : (
                    <ul className="divide-y divide-surface-divider">
                      {tier.members.map(m => {
                        // Extract the legend code from notes: "Functional | Leader" → "Leader"
                        const legendCode = m.notes?.includes('|') ? m.notes.split('|')[1]?.trim() : null
                        return (
                          <li key={m.id} className="flex items-center justify-between px-4 py-2.5 hover:bg-surface-hover/50">
                            <div>
                              <div className="text-sm font-medium text-ink">{m.name}</div>
                              <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted mt-0.5">
                                <span className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-medium ${STATUSES[m.status].bg} ${STATUSES[m.status].text}`}>
                                  {STATUSES[m.status].label}
                                </span>
                                {legendCode && (
                                  <span className="inline-block rounded bg-surface-hover px-1.5 py-0.5 text-[10px] font-medium text-muted border border-surface-border">
                                    {legendCode}
                                  </span>
                                )}
                                {m.group && <span className="text-muted">{m.group.name}</span>}
                              </div>
                            </div>
                            {m.church_role && (
                              <span className="rounded bg-accent-light px-1.5 py-0.5 text-[10px] font-medium text-accent-text truncate max-w-[100px] ml-2 shrink-0">
                                {m.church_role}
                              </span>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Legend key */}
          <div className="mt-4 rounded-xl border border-surface-border bg-surface p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Legend</p>
            <div className="grid gap-x-8 gap-y-1 text-xs sm:grid-cols-2 lg:grid-cols-3">
              <span><span className="font-medium text-ink">L</span> = Life Group Leader</span>
              <span><span className="font-medium text-ink">PL</span> = Potential Leader</span>
              <span><span className="font-medium text-ink">A</span> = Active</span>
              <span><span className="font-medium text-ink">IA</span> = Inactive</span>
              <span><span className="font-medium text-ink">DC</span> = Did Not Continue</span>
              <span><span className="font-medium text-ink">LGM</span> = LG Member</span>
              <span><span className="font-medium text-ink">OG</span> = On-going Follow Up</span>
              <span><span className="font-medium text-ink">D</span> = Done Follow Up</span>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function StatCard({ label, value, accent }: { label: string; value: number; accent?: string }) {
  return (
    <div className="rounded-xl border border-surface-border bg-surface p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${accent ?? 'text-ink'}`}>{value}</p>
    </div>
  )
}

// ── Lessons Management ──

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

function LessonForm({ lesson, onSave, onCancel, saving, onDirtyChange }: {
  lesson?: Lesson | null
  onSave: (payload: LessonPayload) => Promise<void>
  onCancel: () => void
  saving: boolean
  onDirtyChange: (dirty: boolean) => void
}) {
  const [name, setName] = useState(lesson?.name ?? '')
  const [track, setTrack] = useState<Lesson['track']>(lesson?.track ?? 'follow_up')
  const [sortOrder, setSortOrder] = useState(lesson?.sort_order?.toString() ?? '')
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
            <option value="kenosis">Kenosis</option>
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

export function LessonsManager({ token }: { token: string }) {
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
        <p className="text-sm text-muted">Manage lesson catalog across all three tracks.</p>
        <button onClick={() => { setEditing(null); setShowForm(true) }} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Plus size={18} strokeWidth={1.5} />Add Lesson</button>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      {showForm && (
        <LessonForm
          lesson={editing}
          onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditing(null) }}
          saving={saving}
          onDirtyChange={() => {}}
        />
      )}

      {loading ? (
        <Skeleton className="h-64" />
      ) : (
        <div className="space-y-6">
          {(['follow_up', 'nlj', 'milestone', 'kenosis'] as const).map(track => (
            <div key={track}>
              <div className="mb-2 flex items-center gap-2">
                <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${TRACK_BADGE[track]}`}>{TRACK_LABELS[track]}</span>
                <span className="text-xs text-muted">{grouped[track].length} lesson{grouped[track].length !== 1 ? 's' : ''}</span>
              </div>
              {grouped[track].length === 0 ? (
                <p className="rounded-lg border border-surface-border bg-surface px-4 py-3 text-sm text-muted">No lessons in this track yet.</p>
              ) : (
                <div className="overflow-hidden rounded-xl border border-surface-border bg-surface">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-surface-hover border-b border-surface-divider">
                      <tr>
                        <th scope="col" className="px-4 py-2 font-medium text-muted text-xs uppercase tracking-wider">Name</th>
                        <th scope="col" className="px-4 py-2 font-medium text-muted text-xs uppercase tracking-wider">Order</th>
                        <th scope="col" className="px-4 py-2 text-right font-medium text-muted text-xs uppercase tracking-wider">Actions</th>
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
