import { useState, useEffect } from 'react'
import { useParams, useNavigate, useOutletContext } from 'react-router-dom'
import { useAccent, FormModal } from '../lib/ui'
import {
  Shield, Scale, BookOpen, FileText, Users, Baby, Droplets,
  Award, Plus, Pencil, Trash2, ChevronDown, UserCheck, Building2
} from 'lucide-react'

type OutletContext = {
  token: string
  user: { role: string }
}

// --- Presbytery Data Types ---
interface BaptismRecord {
  id: string
  name: string
  type: 'Baby Dedication' | 'Water Baptism'
  date: string
  officiant: string
  notes: string
}

interface CaseLog {
  id: string
  title: string
  filed: string
  status: 'Open' | 'Under Review' | 'Resolved' | 'Closed'
  assignedTo: string
  notes: string
}

interface OrdainedPerson {
  id: string
  name: string
  title: 'Pastor' | 'Elder' | 'Deacon' | 'Licensed Minister'
  dateOrdained: string
  status: 'Active' | 'Revoked' | 'Retired'
}

export function LegalPage() {
  useAccent()
  const { tab = 'presbytery' } = useParams<{ tab: string }>()
  const navigate = useNavigate()

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light">
          <Scale size={22} strokeWidth={1.5} className="text-primary-text" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-ink">Church Legal Department</h1>
          <p className="text-xs text-muted">Governance, ordinances, compliance, and legal documentation</p>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex border-b border-surface-border overflow-x-auto gap-1">
        <button
          onClick={() => navigate('/legal/presbytery')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
            tab === 'presbytery' ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          <Shield size={18} strokeWidth={1.5} />
          Presbytery Department
        </button>
        <button
          onClick={() => navigate('/legal/legalities')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
            tab === 'legalities' ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          <Scale size={18} strokeWidth={1.5} />
          Church Legalities
        </button>
      </div>

      {/* Content */}
      {tab === 'presbytery' && <PresbyterySection />}
      {tab === 'legalities' && <LegalitiesSection />}
    </div>
  )
}

// ==========================================
// --- PRESBYTERY DEPARTMENT ----------------
// ==========================================

function PresbyterySection() {
  const [subTab, setSubTab] = useState<'records' | 'cases' | 'ordinances' | 'ordination'>('records')

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-surface-border rounded-xl p-5">
        <h2 className="text-sm font-bold text-ink">Presbytery Department</h2>
        <p className="text-xs text-muted mt-0.5">Coordinator: Jericho Recacho</p>
        <p className="text-xs text-muted mt-2 leading-relaxed">
          Responsible for church governance records, investigating and resolving accusations, providing biblical solutions
          to preserve the unity of the body of Christ, and administering sacramental ordinances.
        </p>
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-1.5 rounded-lg bg-surface-hover p-1 overflow-x-auto">
        {([
          { key: 'records', label: 'Record Keeping', icon: <FileText size={14} /> },
          { key: 'cases', label: 'Case Studies', icon: <BookOpen size={14} /> },
          { key: 'ordinances', label: 'Ordinances', icon: <Droplets size={14} /> },
          { key: 'ordination', label: 'Ordination', icon: <Award size={14} /> },
        ] as const).map(item => (
          <button
            key={item.key}
            onClick={() => setSubTab(item.key)}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
              subTab === item.key ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>

      {subTab === 'records' && <RecordKeeping />}
      {subTab === 'cases' && <CaseStudies />}
      {subTab === 'ordinances' && <OrdinancesRegister />}
      {subTab === 'ordination' && <OrdinationRegister />}
    </div>
  )
}

// --- Record Keeping ---
function RecordKeeping() {
  interface MeetingRecord {
    id: string
    title: string
    date: string
    type: 'Board Meeting' | 'Presbytery Session' | 'General Assembly'
    notes: string
  }

  const [records, setRecords] = useState<MeetingRecord[]>([])
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [type, setType] = useState<MeetingRecord['type']>('Board Meeting')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    const raw = localStorage.getItem('cc_meeting_records')
    if (raw) {
      setRecords(JSON.parse(raw))
    } else {
      const defaults: MeetingRecord[] = [
        { id: '1', title: 'Q2 Board of Leaders Meeting', date: '2026-06-15', type: 'Board Meeting', notes: 'Discussed annual budget allocation, Kenosis graduation schedules, and building expansion.' },
        { id: '2', title: 'Presbytery Review Session', date: '2026-05-20', type: 'Presbytery Session', notes: 'Reviewed 2 pending discipline cases. Resolved Case #3 with restoration.' },
        { id: '3', title: 'Annual General Assembly', date: '2026-01-10', type: 'General Assembly', notes: 'Vision alignment, constitutional amendment voting, and departmental reports.' },
      ]
      localStorage.setItem('cc_meeting_records', JSON.stringify(defaults))
      setRecords(defaults)
    }
  }, [])

  const save = (list: MeetingRecord[]) => {
    localStorage.setItem('cc_meeting_records', JSON.stringify(list))
    setRecords(list)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !date) return
    save([...records, { id: Date.now().toString(), title: title.trim(), date, type, notes: notes.trim() }])
    setTitle(''); setDate(''); setNotes(''); setShowForm(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-ink">Board Meeting & Session Records</h3>
          <p className="text-xs text-muted">Archive of governance meetings, resolutions, and minutes</p>
        </div>
        <button onClick={() => setShowForm(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-bg hover:bg-primary-hover transition">
          <Plus size={14} /> Log Record
        </button>
      </div>

      <div className="space-y-3">
        {records.map(rec => (
          <div key={rec.id} className="rounded-xl border border-surface-border bg-surface p-4 hover:shadow-sm transition">
            <div className="flex justify-between items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary bg-primary-light px-2 py-0.5 rounded-full">{rec.type}</span>
                  <span className="text-[10px] text-muted font-mono">{rec.date}</span>
                </div>
                <h4 className="text-sm font-bold text-ink">{rec.title}</h4>
                <p className="text-xs text-muted mt-1 leading-relaxed">{rec.notes}</p>
              </div>
              <button
                onClick={() => save(records.filter(r => r.id !== rec.id))}
                className="text-muted hover:text-error-text transition shrink-0"
                title="Delete record"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {showForm && (
        <FormModal title="Log Meeting Record" onClose={() => setShowForm(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Title</label>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Date</label>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Record Type</label>
                <select value={type} onChange={e => setType(e.target.value as MeetingRecord['type'])} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
                  <option value="Board Meeting">Board Meeting</option>
                  <option value="Presbytery Session">Presbytery Session</option>
                  <option value="General Assembly">General Assembly</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Notes / Minutes Summary</label>
              <textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-surface-border px-4 py-2 text-xs text-ink hover:bg-surface-hover">Cancel</button>
              <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-bg hover:bg-primary-hover">Save Record</button>
            </div>
          </form>
        </FormModal>
      )}
    </div>
  )
}

// --- Case Studies ---
function CaseStudies() {
  const [cases, setCases] = useState<CaseLog[]>([])
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [assignedTo, setAssignedTo] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    const raw = localStorage.getItem('cc_case_studies')
    if (raw) {
      setCases(JSON.parse(raw))
    } else {
      const defaults: CaseLog[] = [
        { id: '1', title: 'Conduct Review — Member A', filed: '2026-05-01', status: 'Under Review', assignedTo: 'Jericho Recacho', notes: 'Report received regarding conduct inconsistent with bylaws Article III.' },
        { id: '2', title: 'Restoration Process — Former Leader B', filed: '2026-03-15', status: 'Resolved', assignedTo: 'Ptr. Neryn Phol Hinampas', notes: 'Counseling sessions completed. Restoration granted, probation period recommended.' },
      ]
      localStorage.setItem('cc_case_studies', JSON.stringify(defaults))
      setCases(defaults)
    }
  }, [])

  const save = (list: CaseLog[]) => {
    localStorage.setItem('cc_case_studies', JSON.stringify(list))
    setCases(list)
  }

  const handleStatusChange = (id: string, newStatus: CaseLog['status']) => {
    save(cases.map(c => c.id === id ? { ...c, status: newStatus } : c))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    const newCase: CaseLog = {
      id: Date.now().toString(),
      title: title.trim(),
      filed: new Date().toISOString().split('T')[0],
      status: 'Open',
      assignedTo: assignedTo.trim() || 'Unassigned',
      notes: notes.trim()
    }
    save([...cases, newCase])
    setTitle(''); setAssignedTo(''); setNotes(''); setShowForm(false)
  }

  const statusColors: Record<CaseLog['status'], string> = {
    Open: 'bg-error-light text-error-text',
    'Under Review': 'bg-warning-light text-warning-text',
    Resolved: 'bg-success-light text-success-text',
    Closed: 'bg-surface-hover text-muted',
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-ink">Presbytery Case Log</h3>
          <p className="text-xs text-muted">Confidential incident and counseling records</p>
        </div>
        <button onClick={() => setShowForm(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-bg hover:bg-primary-hover transition">
          <Plus size={14} /> File Case
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface">
        <table className="w-full text-xs text-left">
          <thead className="bg-surface-hover border-b border-surface-divider text-muted uppercase tracking-wider font-semibold text-[10px]">
            <tr>
              <th className="px-4 py-2.5">Case Title</th>
              <th className="px-4 py-2.5">Filed</th>
              <th className="px-4 py-2.5">Assigned To</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-divider text-ink">
            {cases.map(c => (
              <tr key={c.id} className="hover:bg-surface-hover/30">
                <td className="px-4 py-3">
                  <p className="font-semibold">{c.title}</p>
                  <p className="text-[10px] text-muted mt-0.5 line-clamp-1">{c.notes}</p>
                </td>
                <td className="px-4 py-3 text-muted font-mono">{c.filed}</td>
                <td className="px-4 py-3 text-muted">{c.assignedTo}</td>
                <td className="px-4 py-3">
                  <select
                    value={c.status}
                    onChange={e => handleStatusChange(c.id, e.target.value as CaseLog['status'])}
                    className={`rounded-full px-2.5 py-0.5 font-semibold text-[10px] border-0 cursor-pointer ${statusColors[c.status]}`}
                  >
                    <option value="Open">Open</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Closed">Closed</option>
                  </select>
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => save(cases.filter(x => x.id !== c.id))} className="text-muted hover:text-error-text transition"><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
            {cases.length === 0 && (
              <tr><td colSpan={5} className="py-8 text-center text-muted">No cases filed.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <FormModal title="File New Case" onClose={() => setShowForm(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Case Title</label>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" required />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Assigned Presbyter</label>
              <input type="text" value={assignedTo} onChange={e => setAssignedTo(e.target.value)} placeholder="e.g. Jericho Recacho" className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Case Notes</label>
              <textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-surface-border px-4 py-2 text-xs text-ink hover:bg-surface-hover">Cancel</button>
              <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-bg hover:bg-primary-hover">File Case</button>
            </div>
          </form>
        </FormModal>
      )}
    </div>
  )
}

// --- Baby Dedication & Water Baptism ---
function OrdinancesRegister() {
  const [records, setRecords] = useState<BaptismRecord[]>([])
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [type, setType] = useState<BaptismRecord['type']>('Water Baptism')
  const [date, setDate] = useState('')
  const [officiant, setOfficiant] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    const raw = localStorage.getItem('cc_ordinance_records')
    if (raw) {
      setRecords(JSON.parse(raw))
    } else {
      const defaults: BaptismRecord[] = [
        { id: '1', name: 'Baby Grace Santos', type: 'Baby Dedication', date: '2026-06-01', officiant: 'Ptr. Neryn Phol Hinampas', notes: 'Daughter of Bro. Santos and Sis. Maria.' },
        { id: '2', name: 'Eduardo Gomez', type: 'Water Baptism', date: '2026-05-15', officiant: 'Ptr. Neryn Phol Hinampas', notes: 'Completed NLJ course and retreat.' },
        { id: '3', name: 'Cecilia Cruz', type: 'Water Baptism', date: '2026-05-15', officiant: 'Jericho Recacho', notes: 'NLJ graduate, Batch June 2026.' },
      ]
      localStorage.setItem('cc_ordinance_records', JSON.stringify(defaults))
      setRecords(defaults)
    }
  }, [])

  const save = (list: BaptismRecord[]) => {
    localStorage.setItem('cc_ordinance_records', JSON.stringify(list))
    setRecords(list)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !date) return
    save([...records, {
      id: Date.now().toString(),
      name: name.trim(),
      type,
      date,
      officiant: officiant.trim() || 'Senior Pastor',
      notes: notes.trim()
    }])
    setName(''); setDate(''); setOfficiant(''); setNotes(''); setShowForm(false)
  }

  const dedications = records.filter(r => r.type === 'Baby Dedication')
  const baptisms = records.filter(r => r.type === 'Water Baptism')

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-ink">Sacramental Ordinances Register</h3>
          <p className="text-xs text-muted">Baby Dedication and Water Baptism records</p>
        </div>
        <button onClick={() => setShowForm(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-bg hover:bg-primary-hover transition">
          <Plus size={14} /> Add Record
        </button>
      </div>

      {/* Baby Dedications */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Baby size={18} className="text-primary" />
          <h4 className="text-xs font-bold text-ink uppercase tracking-wider">Baby Dedications</h4>
          <span className="text-[10px] bg-primary-light text-primary-text px-2 py-0.5 rounded-full font-semibold">{dedications.length}</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {dedications.map(rec => (
            <div key={rec.id} className="rounded-xl border border-surface-border bg-surface p-4 hover:shadow-sm transition">
              <div className="flex justify-between items-start">
                <div>
                  <h5 className="text-sm font-bold text-ink">{rec.name}</h5>
                  <p className="text-[10px] text-muted font-mono mt-0.5">{rec.date}</p>
                  <p className="text-xs text-muted mt-1">Officiant: <span className="font-semibold text-ink/80">{rec.officiant}</span></p>
                  {rec.notes && <p className="text-xs text-muted mt-1.5 leading-relaxed">{rec.notes}</p>}
                </div>
                <button onClick={() => save(records.filter(r => r.id !== rec.id))} className="text-muted hover:text-error-text transition"><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
          {dedications.length === 0 && <p className="text-xs text-muted col-span-full">No baby dedications recorded yet.</p>}
        </div>
      </div>

      {/* Water Baptisms */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Droplets size={18} className="text-accent" />
          <h4 className="text-xs font-bold text-ink uppercase tracking-wider">Water Baptisms</h4>
          <span className="text-[10px] bg-accent-light text-accent-text px-2 py-0.5 rounded-full font-semibold">{baptisms.length}</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {baptisms.map(rec => (
            <div key={rec.id} className="rounded-xl border border-surface-border bg-surface p-4 hover:shadow-sm transition">
              <div className="flex justify-between items-start">
                <div>
                  <h5 className="text-sm font-bold text-ink">{rec.name}</h5>
                  <p className="text-[10px] text-muted font-mono mt-0.5">{rec.date}</p>
                  <p className="text-xs text-muted mt-1">Officiant: <span className="font-semibold text-ink/80">{rec.officiant}</span></p>
                  {rec.notes && <p className="text-xs text-muted mt-1.5 leading-relaxed">{rec.notes}</p>}
                </div>
                <button onClick={() => save(records.filter(r => r.id !== rec.id))} className="text-muted hover:text-error-text transition"><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
          {baptisms.length === 0 && <p className="text-xs text-muted col-span-full">No water baptisms recorded yet.</p>}
        </div>
      </div>

      {showForm && (
        <FormModal title="Record Ordinance" onClose={() => setShowForm(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Name</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Baby Grace Santos" className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Type</label>
                <select value={type} onChange={e => setType(e.target.value as BaptismRecord['type'])} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
                  <option value="Baby Dedication">Baby Dedication</option>
                  <option value="Water Baptism">Water Baptism</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Date</label>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" required />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Officiant</label>
              <input type="text" value={officiant} onChange={e => setOfficiant(e.target.value)} placeholder="e.g. Ptr. Neryn Phol Hinampas" className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Notes</label>
              <textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-surface-border px-4 py-2 text-xs text-ink hover:bg-surface-hover">Cancel</button>
              <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-bg hover:bg-primary-hover">Save</button>
            </div>
          </form>
        </FormModal>
      )}
    </div>
  )
}

// --- Ordination Register ---
function OrdinationRegister() {
  const [persons, setPersons] = useState<OrdainedPerson[]>([])
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [title, setTitle] = useState<OrdainedPerson['title']>('Pastor')
  const [dateOrdained, setDateOrdained] = useState('')

  useEffect(() => {
    const raw = localStorage.getItem('cc_ordained_persons')
    if (raw) {
      setPersons(JSON.parse(raw))
    } else {
      const defaults: OrdainedPerson[] = [
        { id: '1', name: 'Ptr. Neryn Phol G. Hinampas', title: 'Pastor', dateOrdained: '2012-08-18', status: 'Active' },
        { id: '2', name: 'Vivian N. Hinampas', title: 'Pastor', dateOrdained: '2015-03-01', status: 'Active' },
        { id: '3', name: 'Jericho Recacho', title: 'Elder', dateOrdained: '2020-01-15', status: 'Active' },
        { id: '4', name: 'Ralph Bucao', title: 'Deacon', dateOrdained: '2019-06-20', status: 'Active' },
      ]
      localStorage.setItem('cc_ordained_persons', JSON.stringify(defaults))
      setPersons(defaults)
    }
  }, [])

  const save = (list: OrdainedPerson[]) => {
    localStorage.setItem('cc_ordained_persons', JSON.stringify(list))
    setPersons(list)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !dateOrdained) return
    save([...persons, { id: Date.now().toString(), name: name.trim(), title, dateOrdained, status: 'Active' }])
    setName(''); setDateOrdained(''); setShowForm(false)
  }

  const handleStatusToggle = (id: string) => {
    save(persons.map(p => p.id === id ? { ...p, status: p.status === 'Active' ? 'Revoked' : 'Active' } : p))
  }

  const statusColors: Record<OrdainedPerson['status'], string> = {
    Active: 'bg-success-light text-success-text',
    Revoked: 'bg-error-light text-error-text',
    Retired: 'bg-surface-hover text-muted',
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-ink">Ordained & Licensed Ministers</h3>
          <p className="text-xs text-muted">Active roster of pastors, elders, deacons, and licensed ministers</p>
        </div>
        <button onClick={() => setShowForm(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-bg hover:bg-primary-hover transition">
          <Plus size={14} /> Register
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface">
        <table className="w-full text-xs text-left">
          <thead className="bg-surface-hover border-b border-surface-divider text-muted uppercase tracking-wider font-semibold text-[10px]">
            <tr>
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Title</th>
              <th className="px-4 py-2.5">Date Ordained</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-divider text-ink">
            {persons.map(p => (
              <tr key={p.id} className="hover:bg-surface-hover/30">
                <td className="px-4 py-3 font-semibold">{p.name}</td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                    <Award size={12} />
                    {p.title}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted font-mono">{p.dateOrdained}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 font-semibold text-[10px] ${statusColors[p.status]}`}>{p.status}</span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    <button onClick={() => handleStatusToggle(p.id)} className="text-muted hover:text-ink transition" title="Toggle status"><UserCheck size={14} /></button>
                    <button onClick={() => save(persons.filter(x => x.id !== p.id))} className="text-muted hover:text-error-text transition" title="Remove"><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && (
        <FormModal title="Register Ordained Person" onClose={() => setShowForm(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Full Name</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Title / Rank</label>
                <select value={title} onChange={e => setTitle(e.target.value as OrdainedPerson['title'])} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
                  <option value="Pastor">Pastor</option>
                  <option value="Elder">Elder</option>
                  <option value="Deacon">Deacon</option>
                  <option value="Licensed Minister">Licensed Minister</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Date Ordained</label>
                <input type="date" value={dateOrdained} onChange={e => setDateOrdained(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" required />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-surface-border px-4 py-2 text-xs text-ink hover:bg-surface-hover">Cancel</button>
              <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-bg hover:bg-primary-hover">Register</button>
            </div>
          </form>
        </FormModal>
      )}
    </div>
  )
}

// ==========================================
// --- CHURCH LEGALITIES SECTION ------------
// ==========================================

function LegalitiesSection() {
  return (
    <div className="space-y-6">
      <div className="bg-surface border border-surface-border rounded-xl p-5">
        <h2 className="text-sm font-bold text-ink">Church Legalities</h2>
        <p className="text-xs text-muted mt-0.5">Coordinator: Church Attorney</p>
        <p className="text-xs text-muted mt-2 leading-relaxed">
          Managing legal counsel, SEC registration compliance, property documentation, and data privacy compliance for member records.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* SEC Registration Card */}
        <div className="rounded-xl border border-surface-border bg-surface p-6 hover:shadow-card transition space-y-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-light">
              <Building2 size={20} className="text-primary-text" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-ink">SEC Registration</h3>
              <p className="text-[10px] text-muted">Securities and Exchange Commission</p>
            </div>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between border-b border-surface-divider pb-2">
              <span className="text-muted">Entity Name</span>
              <span className="font-semibold text-ink text-right">Celebration Church World Conquest Ministry</span>
            </div>
            <div className="flex justify-between border-b border-surface-divider pb-2">
              <span className="text-muted">Registration No.</span>
              <span className="font-semibold text-ink font-mono">2023030092366-30</span>
            </div>
            <div className="flex justify-between border-b border-surface-divider pb-2">
              <span className="text-muted">Date of Incorporation</span>
              <span className="font-semibold text-ink font-mono">24 March 2023</span>
            </div>
            <div className="flex justify-between border-b border-surface-divider pb-2">
              <span className="text-muted">Legal Basis</span>
              <span className="font-semibold text-ink">RA 11232 (Revised Corporation Code)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Compliance Status</span>
              <span className="bg-success-light text-success-text px-2.5 py-0.5 rounded-full font-semibold text-[10px]">Active & Compliant</span>
            </div>
          </div>
        </div>

        {/* Legal Counsel Card */}
        <div className="rounded-xl border border-surface-border bg-surface p-6 hover:shadow-card transition space-y-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-light">
              <Scale size={20} className="text-accent-text" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-ink">Legal Counsel Directory</h3>
              <p className="text-[10px] text-muted">Church Attorney & Advisors</p>
            </div>
          </div>
          <div className="space-y-3">
            <div className="rounded-lg bg-surface-hover p-3">
              <p className="text-xs font-semibold text-ink">Church Attorney</p>
              <p className="text-[10px] text-muted mt-0.5">Primary legal counsel for corporate governance, compliance, and dispute resolution</p>
              <p className="text-xs text-muted mt-1.5">Scope: legal council, property ownership, SEC compliance</p>
            </div>
          </div>
        </div>

        {/* Property & Docs Card */}
        <div className="rounded-xl border border-surface-border bg-surface p-6 hover:shadow-card transition space-y-4 md:col-span-2">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-warning-light">
              <FileText size={20} className="text-warning-text" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-ink">Property & Document Vault</h3>
              <p className="text-[10px] text-muted">Secure records of land ownership, titles, and compliance documents</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {[
              { name: 'Certificate of Incorporation', status: 'On File', date: 'March 2023' },
              { name: 'Church Property Title (Lot 6 & 8)', status: 'On File', date: 'August 2013' },
              { name: 'BIR Tax Exemption Certificate', status: 'Pending Renewal', date: 'December 2025' },
              { name: 'Data Privacy Notice & Consent Forms', status: 'On File', date: 'January 2026' },
              { name: 'Fire Safety Inspection Certificate', status: 'On File', date: 'April 2026' },
              { name: 'Barangay Business Permit', status: 'On File', date: 'January 2026' },
            ].map((doc, i) => (
              <div key={i} className="rounded-lg border border-surface-divider bg-bg p-3 hover:bg-surface-hover/30 transition">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h5 className="text-xs font-semibold text-ink truncate">{doc.name}</h5>
                    <p className="text-[10px] text-muted mt-0.5 font-mono">{doc.date}</p>
                  </div>
                  <span className={`shrink-0 text-[9px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                    doc.status === 'On File' ? 'bg-success-light text-success-text' : 'bg-warning-light text-warning-text'
                  }`}>
                    {doc.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
