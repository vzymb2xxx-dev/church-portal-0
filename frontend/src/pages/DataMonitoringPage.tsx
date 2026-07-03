import { useState, useEffect, useCallback } from 'react'
import { useOutletContext, useParams, useNavigate } from 'react-router-dom'
import { DepartmentPage, type DeptTabGroup } from '../lib/DepartmentPage'
import {
  BarChart3, Heart, CheckSquare, Plus, PlusCircle,
  Calendar, UserCheck, ArrowRight, Search, Award
} from 'lucide-react'
import { FormModal, TableEmpty, Skeleton, Table, TableHead, TableRow, TableCell, SortHeader, useAccent } from '../lib/ui'
import { fetchKenosisEnrollment, type Member, type KenosisEnrollment, type KenosisMember } from '../lib/api'

type OutletContext = {
  token: string
  user: { role: string }
  members: Member[]
  refreshMembers: () => void
}

// ==========================================
// --- SHARED DASHBOARD PRIMITIVES ----------
// ==========================================

function StatCard({
  label, value, sub, color = 'text-ink', bg = 'bg-surface',
}: { label: string; value: string | number; sub?: string; color?: string; bg?: string }) {
  return (
    <div className={`flex flex-col justify-between rounded-xl border border-surface-border p-4 ${bg}`}>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
      {sub && <p className="text-[10px] text-muted mt-0.5">{sub}</p>}
    </div>
  )
}

function FunnelStep({ label, count, total, color }: { label: string; count: number; total: number; color: string }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0
  return (
    <div className="flex-1 min-w-0">
      <div className="text-[10px] text-muted mb-1 truncate">{label}</div>
      <div className="flex items-end gap-1.5">
        <span className="text-lg font-bold text-ink leading-none">{count}</span>
        <span className="text-[10px] text-muted pb-0.5">{pct}%</span>
      </div>
      <div className="mt-1.5 h-1.5 w-full rounded-full bg-surface-hover overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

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

// ==========================================
// --- PRAYER FOR 3 LISTS -------------------
// ==========================================

function PrayerThreeList({ members }: { members: Member[] }) {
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
    <div className="space-y-5">
      {/* ── Dashboard KPI bar ── */}
      <div className="rounded-2xl border border-surface-border bg-gradient-to-br from-surface to-bg p-5 shadow-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-ink">Prayer for 3 — BHS Pipeline</h3>
            <p className="text-xs text-muted mt-0.5">Bless · Help · Share — evangelism funnel tracker</p>
          </div>
          <span className="rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary-text">{list.length} targets</span>
        </div>
        <div className="flex gap-4 flex-wrap sm:flex-nowrap">
          <FunnelStep label="Praying" count={list.filter(t => t.praying).length} total={list.length} color="bg-primary" />
          <div className="hidden sm:flex items-center text-muted">→</div>
          <FunnelStep label="Invited" count={list.filter(t => t.invited).length} total={list.length} color="bg-accent" />
          <div className="hidden sm:flex items-center text-muted">→</div>
          <FunnelStep label="Attended" count={list.filter(t => t.attended).length} total={list.length} color="bg-warning" />
          <div className="hidden sm:flex items-center text-muted">→</div>
          <FunnelStep label="Decided" count={list.filter(t => t.converted).length} total={list.length} color="bg-success" />
        </div>
      </div>

      <div className="flex items-center justify-between px-1">
        <div>
          <h3 className="text-sm font-bold text-ink">Prayer Targets</h3>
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map(target => (
          <div key={target.id} className="rounded-xl border border-surface-border bg-surface p-4 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start">
                <h4 className="text-sm font-bold text-ink">{target.name}</h4>
                <span className="text-[10px] text-muted bg-surface-hover px-2 py-0.5 rounded-full">{target.relationship}</span>
              </div>
              <p className="text-[11px] text-muted mt-1">Interceding Leader: <span className="font-semibold text-ink/85">{target.leader}</span></p>
            </div>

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

function FollowUpManager({ members }: { members: Member[] }) {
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
    <div className="space-y-5">
      {/* ── Dashboard KPI bar ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          label="Total in Pipeline"
          value={cards.length}
          sub="visitors being consolidated"
          color="text-primary"
          bg="bg-gradient-to-br from-primary-light/40 to-surface"
        />
        {columns.map(col => (
          <div
            key={col.title}
            className="flex flex-col justify-between rounded-xl border border-surface-border bg-surface p-4"
          >
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">{col.title}</p>
            <p className="text-2xl font-bold mt-1 text-ink">{cards.filter(c => c.stage === col.title).length}</p>
            <div className={`mt-2 h-1 rounded-full ${col.color.replace('border-t-2 border-t-', 'bg-')}`} />
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between px-1">
        <div>
          <h3 className="text-sm font-bold text-ink">Consolidation Pipeline</h3>
          <p className="text-xs text-muted">Tracking visitors to stable disciples</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-bg hover:bg-primary-hover transition"
        >
          <PlusCircle size={16} />
          Register Visitor
        </button>
      </div>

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
                {colCards.map(card => {
                  const cardBg =
                    col.title === 'New Visitor' ? 'border-l-4 border-l-primary bg-primary-light/20 hover:bg-primary-light/30' :
                    col.title === 'First Call'   ? 'border-l-4 border-l-warning bg-warning-light/20 hover:bg-warning-light/30' :
                    col.title === 'Home Visit'   ? 'border-l-4 border-l-accent bg-accent-light/20 hover:bg-accent-light/30' :
                    'border-l-4 border-l-success bg-success-light/20 hover:bg-success-light/30';
                  return (
                    <div key={card.id} className={`rounded-lg border border-surface-border p-3 shadow-sm hover:shadow-md transition space-y-2 ${cardBg}`}>
                      <div>
                        <h5 className="text-xs font-bold text-ink">{card.name}</h5>
                        <p className="text-[10px] text-muted font-mono">{card.phone}</p>
                      </div>
                      <div className="text-[10px] text-muted">
                        <p>Consolidator: <span className="font-semibold text-ink/75">{card.consolidator}</span></p>
                        <p className="mt-0.5">Visit: {card.visitDate}</p>
                      </div>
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
                )
              })}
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

function ThreeFCategorizer({ members }: { members: Member[] }) {
  const [search, setSearch] = useState('')
  const [categoryMap, setCategoryMap] = useState<Record<number, 'Functional' | 'Feasible' | 'Foundational' | ''>>({})

  useEffect(() => {
    const raw = localStorage.getItem('cc_three_f_life_group')
    if (raw) {
      setCategoryMap(JSON.parse(raw))
    } else {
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

  const filteredMembers = members.filter(m =>
    !search || m.name.toLowerCase().includes(search.toLowerCase())
  )

  const unclassified = filteredMembers.filter(m => !categoryMap[m.id])
  const functional   = filteredMembers.filter(m => categoryMap[m.id] === 'Functional')
  const feasible     = filteredMembers.filter(m => categoryMap[m.id] === 'Feasible')
  const foundational = filteredMembers.filter(m => categoryMap[m.id] === 'Foundational')

  const totalCategorized = functional.length + feasible.length + foundational.length

  const COLUMNS = [
    {
      key: '' as const,
      label: 'Unclassified',
      subtitle: 'Not Categorized Yet',
      color: 'border-t-2 border-t-muted',
      badge: 'bg-surface-hover text-muted',
      bar: 'bg-muted',
      members: unclassified,
    },
    {
      key: 'Foundational' as const,
      label: 'Foundational',
      subtitle: 'Under Follow-Up',
      color: 'border-t-2 border-t-primary',
      badge: 'bg-primary-light text-primary-text',
      bar: 'bg-primary',
      members: foundational,
    },
    {
      key: 'Feasible' as const,
      label: 'Feasible',
      subtitle: 'Do 1 Basic Lifestyle',
      color: 'border-t-2 border-t-accent',
      badge: 'bg-accent-light text-accent-text',
      bar: 'bg-accent',
      members: feasible,
    },
    {
      key: 'Functional' as const,
      label: 'Functional',
      subtitle: 'Do 2–4 Basic Lifestyles',
      color: 'border-t-2 border-t-success',
      badge: 'bg-success-light text-success-text',
      bar: 'bg-success',
      members: functional,
    },
  ]

  return (
    <div className="space-y-6">
      {/* ── Dashboard KPI bar ── */}
      <div className="rounded-2xl border border-surface-border bg-gradient-to-br from-surface to-bg p-5 shadow-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-ink">Three F Categorization Overview</h3>
            <p className="text-xs text-muted">Distribution of members across Functional · Feasible · Foundational</p>
          </div>
          <span className="rounded-full bg-surface-hover px-3 py-1 text-xs font-semibold text-muted">
            {totalCategorized} / {members.length} categorized
          </span>
        </div>
        <div className="flex gap-0 overflow-hidden rounded-full h-3 bg-surface-hover mb-3">
          {COLUMNS.slice(1).map(col => {
            const pct = totalCategorized > 0 ? (col.members.length / totalCategorized) * 100 : 0
            return (
              <div
                key={col.key}
                title={`${col.label}: ${col.members.length}`}
                className={`h-full transition-all ${col.bar}`}
                style={{ width: `${pct}%` }}
              />
            )
          })}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {COLUMNS.slice(1).map(col => (
            <span key={col.key} className="text-[11px] text-muted flex items-center gap-1.5">
              <span className={`inline-block h-2 w-2 rounded-full ${col.bar}`} />
              <span className={`font-semibold px-1.5 py-0.5 rounded-full text-[10px] ${col.badge}`}>{col.label}</span>
              {col.members.length} members
              {totalCategorized > 0 && <span className="text-muted">({Math.round((col.members.length / totalCategorized) * 100)}%)</span>}
            </span>
          ))}
        </div>
      </div>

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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
        {COLUMNS.map(col => (
          <div key={col.key} className="rounded-xl border border-surface-border bg-surface/50 p-3 min-h-[300px]">
            <div className={`flex justify-between items-center pb-2 mb-3 border-b border-surface-divider ${col.color}`}>
              <div>
                <h4 className="text-xs font-bold text-ink">{col.label}</h4>
                <p className="text-[9px] text-muted mt-0.5">{col.subtitle}</p>
              </div>
              <span className="text-[10px] bg-surface-divider px-2 py-0.5 rounded-full font-semibold">{col.members.length}</span>
            </div>
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {col.members.length === 0 ? (
                <p className="text-center text-[10px] text-muted py-8 italic">No members</p>
              ) : (
                col.members.map(member => {
                  const cardBg =
                    col.key === 'Functional'   ? 'border-l-4 border-l-success bg-success-light/20 hover:bg-success-light/30' :
                    col.key === 'Feasible'     ? 'border-l-4 border-l-accent bg-accent-light/20 hover:bg-accent-light/30' :
                    col.key === 'Foundational' ? 'border-l-4 border-l-primary bg-primary-light/20 hover:bg-primary-light/30' :
                    'border-l-4 border-l-muted bg-surface hover:bg-surface-hover';
                  return (
                    <div key={member.id} className={`rounded-lg border border-surface-border p-3 shadow-sm hover:shadow-md transition space-y-2 ${cardBg}`}>
                      <div>
                        <h5 className="text-xs font-bold text-ink">{member.name}</h5>
                        <p className="text-[10px] text-muted">{member.group?.name || 'No Life Group'}</p>
                      </div>
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-muted font-medium capitalize">{member.growth_stage.replace('_', ' ')}</span>
                      </div>
                    <div className="flex justify-end gap-1 border-t border-surface-divider/40 pt-2 mt-2">
                      {col.key !== '' && (
                        <button 
                          onClick={() => {
                            const keys: ('' | 'Foundational' | 'Feasible' | 'Functional')[] = ['', 'Foundational', 'Feasible', 'Functional']
                            const currentIdx = keys.indexOf(col.key)
                            handleSetCategory(member.id, keys[currentIdx - 1])
                          }}
                          className="p-1 rounded hover:bg-surface-divider text-muted hover:text-ink transition text-[10px] font-bold"
                          title="Move back"
                        >
                          ←
                        </button>
                      )}
                      {col.key !== 'Functional' && (
                        <button 
                          onClick={() => {
                            const keys: ('' | 'Foundational' | 'Feasible' | 'Functional')[] = ['', 'Foundational', 'Feasible', 'Functional']
                            const currentIdx = keys.indexOf(col.key)
                            handleSetCategory(member.id, keys[currentIdx + 1])
                          }}
                          className="p-1 rounded hover:bg-surface-divider text-muted hover:text-ink transition text-[10px] font-bold flex items-center gap-0.5 animate-pulse"
                          title="Move forward"
                        >
                          Next <ArrowRight size={10} />
                        </button>
                      )}
                    </div>
                  </div>
                )
              }))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ==========================================
// --- KENOSIS ADMISSION STATUS (read-only) -
// ==========================================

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

type KAdmRow = KenosisMember & { categories: string[]; groupName: string; roleName: string }

function KenossisAdmissionStatus() {
  const { token } = useOutletContext<OutletContext>()
  const [data, setData] = useState<KenosisEnrollment | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filterTrack, setFilterTrack] = useState('')
  const [sortKey, setSortKey] = useState<'name' | 'group' | 'role' | 'category'>('name')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const load = useCallback(() => {
    setLoading(true)
    fetchKenosisEnrollment(token)
      .then(setData)
      .catch(() => setError('Failed to load Kenosis admission data.'))
      .finally(() => setLoading(false))
  }, [token])

  useEffect(() => { load() }, [load])

  function toggleSort(key: typeof sortKey) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('asc') }
  }

  const rows: KAdmRow[] = (data?.members ?? []).map(m => ({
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

  // Summary counts per track
  const trackSummary = (data?.tracks ?? []).map(t => ({
    label: t.label,
    name: t.name,
    count: rows.filter(r => r.categories.includes(t.label)).length,
  }))

  return (
    <div className="space-y-6">
      {/* ── Dashboard KPI bar ── */}
      {!loading && data && (
        <>
          <div className="rounded-2xl border border-surface-border bg-gradient-to-br from-surface to-bg p-5 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-ink">Kenosis Admission Overview</h3>
                <p className="text-xs text-muted">Track-by-track enrollment count — click a card to filter</p>
              </div>
              <span className="rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary-text">
                {rows.filter(r => r.categories.length > 0).length} admitted
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {trackSummary.map(t => (
                <button
                  key={t.label}
                  onClick={() => setFilterTrack(prev => prev === t.label ? '' : t.label)}
                  className={`group rounded-xl border p-4 text-left transition hover:shadow-card ${
                    filterTrack === t.label
                      ? 'border-primary bg-primary-light/20 ring-1 ring-primary'
                      : 'border-surface-border bg-surface hover:border-primary/40'
                  }`}
                >
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${TRACK_COLORS[t.label] ?? 'bg-surface-hover text-muted'}`}>
                    {t.label}
                  </span>
                  <p className="mt-3 text-2xl font-bold text-ink">{t.count}</p>
                  <p className="text-[10px] text-muted mt-0.5 truncate leading-tight">{t.name}</p>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[160px]">
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search members…"
            className="w-full rounded-lg border border-input-border bg-bg pl-9 pr-3 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
          />
        </div>
        <select
          value={filterTrack}
          onChange={e => setFilterTrack(e.target.value)}
          className={`rounded-lg border bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${
            filterTrack ? 'border-primary' : 'border-input-border'
          }`}
        >
          <option value="">All tracks</option>
          {allTrackLabels.map(label => (
            <option key={label} value={label}>{label}</option>
          ))}
        </select>
        {filterTrack && (
          <button
            onClick={() => setFilterTrack('')}
            className="text-xs text-primary hover:underline focus-visible:outline-none"
          >
            Clear filter
          </button>
        )}
      </div>

      {error && <div className="rounded-lg bg-error-light px-3 py-2 text-sm text-error-text">{error}</div>}

      {loading ? (
        <Skeleton className="h-64" />
      ) : (
        <Table>
          <TableHead>
            <tr>
              <SortHeader label="Name"     sortBy="name"     sortKey={sortKey} sortDir={sortDir} onSort={k => toggleSort(k as typeof sortKey)} />
              <SortHeader label="Life Group" sortBy="group"  sortKey={sortKey} sortDir={sortDir} onSort={k => toggleSort(k as typeof sortKey)} />
              <SortHeader label="Role"     sortBy="role"     sortKey={sortKey} sortDir={sortDir} onSort={k => toggleSort(k as typeof sortKey)} />
              <SortHeader label="Admitted Track(s)" sortBy="category" sortKey={sortKey} sortDir={sortDir} onSort={k => toggleSort(k as typeof sortKey)} />
            </tr>
          </TableHead>
          <tbody className="divide-y divide-surface-divider">
            {filtered.length === 0 ? (
              <TableEmpty colSpan={4} message="No members match your filters." />
            ) : (
              filtered.map(m => (
                <TableRow key={m.id}>
                  <TableCell>
                    <span className="text-sm font-medium text-ink">{m.name}</span>
                  </TableCell>
                  <TableCell truncate className="text-muted">{m.groupName || '—'}</TableCell>
                  <TableCell>
                    {m.roleName ? (
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        m.roleName === 'Leader' ? 'bg-growth-5 text-growth-5-text' : 'bg-accent-light text-accent-text'
                      }`}>
                        {m.roleName}
                      </span>
                    ) : <span className="text-sm text-muted">—</span>}
                  </TableCell>
                  <TableCell>
                    {m.categories.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {m.categories.map(cat => (
                          <span key={cat} className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${TRACK_COLORS[cat] ?? 'bg-surface-hover text-muted'}`}>
                            {cat}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-muted italic">Not admitted</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </tbody>
        </Table>
      )}

      {!loading && (
        <div className="flex items-center justify-between rounded-lg bg-surface px-4 py-2.5 text-sm text-muted">
          <span>{filtered.length} member{filtered.length !== 1 ? 's' : ''}</span>
          <span className="text-xs">{rows.filter(r => r.categories.length > 0).length} admitted total</span>
        </div>
      )}
    </div>
  )
}

export function DataMonitoringPage() {
  useAccent()
  const { members } = useOutletContext<OutletContext>()
  const { tab = 'prayer-3' } = useParams<{ tab: string }>()
  const navigate = useNavigate()

  const tabGroups: DeptTabGroup[] = [
    {
      items: [
        { key: 'prayer-3', label: 'Prayer for 3 List', icon: Heart },
        { key: 'follow-up', label: 'Follow-up Board', icon: CheckSquare },
        { key: 'three-f', label: 'Three F Categorization', icon: BarChart3 },
        { key: 'kenosis-admission', label: 'Kenosis Admission Status', icon: Award },
      ],
    },
  ]

  return (
    <DepartmentPage
      title="General Data Monitoring"
      subtitle="G12 Consolidation — Prayer for 3 · Follow-up · Three F · Kenosis Admission"
      icon={BarChart3}
      tabGroups={tabGroups}
      activeTab={tab}
      onTabChange={(key) => navigate(`/admin/monitoring/${key}`)}
    >
      <div className="space-y-6">
        {tab === 'prayer-3' && <PrayerThreeList members={members} />}
        {tab === 'follow-up' && <FollowUpManager members={members} />}
        {tab === 'three-f' && <ThreeFCategorizer members={members} />}
        {tab === 'kenosis-admission' && <KenossisAdmissionStatus />}
      </div>
    </DepartmentPage>
  )
}
