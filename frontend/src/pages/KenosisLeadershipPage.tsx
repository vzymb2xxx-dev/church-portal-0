import { useState, useEffect, useCallback } from 'react'
import { useOutletContext, useParams, useNavigate } from 'react-router-dom'
import { DepartmentPage, type DeptTabGroup } from '../lib/DepartmentPage'
import { Award, Calendar, Check, Search, Pencil, Trash2, Users, GraduationCap } from 'lucide-react'
import {
  fetchKenosisEnrollment,
  toggleLesson,
  type Member,
  type KenosisEnrollment,
  type KenosisMember,
} from '../lib/api'
import { Skeleton, FormModal, useConfirm, useToast, useAccent, Table, TableHead, TableRow, TableCell, SortHeader } from '../lib/ui'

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

type KRow = KenosisMember & { categories: string[]; groupName: string; roleName: string }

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

  const openView = (s: KRow) => { setViewing(s); setEditing(null) }
  const openEdit = (s: KRow) => { setEditing(s); setViewing(null) }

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

      {/* Summary cards per track */}
      {!loading && data && allTrackLabels.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {data.tracks.map(t => {
            const count = rows.filter(r => r.categories.includes(t.label)).length
            const total = rows.length
            const pct = total > 0 ? Math.round((count / total) * 100) : 0
            return (
              <button
                key={t.id}
                onClick={() => setFilterTrack(filterTrack === t.label ? '' : t.label)}
                className={`flex flex-col rounded-xl border p-3 text-left transition hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
                  filterTrack === t.label ? 'border-primary ring-1 ring-primary' : 'border-surface-border bg-surface'
                }`}
              >
                <span className={`mb-1 inline-block w-fit rounded px-1.5 py-0.5 text-[10px] font-bold ${TRACK_COLORS[t.label] ?? 'bg-surface-hover text-muted'}`}>
                  {t.label}
                </span>
                <span className="text-2xl font-bold text-ink leading-none">{count}</span>
                <span className="text-[10px] text-muted mt-1">{pct}% of students</span>
              </button>
            )
          })}
        </div>
      )}

      {/* Overview stats */}
      {!loading && data && (
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-2 rounded-lg bg-surface px-4 py-2">
            <Users size={16} className="text-muted" />
            <span className="text-sm text-muted">Total Students</span>
            <span className="text-sm font-bold text-ink">{rows.length}</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-surface px-4 py-2">
            <GraduationCap size={16} className="text-muted" />
            <span className="text-sm text-muted">Leaders</span>
            <span className="text-sm font-bold text-ink">{rows.filter(r => r.roleName === 'Leader').length}</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-surface px-4 py-2">
            <Award size={16} className="text-muted" />
            <span className="text-sm text-muted">Potential Leaders</span>
            <span className="text-sm font-bold text-ink">{rows.filter(r => r.roleName === 'Potential Leader').length}</span>
          </div>
        </div>
      )}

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
              <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-muted">Actions</th>
            </tr>
          </TableHead>
          <tbody className="divide-y divide-surface-divider">
            {filtered.map(student => (
              <TableRow
                key={student.id}
                clickable
                onClick={() => openView(student)}
              >
                <TableCell truncate>
                  <span className="text-sm font-medium text-ink group-hover:text-primary group-hover:underline transition-colors">
                    {student.name}
                  </span>
                </TableCell>
                <TableCell truncate className="text-muted">{student.groupName || '—'}</TableCell>
                <TableCell>
                  {student.roleName ? (
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${student.roleName === 'Leader' ? 'bg-growth-5 text-growth-5-text' : 'bg-accent-light text-accent-text'}`}>
                      {student.roleName}
                    </span>
                  ) : <span className="text-sm text-muted">—</span>}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {student.categories.map(cat => (
                      <span key={cat} className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${TRACK_COLORS[cat] ?? 'bg-surface-hover text-muted'}`}>{cat}</span>
                    ))}
                  </div>
                </TableCell>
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
              </TableRow>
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

export function KenosisLeadershipPage() {
  useAccent()
  const { tab = 'timeline' } = useParams<{ tab: string }>()
  const navigate = useNavigate()

  const tabGroups: DeptTabGroup[] = [
    {
      items: [
        { key: 'timeline', label: 'Annual Timeline', icon: Calendar },
        { key: 'enrollment', label: 'Student Enrollment', icon: Award },
      ],
    },
  ]

  return (
    <DepartmentPage
      title="Kenosis Leadership"
      subtitle="Annual leadership training program"
      coordinator="Ailene Tumobo"
      icon={Award}
      tabGroups={tabGroups}
      activeTab={tab}
      onTabChange={(key) => navigate(`/admin/kenosis/${key}`)}
    >
      <div className="space-y-6">
        {tab === 'timeline' && (
          <div className="space-y-8">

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
          </div>
        )}

        {tab === 'enrollment' && (
          <KenosisStudentsManager />
        )}
      </div>
    </DepartmentPage>
  )
}
