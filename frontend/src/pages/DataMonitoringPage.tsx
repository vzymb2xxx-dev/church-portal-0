import { useState, useEffect, useCallback } from 'react'
import { useOutletContext, useParams, useNavigate } from 'react-router-dom'
import { DepartmentPage, type DeptTabGroup } from '../lib/DepartmentPage'
import {
  BarChart3, Heart, CheckSquare, Plus, PlusCircle,
  Calendar, UserCheck, ArrowRight, Search, Award,
  ChevronRight, Flame, Target, Users, TrendingUp,
} from 'lucide-react'
import { FormModal, TableEmpty, Skeleton, Table, TableHead, TableRow, TableCell, SortHeader, useAccent, useUndoToast } from '../lib/ui'
import { fetchKenosisEnrollment, type Member, type KenosisEnrollment, type KenosisMember } from '../lib/api'

type OutletContext = {
  token: string
  user: { role: string }
  members: Member[]
  refreshMembers: () => void
}

// ==========================================
// --- SHARED PRIMITIVES --------------------
// ==========================================

function useLocalStorage<T>(key: string, initial: T): [T, (val: T) => void] {
  const [state, setState] = useState<T>(() => {
    const raw = localStorage.getItem(key)
    if (!raw) return initial
    try {
      return JSON.parse(raw) as T
    } catch {
      return initial
    }
  })
  const set = (val: T) => { localStorage.setItem(key, JSON.stringify(val)); setState(val) }
  return [state, set]
}

// FunnelStep: explicit bar color avoids the fragile string-replace hack
function FunnelStep({ label, count, total, textColor, bgTint, barColor }: {
  label: string; count: number; total: number
  textColor: string; bgTint: string; barColor: string
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0
  return (
    <div className="flex-1 min-w-0">
      <div className={`rounded-xl p-3 mb-2 ${bgTint}`}>
        <div className="text-[10px] font-bold uppercase tracking-widest text-muted mb-1 truncate">{label}</div>
        <div className="flex items-end gap-1.5">
          <span className={`text-xl font-semibold leading-none ${textColor}`}>{count}</span>
          <span className="text-[10px] text-muted pb-0.5 font-semibold">{pct}%</span>
        </div>
      </div>
      <div className="h-1.5 w-full rounded-full bg-surface-hover overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function MonitoringHeader({ icon: Icon, accentClass, eyebrow, title, subtitle, stats }: {
  icon: React.ElementType
  accentClass: string
  eyebrow: string
  title: string
  subtitle: string
  stats: { label: string; value: number | string }[]
}) {
  return (
    <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${accentClass}`}>
            <Icon size={18} strokeWidth={1.5} />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted">{eyebrow}</p>
            <h2 className="mt-0.5 text-base font-semibold text-ink">{title}</h2>
            <p className="mt-0.5 text-sm text-muted">{subtitle}</p>
          </div>
        </div>
        {stats.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {stats.map(s => (
              <div key={s.label} className="rounded-lg border border-surface-border bg-bg px-3 py-2 text-right">
                <p className="text-lg font-semibold leading-none text-ink">{s.value}</p>
                <p className="mt-1 text-xs font-medium text-muted">{s.label}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

interface PrayerTarget {
  id: string; name: string; relationship: string; leader: string
  praying: boolean; invited: boolean; attended: boolean; converted: boolean
}

interface FollowUpCard {
  id: string; name: string; phone: string; consolidator: string
  visitDate: string; stage: 'New Visitor' | 'First Call' | 'Home Visit' | 'In Life Group'
}

// ==========================================
// --- PRAYER FOR 3 LISTS -------------------
// ==========================================

const PRAYER_DEFAULTS: PrayerTarget[] = [
  { id: '1', name: 'John Doe',      relationship: 'Friend',    leader: 'Leader A', praying: true, invited: true,  attended: false, converted: false },
  { id: '2', name: 'Maria Santos',  relationship: 'Family',    leader: 'Leader B', praying: true, invited: true,  attended: true,  converted: false },
  { id: '3', name: 'Pedro Penduko', relationship: 'Co-worker', leader: 'Leader C', praying: true, invited: false, attended: false, converted: false },
]

function PrayerThreeList({ members }: { members: Member[] }) {
  const [list, setList] = useLocalStorage<PrayerTarget[]>('cc_prayer_three_lists', PRAYER_DEFAULTS)
  const { showUndo, undoToastElement } = useUndoToast()
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [rel, setRel] = useState('')
  const [leader, setLeader] = useState('')

  const toggle = (id: string, field: keyof Pick<PrayerTarget, 'praying' | 'invited' | 'attended' | 'converted'>) => {
    const previous = list
    const target = list.find(item => item.id === id)
    const next = list.map(item => item.id === id ? { ...item, [field]: !item[field] } : item)
    setList(next)
    showUndo(`${target?.name ?? 'Target'} updated`, () => setList(previous), () => {})
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !rel.trim() || !leader.trim()) return
    setList([...list, { id: Date.now().toString(), name: name.trim(), relationship: rel.trim(), leader, praying: true, invited: false, attended: false, converted: false }])
    setName(''); setRel(''); setLeader(''); setShowForm(false)
  }

  const praying  = list.filter(t => t.praying).length
  const invited  = list.filter(t => t.invited).length
  const attended = list.filter(t => t.attended).length
  const decided  = list.filter(t => t.converted).length

  return (
    <div className="space-y-6">
      <MonitoringHeader
        accentClass="bg-data-1-light text-data-1-text"
        icon={Flame} eyebrow="Evangelism tracker"
        title="Prayer for 3 — BHS Pipeline"
        subtitle="Bless · Help · Share — daily intercession targets"
        stats={[{ label: 'Targets', value: list.length }, { label: 'Decided', value: decided }]}
      />

      {/* Funnel KPI — fixed data hues avoid collisions with user-selected brand accents. */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <FunnelStep label="Praying"  count={praying}  total={list.length} textColor="text-data-1-text" bgTint="bg-data-1-light/70" barColor="bg-data-1" />
        <FunnelStep label="Invited"  count={invited}  total={list.length} textColor="text-data-2-text" bgTint="bg-data-2-light/70" barColor="bg-data-2" />
        <FunnelStep label="Attended" count={attended} total={list.length} textColor="text-data-3-text" bgTint="bg-data-3-light/70" barColor="bg-data-3" />
        <FunnelStep label="Decided"  count={decided}  total={list.length} textColor="text-data-4-text" bgTint="bg-data-4-light/70" barColor="bg-data-4" />
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-ink">Prayer Targets</h3>
          <p className="text-xs text-muted">Each core member intercedes for 3 people daily</p>
        </div>
        <button onClick={() => setShowForm(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-bg hover:bg-primary-hover transition">
          <PlusCircle size={15} /> Add Target
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map(target => {
          const progress = [target.praying, target.invited, target.attended, target.converted].filter(Boolean).length
          return (
            <div key={target.id} className="rounded-xl border border-surface-border bg-surface p-4 shadow-sm hover:shadow-md transition-shadow flex flex-col gap-3">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="text-sm font-bold text-ink">{target.name}</h4>
                  <p className="text-[11px] text-muted mt-0.5">Leader: <span className="font-semibold text-ink/80">{target.leader}</span></p>
                </div>
                <span className="text-[10px] font-semibold bg-surface-hover text-muted px-2.5 py-1 rounded-full">{target.relationship}</span>
              </div>
              <div>
                <div className="flex justify-between text-[10px] text-muted mb-1">
                  <span>{progress}/4 milestones</span>
                  <span className="font-semibold">{Math.round((progress / 4) * 100)}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-surface-hover overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-data-1 via-data-3 to-data-4 transition-all duration-500" style={{ width: `${Math.round((progress / 4) * 100)}%` }} />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { field: 'praying'   as const, label: 'Praying',  Icon: Heart,     on: 'bg-data-1-light text-data-1-text' },
                  { field: 'invited'   as const, label: 'Invited',  Icon: Plus,      on: 'bg-data-2-light text-data-2-text' },
                  { field: 'attended'  as const, label: 'Attended', Icon: Calendar,  on: 'bg-data-3-light text-data-3-text' },
                  { field: 'converted' as const, label: 'Decided',  Icon: UserCheck, on: 'bg-data-4-light text-data-4-text' },
                ].map(({ field, label, Icon, on }) => (
                  <button key={field} onClick={() => toggle(target.id, field)}
                    className={`flex flex-col items-center gap-1 rounded-lg p-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${target[field] ? on : 'bg-surface-hover text-muted'}`}
                  >
                    <Icon size={13} fill={target[field] ? 'currentColor' : 'none'} />
                    <span className="text-[11px] font-semibold leading-tight">{label}</span>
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
      {undoToastElement}
    </div>
  )
}

// ==========================================
// --- FOLLOW UP MONITORING BOARD -----------
// ==========================================

const FOLLOW_UP_DEFAULTS: FollowUpCard[] = [
  { id: '1', name: 'Robert Reyes',  phone: '0917-888-1234', consolidator: 'Leader A', visitDate: '2026-06-25', stage: 'New Visitor'  },
  { id: '2', name: 'Cecilia Cruz',  phone: '0918-999-5678', consolidator: 'Leader B', visitDate: '2026-06-20', stage: 'First Call'   },
  { id: '3', name: 'Grace Santos',  phone: '0922-333-4444', consolidator: 'Leader C', visitDate: '2026-06-18', stage: 'Home Visit'   },
  { id: '4', name: 'Eduardo Gomez', phone: '0905-111-2222', consolidator: 'Leader A', visitDate: '2026-06-10', stage: 'In Life Group' },
]

// 4 fixed data hues, deliberately distinct: coral · amber · violet · blue
const FOLLOW_UP_COLUMNS: {
  title: FollowUpCard['stage']
  textColor: string; barColor: string; badge: string; bgTint: string
  colBg: string; colBorder: string; cardBg: string
}[] = [
  {
    title: 'New Visitor',
    textColor: 'text-data-1-text', barColor: 'bg-data-1',
    badge: 'bg-data-1-light text-data-1-text',
    bgTint: 'bg-data-1-light/70',
    colBg: 'bg-data-1-light/20',
    colBorder: 'border-t-2 border-t-data-1',
    cardBg: 'bg-data-1-light/35 hover:bg-data-1-light/55',
  },
  {
    title: 'First Call',
    textColor: 'text-data-2-text', barColor: 'bg-data-2',
    badge: 'bg-data-2-light text-data-2-text',
    bgTint: 'bg-data-2-light/70',
    colBg: 'bg-data-2-light/20',
    colBorder: 'border-t-2 border-t-data-2',
    cardBg: 'bg-data-2-light/35 hover:bg-data-2-light/55',
  },
  {
    title: 'Home Visit',
    textColor: 'text-data-3-text', barColor: 'bg-data-3',
    badge: 'bg-data-3-light text-data-3-text',
    bgTint: 'bg-data-3-light/70',
    colBg: 'bg-data-3-light/20',
    colBorder: 'border-t-2 border-t-data-3',
    cardBg: 'bg-data-3-light/35 hover:bg-data-3-light/55',
  },
  {
    title: 'In Life Group',
    textColor: 'text-data-4-text', barColor: 'bg-data-4',
    badge: 'bg-data-4-light text-data-4-text',
    bgTint: 'bg-data-4-light/70',
    colBg: 'bg-data-4-light/20',
    colBorder: 'border-t-2 border-t-data-4',
    cardBg: 'bg-data-4-light/35 hover:bg-data-4-light/55',
  },
]

const FOLLOW_UP_STAGES = FOLLOW_UP_COLUMNS.map(c => c.title)

function FollowUpManager({ members }: { members: Member[] }) {
  const [cards, setCards] = useLocalStorage<FollowUpCard[]>('cc_follow_up_cards', FOLLOW_UP_DEFAULTS)
  const { showUndo, undoToastElement } = useUndoToast()
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [consolidator, setConsolidator] = useState('')

  const move = (id: string, dir: 'forward' | 'backward') => {
    const previous = cards
    const card = cards.find(c => c.id === id)
    const nextCards = cards.map(c => {
      if (c.id !== id) return c
      const idx = FOLLOW_UP_STAGES.indexOf(c.stage)
      const next = dir === 'forward' ? FOLLOW_UP_STAGES[idx + 1] : FOLLOW_UP_STAGES[idx - 1]
      return next ? { ...c, stage: next } : c
    })
    setCards(nextCards)
    showUndo(`${card?.name ?? 'Visitor'} moved`, () => setCards(previous), () => {})
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !phone.trim() || !consolidator.trim()) return
    setCards([...cards, { id: Date.now().toString(), name: name.trim(), phone: phone.trim(), consolidator, visitDate: new Date().toISOString().split('T')[0], stage: 'New Visitor' }])
    setName(''); setPhone(''); setConsolidator(''); setShowForm(false)
  }

  return (
    <div className="space-y-6">
      <MonitoringHeader
        accentClass="bg-data-4-light text-data-4-text"
        icon={Target} eyebrow="Consolidation pipeline"
        title="Follow-up Board"
        subtitle="Visitor → Life Group discipleship journey"
        stats={[{ label: 'Total', value: cards.length }, { label: 'Planted', value: cards.filter(c => c.stage === 'In Life Group').length }]}
      />

      {/* KPI row — same fixed data hues */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {FOLLOW_UP_COLUMNS.map(col => (
          <FunnelStep
            key={col.title}
            label={col.title}
            count={cards.filter(c => c.stage === col.title).length}
            total={cards.length}
            textColor={col.textColor}
            bgTint={col.bgTint}
            barColor={col.barColor}
          />
        ))}
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-ink">Consolidation Kanban</h3>
          <p className="text-xs text-muted">Move visitors through the discipleship pipeline</p>
        </div>
        <button onClick={() => setShowForm(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-bg hover:bg-primary-hover transition">
          <PlusCircle size={15} /> Register Visitor
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
        {FOLLOW_UP_COLUMNS.map(col => {
          const colCards = cards.filter(c => c.stage === col.title)
          return (
            <div key={col.title} className={`rounded-xl border border-surface-border p-3 min-h-[280px] ${col.colBg} ${col.colBorder}`}>
              <div className="flex justify-between items-center pb-2 mb-3 border-b border-surface-divider">
                <span className={`text-xs font-semibold ${col.textColor}`}>{col.title}</span>
                <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold ${col.badge}`}>{colCards.length}</span>
              </div>
              <div className="space-y-2.5">
                {colCards.length === 0 ? (
                  <p className="text-center text-[10px] text-muted py-10 italic">No visitors here</p>
                ) : colCards.map(card => (
                  <div key={card.id} className={`rounded-lg border border-surface-border p-3 shadow-sm hover:shadow-md transition-all space-y-2 ${col.cardBg}`}>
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
                        <button onClick={() => move(card.id, 'backward')} className="rounded px-2 py-1 text-xs font-semibold text-muted transition hover:bg-surface-border hover:text-ink focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary" title="Move back" aria-label={`Move ${card.name} back`}>Back</button>
                      )}
                      {col.title !== 'In Life Group' && (
                        <button onClick={() => move(card.id, 'forward')} className={`flex items-center gap-0.5 rounded px-2 py-1 text-xs font-semibold transition ${col.badge} hover:opacity-80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary`} title="Move forward" aria-label={`Move ${card.name} forward`}>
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
      {undoToastElement}
    </div>
  )
}

// ==========================================
// --- THREE F CATEGORIZATION ---------------
// ==========================================

type ThreeFCat = 'Functional' | 'Feasible' | 'Foundational' | ''
const THREE_F_KEYS: ThreeFCat[] = ['', 'Foundational', 'Feasible', 'Functional']

// 4 hues, deliberately distinct: gray · coral · amber · blue
const THREE_F_COLUMNS: {
  key: ThreeFCat; label: string; subtitle: string
  textColor: string; badge: string; barColor: string
  colBg: string; colBorder: string; cardBg: string
}[] = [
  {
    key: '', label: 'Unclassified', subtitle: 'Awaiting categorization',
    textColor: 'text-muted', badge: 'bg-surface-hover text-muted', barColor: 'bg-muted/40',
    colBg: 'bg-surface', colBorder: 'border-t-2 border-t-muted/30',
    cardBg: 'bg-bg hover:bg-surface-hover',
  },
  {
    key: 'Foundational', label: 'Foundational', subtitle: 'Under Follow-Up care',
    textColor: 'text-data-1-text', badge: 'bg-data-1-light text-data-1-text', barColor: 'bg-data-1',
    colBg: 'bg-data-1-light/20', colBorder: 'border-t-2 border-t-data-1',
    cardBg: 'bg-data-1-light/35 hover:bg-data-1-light/55',
  },
  {
    key: 'Feasible', label: 'Feasible', subtitle: 'Doing 1 Basic Lifestyle',
    textColor: 'text-data-2-text', badge: 'bg-data-2-light text-data-2-text', barColor: 'bg-data-2',
    colBg: 'bg-data-2-light/20', colBorder: 'border-t-2 border-t-data-2',
    cardBg: 'bg-data-2-light/35 hover:bg-data-2-light/55',
  },
  {
    key: 'Functional', label: 'Functional', subtitle: 'Doing 2–4 Basic Lifestyles',
    textColor: 'text-data-4-text', badge: 'bg-data-4-light text-data-4-text', barColor: 'bg-data-4',
    colBg: 'bg-data-4-light/20', colBorder: 'border-t-2 border-t-data-4',
    cardBg: 'bg-data-4-light/35 hover:bg-data-4-light/55',
  },
]

function ThreeFCategorizer({ members }: { members: Member[] }) {
  const [search, setSearch] = useState('')
  const [categoryMap, setCategoryMap] = useLocalStorage<Record<number, ThreeFCat>>('cc_three_f_life_group', {})
  const { showUndo, undoToastElement } = useUndoToast()

  useEffect(() => {
    if (Object.keys(categoryMap).length === 0 && members.length > 0) {
      const seed: Record<number, ThreeFCat> = {}
      members.slice(0, 12).forEach((m, idx) => { seed[m.id] = THREE_F_KEYS[1 + (idx % 3)] as ThreeFCat })
      setCategoryMap(seed)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [members])

  const filteredMembers = search
    ? members.filter(m => m.name.toLowerCase().includes(search.toLowerCase()))
    : members

  const grouped = filteredMembers.reduce<Record<ThreeFCat, Member[]>>(
    (acc, m) => { const k = categoryMap[m.id] ?? ''; acc[k].push(m); return acc },
    { '': [], Foundational: [], Feasible: [], Functional: [] }
  )

  const totalCategorized = grouped.Foundational.length + grouped.Feasible.length + grouped.Functional.length
  const moveMember = (member: Member, nextCategory: ThreeFCat) => {
    const previous = categoryMap
    setCategoryMap({ ...categoryMap, [member.id]: nextCategory })
    showUndo(`${member.name} moved to ${nextCategory || 'Unclassified'}`, () => setCategoryMap(previous), () => {})
  }

  return (
    <div className="space-y-6">
      <MonitoringHeader
        accentClass="bg-data-4-light text-data-4-text"
        icon={TrendingUp} eyebrow="Discipleship health"
        title="Three F Categorization"
        subtitle="Foundational · Feasible · Functional lifestyles"
        stats={THREE_F_COLUMNS.slice(1).map(col => ({ label: col.label.slice(0, 5), value: grouped[col.key].length }))}
      />

      {/* Distribution bar */}
      <div className="rounded-xl border border-surface-border bg-surface p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-bold text-ink">Distribution Overview</h3>
            <p className="text-xs text-muted">Member spread across 3F categories</p>
          </div>
          <span className="rounded-full bg-surface-hover px-3 py-1 text-xs font-semibold text-muted">{totalCategorized} / {members.length} categorized</span>
        </div>
        <div className="flex gap-0 overflow-hidden rounded-full h-2.5 bg-surface-hover mb-3">
          {THREE_F_COLUMNS.slice(1).map(col => {
            const pct = totalCategorized > 0 ? (grouped[col.key].length / totalCategorized) * 100 : 0
            return <div key={col.key} title={`${col.label}: ${grouped[col.key].length}`} className={`h-full transition-all duration-700 ${col.barColor}`} style={{ width: `${pct}%` }} />
          })}
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1.5">
          {THREE_F_COLUMNS.slice(1).map(col => (
            <span key={col.key} className="text-[11px] text-muted flex items-center gap-1.5">
              <span className={`inline-block h-2 w-2 rounded-full ${col.barColor}`} />
              <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${col.badge}`}>{col.label}</span>
              {grouped[col.key].length} members
              {totalCategorized > 0 && <span>({Math.round((grouped[col.key].length / totalCategorized) * 100)}%)</span>}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-ink">Life Group Member Kanban</h3>
          <p className="text-xs text-muted">Classify members by current discipleship lifestyle</p>
        </div>
        <div className="relative w-full sm:w-52 shrink-0">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search member..."
            className="w-full rounded-lg border border-input-border bg-bg pl-8 pr-3 py-2 text-xs text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
        {THREE_F_COLUMNS.map((col, colIdx) => (
          <div key={col.key} className={`rounded-xl border border-surface-border p-3 min-h-[300px] ${col.colBg} ${col.colBorder}`}>
            <div className="flex justify-between items-center pb-2 mb-3 border-b border-surface-divider">
              <div>
                <h4 className={`text-xs font-semibold ${col.textColor}`}>{col.label}</h4>
                <p className="mt-0.5 text-xs text-muted">{col.subtitle}</p>
              </div>
              <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold ${col.badge}`}>{grouped[col.key].length}</span>
            </div>
            <div className="space-y-2 max-h-[520px] overflow-y-auto">
              {grouped[col.key].length === 0 ? (
                <p className="text-center text-[10px] text-muted py-10 italic">No members</p>
              ) : grouped[col.key].map(member => (
                <div key={member.id} className={`rounded-lg border border-surface-border/60 p-3 shadow-sm hover:shadow-md transition-all ${col.cardBg}`}>
                  <h5 className="text-xs font-bold text-ink">{member.name}</h5>
                  <p className="text-[10px] text-muted">{member.group?.name || 'No Life Group'}</p>
                  <p className="text-[10px] text-muted mt-0.5 capitalize">{member.growth_stage.replace('_', ' ')}</p>
                  <div className="flex justify-end gap-1 border-t border-surface-divider/30 pt-2 mt-2">
                    {colIdx > 0 && (
                      <button onClick={() => moveMember(member, THREE_F_KEYS[colIdx - 1])}
                        className="rounded px-2 py-1 text-xs font-semibold text-muted transition hover:bg-surface-border hover:text-ink focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary" title="Move back" aria-label={`Move ${member.name} back`}>Back</button>
                    )}
                    {colIdx < THREE_F_KEYS.length - 1 && (
                      <button onClick={() => moveMember(member, THREE_F_KEYS[colIdx + 1])}
                        className={`flex items-center gap-0.5 rounded px-2 py-1 text-xs font-semibold transition ${col.badge} hover:opacity-80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary`} title="Move forward" aria-label={`Move ${member.name} forward`}>
                        Next <ChevronRight size={10} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {undoToastElement}
    </div>
  )
}

// ==========================================
// --- KENOSIS ADMISSION STATUS (read-only) -
// ==========================================

const TRACK_COLORS: Record<string, string> = {
  'ANT': 'bg-data-5-light text-data-5-text',
  'ANT · C-STEP Training': 'bg-data-5-light text-data-5-text',
  'ELEPHANT': 'bg-data-2-light text-data-2-text',
  'DOVE': 'bg-data-1-light text-data-1-text',
  'DOVE · For Requirements': 'bg-data-1-light text-data-1-text',
  'OX': 'bg-data-4-light text-data-4-text',
  'LION': 'bg-data-3-light text-data-3-text',
  'MTC': 'bg-data-6-light text-data-6-text',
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

  const toggleSort = (key: typeof sortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('asc') }
  }

  const tracks = data?.tracks ?? []

  const rows: KAdmRow[] = (data?.members ?? []).map(m => ({
    ...m,
    categories: tracks.filter(t => t.id.toString() in m.enrolled_tracks).map(t => t.label),
    groupName: m.group?.name ?? '',
    roleName: m.church_role === 'Life Group Leader' ? 'Leader' : m.church_role ? 'Potential Leader' : '',
  }))

  const filtered = rows
    .filter(r => (!search || r.name.toLowerCase().includes(search.toLowerCase())) && (!filterTrack || r.categories.includes(filterTrack)))
    .sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1
      if (sortKey === 'name')     return dir * a.name.localeCompare(b.name)
      if (sortKey === 'group')    return dir * a.groupName.localeCompare(b.groupName)
      if (sortKey === 'role')     return dir * a.roleName.localeCompare(b.roleName)
      if (sortKey === 'category') return dir * (a.categories[0] ?? '').localeCompare(b.categories[0] ?? '')
      return 0
    })

  const trackSummary = tracks.map(t => ({ label: t.label, name: t.name, count: rows.filter(r => r.categories.includes(t.label)).length }))
  const admittedCount = rows.filter(r => r.categories.length > 0).length

  return (
    <div className="space-y-6">
      <MonitoringHeader
        accentClass="bg-data-5-light text-data-5-text"
        icon={Award} eyebrow="Leadership training"
        title="Kenosis Admission Status"
        subtitle="Track-by-track enrollment view"
        stats={loading || !data ? [] : [{ label: 'Admitted', value: admittedCount }, { label: 'Tracks', value: tracks.length }]}
      />

      {!loading && data && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {trackSummary.map(t => (
            <button key={t.label}
              onClick={() => setFilterTrack(prev => prev === t.label ? '' : t.label)}
              className={`rounded-xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                filterTrack === t.label
                  ? 'border-primary bg-primary-light/20 ring-2 ring-primary'
                  : 'border-surface-border bg-surface hover:border-primary/40 hover:shadow-sm'
              }`}
            >
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${TRACK_COLORS[t.label] ?? 'bg-surface-hover text-muted'}`}>{t.label}</span>
              <p className="mt-3 text-2xl font-semibold text-ink">{t.count}</p>
              <p className="text-[10px] text-muted mt-0.5 truncate leading-tight">{t.name}</p>
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[160px]">
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search members…"
            className="w-full rounded-lg border border-input-border bg-bg pl-9 pr-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
        </div>
        <select value={filterTrack} onChange={e => setFilterTrack(e.target.value)}
          className={`rounded-lg border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${filterTrack ? 'border-primary' : 'border-input-border'}`}>
          <option value="">All tracks</option>
          {tracks.map(t => <option key={t.label} value={t.label}>{t.label}</option>)}
        </select>
        {filterTrack && <button onClick={() => setFilterTrack('')} className="rounded px-2 py-1 text-xs font-medium text-primary hover:bg-primary-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Clear filter</button>}
      </div>

      {error && <div className="rounded-lg border border-error-light bg-error-light px-3 py-2 text-sm text-error-text">{error}</div>}
      {loading ? <Skeleton className="h-64" /> : (
        <Table>
          <TableHead>
            <tr>
              <SortHeader label="Name"             sortBy="name"     sortKey={sortKey} sortDir={sortDir} onSort={k => toggleSort(k as typeof sortKey)} />
              <SortHeader label="Life Group"        sortBy="group"    sortKey={sortKey} sortDir={sortDir} onSort={k => toggleSort(k as typeof sortKey)} />
              <SortHeader label="Role"              sortBy="role"     sortKey={sortKey} sortDir={sortDir} onSort={k => toggleSort(k as typeof sortKey)} />
              <SortHeader label="Admitted Track(s)" sortBy="category" sortKey={sortKey} sortDir={sortDir} onSort={k => toggleSort(k as typeof sortKey)} />
            </tr>
          </TableHead>
          <tbody className="divide-y divide-surface-divider">
            {filtered.length === 0 ? <TableEmpty colSpan={4} message="No members match your filters." /> : filtered.map(m => (
              <TableRow key={m.id}>
                <TableCell><span className="text-sm font-medium text-ink">{m.name}</span></TableCell>
                <TableCell truncate className="text-muted">{m.groupName || '—'}</TableCell>
                <TableCell>
                  {m.roleName
                    ? <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${m.roleName === 'Leader' ? 'bg-growth-5 text-growth-5-text' : 'bg-event-cell-group/20 text-event-cell-group-text'}`}>{m.roleName}</span>
                    : <span className="text-sm text-muted">—</span>}
                </TableCell>
                <TableCell>
                  {m.categories.length > 0
                    ? <div className="flex flex-wrap gap-1">{m.categories.map(cat => <span key={cat} className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${TRACK_COLORS[cat] ?? 'bg-surface-hover text-muted'}`}>{cat}</span>)}</div>
                    : <span className="text-xs text-muted italic">Not admitted</span>}
                </TableCell>
              </TableRow>
            ))}
          </tbody>
        </Table>
      )}
      {!loading && (
        <div className="flex items-center justify-between rounded-lg bg-surface px-4 py-2.5 text-sm text-muted">
          <span>{filtered.length} member{filtered.length !== 1 ? 's' : ''}</span>
          <span className="text-xs">{admittedCount} admitted total</span>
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

  const tabGroups: DeptTabGroup[] = [{
    items: [
      { key: 'prayer-3',          label: 'Prayer for 3 List',       icon: Heart       },
      { key: 'follow-up',         label: 'Follow-up Board',          icon: CheckSquare },
      { key: 'three-f',           label: 'Three F Categorization',   icon: Users       },
      { key: 'kenosis-admission', label: 'Kenosis Admission Status', icon: Award       },
    ],
  }]

  return (
    <DepartmentPage
      title="General Data Monitoring"
      subtitle="G12 Consolidation — Prayer for 3 · Follow-up · Three F · Kenosis Admission"
      icon={BarChart3} tabGroups={tabGroups} activeTab={tab}
      onTabChange={key => navigate(`/admin/monitoring/${key}`)}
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
