import { useState, useEffect, useCallback } from 'react'
import { useOutletContext, useParams, useNavigate } from 'react-router-dom'
import { DepartmentPage, type DeptTabGroup } from '../lib/DepartmentPage'
import {
  BarChart3, Heart, CheckSquare, Plus, PlusCircle,
  Calendar, UserCheck, ArrowRight, Search, Award,
  ChevronRight, Flame, Target, Users, TrendingUp,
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



function FunnelStep({ label, count, total, color, bg }: { label: string; count: number; total: number; color: string; bg: string }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0
  return (
    <div className="flex-1 min-w-0">
      <div className={`rounded-xl p-3 ${bg} mb-2`}>
        <div className="text-[10px] font-bold uppercase tracking-widest text-muted mb-1 truncate">{label}</div>
        <div className="flex items-end gap-1.5">
          <span className={`text-2xl font-black leading-none ${color}`}>{count}</span>
          <span className="text-[10px] text-muted pb-0.5 font-semibold">{pct}%</span>
        </div>
      </div>
      <div className="h-1.5 w-full rounded-full bg-surface-hover overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${color.replace('text-', 'bg-')}`} style={{ width: `${pct}%` }} />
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
    save(list.map(item => item.id === id ? { ...item, [field]: !item[field] } : item))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !rel.trim() || !leader.trim()) return
    save([...list, {
      id: Date.now().toString(),
      name: name.trim(), relationship: rel.trim(), leader,
      praying: true, invited: false, attended: false, converted: false
    }])
    setName(''); setRel(''); setLeader(''); setShowForm(false)
  }

  const praying  = list.filter(t => t.praying).length
  const invited  = list.filter(t => t.invited).length
  const attended = list.filter(t => t.attended).length
  const decided  = list.filter(t => t.converted).length

  return (
    <div className="space-y-6">
      {/* ── Hero Banner ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary via-primary-hover to-accent p-6 text-bg shadow-lg">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 80% 20%, white 0%, transparent 50%)' }} />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Flame size={18} className="text-bg/80" />
              <span className="text-xs font-bold uppercase tracking-widest text-bg/70">Evangelism Tracker</span>
            </div>
            <h2 className="text-xl font-black text-bg">Prayer for 3 — BHS Pipeline</h2>
            <p className="text-sm text-bg/70 mt-0.5">Bless · Help · Share — daily intercession targets</p>
          </div>
          <div className="flex gap-3">
            <div className="text-center">
              <p className="text-3xl font-black text-bg">{list.length}</p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-bg/60">Targets</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-black text-bg">{decided}</p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-bg/60">Decided</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Funnel KPI row ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <FunnelStep label="Praying" count={praying}  total={list.length} color="text-primary" bg="bg-primary-light/30" />
        <FunnelStep label="Invited" count={invited}  total={list.length} color="text-accent"  bg="bg-accent-light/30" />
        <FunnelStep label="Attended" count={attended} total={list.length} color="text-warning" bg="bg-warning-light/30" />
        <FunnelStep label="Decided"  count={decided}  total={list.length} color="text-success" bg="bg-success-light/30" />
      </div>

      {/* ── Targets header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-ink">Prayer Targets</h3>
          <p className="text-xs text-muted">Each core member intercedes for 3 people daily</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-bg hover:bg-primary-hover transition shadow-sm"
        >
          <PlusCircle size={15} />
          Add Target
        </button>
      </div>

      {/* ── Target cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map(target => {
          const progress = [target.praying, target.invited, target.attended, target.converted].filter(Boolean).length
          const pct = Math.round((progress / 4) * 100)
          return (
            <div key={target.id} className="rounded-2xl border border-surface-border bg-surface p-4 shadow-sm hover:shadow-md transition-shadow flex flex-col gap-3">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="text-sm font-bold text-ink">{target.name}</h4>
                  <p className="text-[11px] text-muted mt-0.5">Leader: <span className="font-semibold text-ink/80">{target.leader}</span></p>
                </div>
                <span className="text-[10px] font-bold bg-surface-hover text-muted px-2.5 py-1 rounded-full">{target.relationship}</span>
              </div>

              {/* progress bar */}
              <div>
                <div className="flex justify-between text-[10px] text-muted mb-1">
                  <span>{progress}/4 milestones</span>
                  <span className="font-semibold">{pct}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-surface-hover overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-primary to-success transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { field: 'praying'   as const, label: 'Praying',  Icon: Heart,     on: 'bg-primary-light text-primary-text',  off: 'bg-surface-hover text-muted' },
                  { field: 'invited'   as const, label: 'Invited',  Icon: Plus,      on: 'bg-accent-light text-accent-text',    off: 'bg-surface-hover text-muted' },
                  { field: 'attended'  as const, label: 'Attended', Icon: Calendar,  on: 'bg-warning-light text-warning-text',  off: 'bg-surface-hover text-muted' },
                  { field: 'converted' as const, label: 'Decided',  Icon: UserCheck, on: 'bg-success-light text-success-text',  off: 'bg-surface-hover text-muted' },
                ].map(({ field, label, Icon, on, off }) => (
                  <button
                    key={field}
                    onClick={() => handleToggleCheck(target.id, field)}
                    className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all text-center ${target[field] ? on : off} hover:scale-105`}
                  >
                    <Icon size={13} fill={target[field] ? 'currentColor' : 'none'} />
                    <span className="text-[9px] font-semibold leading-tight">{label}</span>
                  </button>
                ))}
              </div>
            </div>
          )
        })}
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
        { id: '1', name: 'Robert Reyes',   phone: '0917-888-1234', consolidator: 'Leader A', visitDate: '2026-06-25', stage: 'New Visitor' },
        { id: '2', name: 'Cecilia Cruz',   phone: '0918-999-5678', consolidator: 'Leader B', visitDate: '2026-06-20', stage: 'First Call' },
        { id: '3', name: 'Grace Santos',   phone: '0922-333-4444', consolidator: 'Leader C', visitDate: '2026-06-18', stage: 'Home Visit' },
        { id: '4', name: 'Eduardo Gomez',  phone: '0905-111-2222', consolidator: 'Leader A', visitDate: '2026-06-10', stage: 'In Life Group' },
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
    save(cards.map(c => {
      if (c.id !== id) return c
      const idx = stages.indexOf(c.stage)
      const next = direction === 'forward' ? stages[idx + 1] : stages[idx - 1]
      return next ? { ...c, stage: next } : c
    }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !phone.trim() || !consolidator.trim()) return
    save([...cards, {
      id: Date.now().toString(),
      name: name.trim(), phone: phone.trim(), consolidator,
      visitDate: new Date().toISOString().split('T')[0],
      stage: 'New Visitor',
    }])
    setName(''); setPhone(''); setConsolidator(''); setShowForm(false)
  }

  const COLUMNS: { title: FollowUpCard['stage']; accent: string; bar: string; badge: string; cardBg: string; kpiBg: string }[] = [
    {
      title: 'New Visitor',
      accent: 'text-primary',
      bar: 'bg-primary',
      badge: 'bg-primary-light text-primary-text',
      cardBg: 'border-l-4 border-l-primary bg-primary-light/10 hover:bg-primary-light/20',
      kpiBg: 'bg-gradient-to-br from-primary-light/40 to-surface border-primary/20',
    },
    {
      title: 'First Call',
      accent: 'text-warning',
      bar: 'bg-warning',
      badge: 'bg-warning-light text-warning-text',
      cardBg: 'border-l-4 border-l-warning bg-warning-light/10 hover:bg-warning-light/20',
      kpiBg: 'bg-gradient-to-br from-warning-light/40 to-surface border-warning/20',
    },
    {
      title: 'Home Visit',
      accent: 'text-accent',
      bar: 'bg-accent',
      badge: 'bg-accent-light text-accent-text',
      cardBg: 'border-l-4 border-l-accent bg-accent-light/10 hover:bg-accent-light/20',
      kpiBg: 'bg-gradient-to-br from-accent-light/40 to-surface border-accent/20',
    },
    {
      title: 'In Life Group',
      accent: 'text-success',
      bar: 'bg-success',
      badge: 'bg-success-light text-success-text',
      cardBg: 'border-l-4 border-l-success bg-success-light/10 hover:bg-success-light/20',
      kpiBg: 'bg-gradient-to-br from-success-light/40 to-surface border-success/20',
    },
  ]

  return (
    <div className="space-y-6">
      {/* ── Hero Banner ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-accent via-primary to-primary-hover p-6 text-bg shadow-lg">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 20% 80%, white 0%, transparent 50%)' }} />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Target size={18} className="text-bg/80" />
              <span className="text-xs font-bold uppercase tracking-widest text-bg/70">Consolidation Pipeline</span>
            </div>
            <h2 className="text-xl font-black text-bg">Follow-up Board</h2>
            <p className="text-sm text-bg/70 mt-0.5">Visitor → Life Group discipleship journey</p>
          </div>
          <div className="flex gap-3">
            <div className="text-center">
              <p className="text-3xl font-black text-bg">{cards.length}</p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-bg/60">Total</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-black text-bg">{cards.filter(c => c.stage === 'In Life Group').length}</p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-bg/60">Planted</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── KPI row ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {COLUMNS.map(col => {
          const count = cards.filter(c => c.stage === col.title).length
          return (
            <div key={col.title} className={`rounded-2xl border p-4 ${col.kpiBg}`}>
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted">{col.title}</p>
              <p className={`text-3xl font-black mt-1 mb-1 ${col.accent}`}>{count}</p>
              <div className="h-1.5 rounded-full bg-surface-hover overflow-hidden">
                <div className={`h-full rounded-full ${col.bar}`} style={{ width: cards.length > 0 ? `${(count / cards.length) * 100}%` : '0%' }} />
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Board header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-ink">Consolidation Kanban</h3>
          <p className="text-xs text-muted">Move visitors through the discipleship pipeline</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-bg hover:bg-primary-hover transition shadow-sm"
        >
          <PlusCircle size={15} />
          Register Visitor
        </button>
      </div>

      {/* ── Kanban board ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
        {COLUMNS.map(col => {
          const colCards = cards.filter(c => c.stage === col.title)
          return (
            <div key={col.title} className="rounded-2xl border border-surface-border bg-surface/60 p-3 min-h-[280px]">
              <div className="flex justify-between items-center pb-2 mb-3 border-b border-surface-divider">
                <div>
                  <span className={`text-[10px] font-black uppercase tracking-widest ${col.accent}`}>{col.title}</span>
                </div>
                <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold ${col.badge}`}>{colCards.length}</span>
              </div>
              <div className="space-y-2.5">
                {colCards.length === 0 ? (
                  <p className="text-center text-[10px] text-muted py-10 italic">No visitors here</p>
                ) : colCards.map(card => (
                  <div key={card.id} className={`rounded-xl border border-surface-border p-3 shadow-sm hover:shadow-md transition-all space-y-2 ${col.cardBg}`}>
                    <div>
                      <h5 className="text-xs font-bold text-ink">{card.name}</h5>
                      <p className="text-[10px] text-muted font-mono">{card.phone}</p>
                    </div>
                    <div className="text-[10px] text-muted">
                      <p>Consolidator: <span className="font-semibold text-ink/80">{card.consolidator}</span></p>
                      <p className="mt-0.5">Visit: {card.visitDate}</p>
                    </div>
                    <div className="flex justify-end gap-1 border-t border-surface-divider/40 pt-2">
                      {col.title !== 'New Visitor' && (
                        <button
                          onClick={() => handleMoveCard(card.id, 'backward')}
                          className="p-1.5 rounded-lg hover:bg-surface-divider text-muted hover:text-ink transition text-[10px] font-bold"
                          title="Move back"
                        >
                          ←
                        </button>
                      )}
                      {col.title !== 'In Life Group' && (
                        <button
                          onClick={() => handleMoveCard(card.id, 'forward')}
                          className={`flex items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-bold transition ${col.badge} hover:opacity-80`}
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
// --- THREE F CATEGORIZATION ---------------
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

  const KEYS: ('' | 'Foundational' | 'Feasible' | 'Functional')[] = ['', 'Foundational', 'Feasible', 'Functional']

  const COLUMNS = [
    {
      key: '' as const,
      label: 'Unclassified',
      subtitle: 'Awaiting categorization',
      gradient: 'from-surface-hover to-surface',
      accent: 'text-muted',
      border: 'border-t-4 border-t-muted/40',
      badge: 'bg-surface-hover text-muted',
      bar: 'bg-muted',
      cardAccent: 'border-l-4 border-l-muted/50 bg-surface hover:bg-surface-hover',
      members: unclassified,
    },
    {
      key: 'Foundational' as const,
      label: 'Foundational',
      subtitle: 'Under Follow-Up care',
      gradient: 'from-primary-light/30 to-surface',
      accent: 'text-primary',
      border: 'border-t-4 border-t-primary',
      badge: 'bg-primary-light text-primary-text',
      bar: 'bg-primary',
      cardAccent: 'border-l-4 border-l-primary bg-primary-light/15 hover:bg-primary-light/25',
      members: foundational,
    },
    {
      key: 'Feasible' as const,
      label: 'Feasible',
      subtitle: 'Doing 1 Basic Lifestyle',
      gradient: 'from-accent-light/30 to-surface',
      accent: 'text-accent',
      border: 'border-t-4 border-t-accent',
      badge: 'bg-accent-light text-accent-text',
      bar: 'bg-accent',
      cardAccent: 'border-l-4 border-l-accent bg-accent-light/15 hover:bg-accent-light/25',
      members: feasible,
    },
    {
      key: 'Functional' as const,
      label: 'Functional',
      subtitle: 'Doing 2–4 Basic Lifestyles',
      gradient: 'from-success-light/30 to-surface',
      accent: 'text-success',
      border: 'border-t-4 border-t-success',
      badge: 'bg-success-light text-success-text',
      bar: 'bg-success',
      cardAccent: 'border-l-4 border-l-success bg-success-light/15 hover:bg-success-light/25',
      members: functional,
    },
  ]

  return (
    <div className="space-y-6">
      {/* ── Hero Banner ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-success via-accent to-primary p-6 text-bg shadow-lg">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 50% 0%, white 0%, transparent 60%)' }} />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp size={18} className="text-bg/80" />
              <span className="text-xs font-bold uppercase tracking-widest text-bg/70">Discipleship Health</span>
            </div>
            <h2 className="text-xl font-black text-bg">Three F Categorization</h2>
            <p className="text-sm text-bg/70 mt-0.5">Foundational · Feasible · Functional lifestyles</p>
          </div>
          <div className="flex gap-4">
            {COLUMNS.slice(1).map(col => (
              <div key={col.key} className="text-center">
                <p className="text-3xl font-black text-bg">{col.members.length}</p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-bg/60">{col.label.slice(0, 5)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Distribution bar ── */}
      <div className="rounded-2xl border border-surface-border bg-surface p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-ink">Distribution Overview</h3>
            <p className="text-xs text-muted">Member spread across 3F categories</p>
          </div>
          <span className="rounded-full bg-surface-hover px-3 py-1 text-xs font-bold text-muted">
            {totalCategorized} / {members.length} categorized
          </span>
        </div>
        <div className="flex gap-0 overflow-hidden rounded-full h-3 bg-surface-hover mb-3">
          {COLUMNS.slice(1).map(col => {
            const pct = totalCategorized > 0 ? (col.members.length / totalCategorized) * 100 : 0
            return (
              <div key={col.key} title={`${col.label}: ${col.members.length}`}
                className={`h-full transition-all duration-700 ${col.bar}`} style={{ width: `${pct}%` }}
              />
            )
          })}
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1.5">
          {COLUMNS.slice(1).map(col => (
            <span key={col.key} className="text-[11px] text-muted flex items-center gap-1.5">
              <span className={`inline-block h-2 w-2 rounded-full ${col.bar}`} />
              <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${col.badge}`}>{col.label}</span>
              {col.members.length} members
              {totalCategorized > 0 && <span className="text-muted">({Math.round((col.members.length / totalCategorized) * 100)}%)</span>}
            </span>
          ))}
        </div>
      </div>

      {/* ── Search & header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-ink">Life Group Member Kanban</h3>
          <p className="text-xs text-muted">Classify members by current discipleship lifestyle</p>
        </div>
        <div className="relative w-full sm:w-52 shrink-0">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search member..."
            className="w-full rounded-xl border border-input-border bg-bg pl-8 pr-3 py-2 text-xs text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
          />
        </div>
      </div>

      {/* ── Kanban board ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
        {COLUMNS.map(col => (
          <div key={col.key} className={`rounded-2xl border border-surface-border bg-gradient-to-b ${col.gradient} p-3 min-h-[300px] ${col.border}`}>
            <div className="flex justify-between items-center pb-2 mb-3 border-b border-surface-divider">
              <div>
                <h4 className={`text-xs font-black uppercase tracking-widest ${col.accent}`}>{col.label}</h4>
                <p className="text-[9px] text-muted mt-0.5">{col.subtitle}</p>
              </div>
              <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold ${col.badge}`}>{col.members.length}</span>
            </div>
            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-0.5">
              {col.members.length === 0 ? (
                <p className="text-center text-[10px] text-muted py-10 italic">No members</p>
              ) : col.members.map(member => {
                const currentIdx = KEYS.indexOf(col.key)
                return (
                  <div key={member.id} className={`rounded-xl border border-surface-border/60 p-3 shadow-sm hover:shadow-md transition-all ${col.cardAccent}`}>
                    <h5 className="text-xs font-bold text-ink">{member.name}</h5>
                    <p className="text-[10px] text-muted">{member.group?.name || 'No Life Group'}</p>
                    <p className="text-[10px] text-muted mt-1 capitalize">{member.growth_stage.replace('_', ' ')}</p>
                    <div className="flex justify-end gap-1 border-t border-surface-divider/30 pt-2 mt-2">
                      {currentIdx > 0 && (
                        <button
                          onClick={() => handleSetCategory(member.id, KEYS[currentIdx - 1])}
                          className="p-1.5 rounded-lg hover:bg-surface-divider text-muted hover:text-ink transition text-[10px] font-bold"
                          title="Move back"
                        >
                          ←
                        </button>
                      )}
                      {currentIdx < KEYS.length - 1 && (
                        <button
                          onClick={() => handleSetCategory(member.id, KEYS[currentIdx + 1])}
                          className={`flex items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-bold transition ${col.badge} hover:opacity-80`}
                          title="Move forward"
                        >
                          Next <ChevronRight size={10} />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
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
  const trackSummary = (data?.tracks ?? []).map(t => ({
    label: t.label,
    name: t.name,
    count: rows.filter(r => r.categories.includes(t.label)).length,
  }))

  return (
    <div className="space-y-6">
      {/* ── Hero Banner ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-growth-5 via-accent to-primary p-6 text-bg shadow-lg">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 70% 30%, white 0%, transparent 50%)' }} />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Award size={18} className="text-bg/80" />
              <span className="text-xs font-bold uppercase tracking-widest text-bg/70">Leadership Training</span>
            </div>
            <h2 className="text-xl font-black text-bg">Kenosis Admission Status</h2>
            <p className="text-sm text-bg/70 mt-0.5">Track-by-track enrollment view</p>
          </div>
          {!loading && data && (
            <div className="flex gap-3">
              <div className="text-center">
                <p className="text-3xl font-black text-bg">{rows.filter(r => r.categories.length > 0).length}</p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-bg/60">Admitted</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-black text-bg">{(data?.tracks ?? []).length}</p>
                <p className="text-[10px] font-bold uppercase tracking-widest text-bg/60">Tracks</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Dashboard KPI: Track cards ── */}
      {!loading && data && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {trackSummary.map(t => (
            <button
              key={t.label}
              onClick={() => setFilterTrack(prev => prev === t.label ? '' : t.label)}
              className={`group rounded-2xl border p-4 text-left transition hover:shadow-card ${
                filterTrack === t.label
                  ? 'border-primary bg-primary-light/20 ring-2 ring-primary'
                  : 'border-surface-border bg-surface hover:border-primary/40'
              }`}
            >
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${TRACK_COLORS[t.label] ?? 'bg-surface-hover text-muted'}`}>
                {t.label}
              </span>
              <p className="mt-3 text-3xl font-black text-ink">{t.count}</p>
              <p className="text-[10px] text-muted mt-0.5 truncate leading-tight">{t.name}</p>
            </button>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[160px]">
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search members…"
            className="w-full rounded-xl border border-input-border bg-bg pl-9 pr-3 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
          />
        </div>
        <select
          value={filterTrack}
          onChange={e => setFilterTrack(e.target.value)}
          className={`rounded-xl border bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${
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

      {error && <div className="rounded-xl bg-error-light px-3 py-2 text-sm text-error-text">{error}</div>}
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
            ) : filtered.map(m => (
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
            ))}
          </tbody>
        </Table>
      )}
      {!loading && (
        <div className="flex items-center justify-between rounded-xl bg-surface px-4 py-2.5 text-sm text-muted">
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
        { key: 'prayer-3',          label: 'Prayer for 3 List',        icon: Heart },
        { key: 'follow-up',         label: 'Follow-up Board',           icon: CheckSquare },
        { key: 'three-f',           label: 'Three F Categorization',    icon: Users },
        { key: 'kenosis-admission', label: 'Kenosis Admission Status',  icon: Award },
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
        {tab === 'prayer-3'          && <PrayerThreeList members={members} />}
        {tab === 'follow-up'         && <FollowUpManager members={members} />}
        {tab === 'three-f'           && <ThreeFCategorizer members={members} />}
        {tab === 'kenosis-admission' && <KenossisAdmissionStatus />}
      </div>
    </DepartmentPage>
  )
}
