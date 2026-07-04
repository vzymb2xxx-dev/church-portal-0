// ponytail: all static demo data for Netlify-hosted prototype (no backend needed)
import type {
  User, Member, Group, Household, PrayerRequest, Event, Ministry,
  GivingRecord, DashboardStats, AppSettings, MonitoringData, LifeGroupReport,
  KenosisEnrollment, Fund, Budget, ServiceAssignment, FinanceReport,
  PastoralAnalytics, MyProfile, NotificationSummary, AbsentMembersReport,
} from './api'

export const DEMO_TOKEN = 'demo-token'

export const DEMO_USER: User = {
  id: 1, name: 'Pastor Demo', email: 'pastor@celebration.church',
  role: 'head_pastor', is_active: true, member_id: 1,
}

const NOW = new Date()
const iso = (d: Date) => d.toISOString().split('T')[0]
const daysAgo = (n: number) => iso(new Date(NOW.getTime() - n * 86400000))
const monthsAgo = (n: number) => {
  const d = new Date(NOW)
  d.setMonth(d.getMonth() - n)
  return iso(d)
}

export const DEMO_SETTINGS: AppSettings = {
  default_currency: 'PHP', church_name: 'Celebration Church', setup_completed: 'true', demo_data_loaded: 'true',
}

// ── Members ──────────────────────────────────────────────────────────────────
const makeM = (
  id: number, name: string, phone: string,
  status: Member['status'], stage: Member['growth_stage'],
  groupId: number | null = null, leaderId: number | null = null,
): Member => ({
  id, name, phone, email: `${name.toLowerCase().replace(/ /g, '.')}@demo.com`,
  status, growth_stage: stage, group_id: groupId, leader_id: leaderId,
  household_id: null, church_role: null, evangelism_date: null, notes: null,
  group: null, household: null, leader: null, disciples: [], growth_logs: [],
  latest_growth_log: null,
  attendance_summary: { recent_count: Math.floor(Math.random() * 8), last_attended_at: daysAgo(Math.floor(Math.random() * 30)) },
  created_at: daysAgo(180), updated_at: daysAgo(5),
})

export const DEMO_MEMBERS: Member[] = [
  makeM(1,  'Ana Reyes',        '+63 912 111 0001', 'member',   'leader_ready', 1, null),
  makeM(2,  'Ben Santos',       '+63 912 111 0002', 'member',   'serving',      1, 1),
  makeM(3,  'Carla Mendoza',    '+63 912 111 0003', 'member',   'growing',      1, 1),
  makeM(4,  'Dan Cruz',         '+63 912 111 0004', 'member',   'growing',      2, null),
  makeM(5,  'Elena Bautista',   '+63 912 111 0005', 'member',   'serving',      2, 4),
  makeM(6,  'Felix Torres',     '+63 912 111 0006', 'attendee', 'connected',    2, 4),
  makeM(7,  'Grace Villanueva', '+63 912 111 0007', 'member',   'growing',      3, null),
  makeM(8,  'Harold Ramos',     '+63 912 111 0008', 'member',   'connected',    3, 7),
  makeM(9,  'Iris Castillo',    '+63 912 111 0009', 'attendee', 'new',          3, 7),
  makeM(10, 'Julius Navarro',   '+63 912 111 0010', 'visitor',  'new',          null, null),
  makeM(11, 'Karen Lim',        '+63 912 111 0011', 'attendee', 'connected',    null, 1),
  makeM(12, 'Leo Aquino',       '+63 912 111 0012', 'member',   'serving',      1, 1),
  makeM(13, 'Maria Dela Cruz',  '+63 912 111 0013', 'member',   'growing',      2, 4),
  makeM(14, 'Nathan Garcia',    '+63 912 111 0014', 'visitor',  'new',          null, null),
  makeM(15, 'Olivia Hernandez', '+63 912 111 0015', 'attendee', 'connected',    3, 7),
  makeM(16, 'Patrick Flores',   '+63 912 111 0016', 'member',   'leader_ready', 2, null),
  makeM(17, 'Queen Soriano',    '+63 912 111 0017', 'member',   'serving',      1, 1),
  makeM(18, 'Ramon Reyes',      '+63 912 111 0018', 'attendee', 'growing',      3, 7),
  makeM(19, 'Sofia Tan',        '+63 912 111 0019', 'member',   'growing',      2, 4),
  makeM(20, 'Theo Ocampo',      '+63 912 111 0020', 'visitor',  'new',          null, null),
]

// Patch group refs after array is defined
DEMO_MEMBERS[0].disciples = [DEMO_MEMBERS[1], DEMO_MEMBERS[2]].map(m => ({ id: m.id, name: m.name }))
DEMO_MEMBERS[3].disciples = [DEMO_MEMBERS[4], DEMO_MEMBERS[5]].map(m => ({ id: m.id, name: m.name }))
DEMO_MEMBERS[6].disciples = [DEMO_MEMBERS[7], DEMO_MEMBERS[8]].map(m => ({ id: m.id, name: m.name }))

// ── Groups ────────────────────────────────────────────────────────────────────
export const DEMO_GROUPS: Group[] = [
  {
    id: 1, name: 'Alpha Life Group', coordinator_id: 1, description: 'Tuesday evening group',
    coordinator: DEMO_MEMBERS[0],
    members: DEMO_MEMBERS.filter(m => m.group_id === 1),
    created_at: daysAgo(365), updated_at: daysAgo(10),
  },
  {
    id: 2, name: 'Beta Life Group', coordinator_id: 4, description: 'Thursday morning group',
    coordinator: DEMO_MEMBERS[3],
    members: DEMO_MEMBERS.filter(m => m.group_id === 2),
    created_at: daysAgo(300), updated_at: daysAgo(7),
  },
  {
    id: 3, name: 'Gamma Life Group', coordinator_id: 7, description: 'Saturday youth group',
    coordinator: DEMO_MEMBERS[6],
    members: DEMO_MEMBERS.filter(m => m.group_id === 3),
    created_at: daysAgo(240), updated_at: daysAgo(3),
  },
]

// Patch group ref back onto members
DEMO_MEMBERS.forEach(m => {
  const g = DEMO_GROUPS.find(g => g.id === m.group_id)
  if (g) m.group = { id: g.id, name: g.name, coordinator_id: g.coordinator_id, description: g.description, coordinator: null, members: [], created_at: g.created_at, updated_at: g.updated_at }
  const ldr = DEMO_MEMBERS.find(l => l.id === m.leader_id)
  if (ldr) m.leader = { id: ldr.id, name: ldr.name }
})

// ── Households ────────────────────────────────────────────────────────────────
export const DEMO_HOUSEHOLDS: Household[] = [
  { id: 1, name: 'Reyes Household',    address: '12 Sampaguita St, Quezon City', phone: '+63 912 100 0001', notes: null, members_count: 3, created_at: daysAgo(200), updated_at: daysAgo(20) },
  { id: 2, name: 'Santos Household',   address: '45 Malaya Ave, Marikina',        phone: '+63 912 100 0002', notes: null, members_count: 2, created_at: daysAgo(180), updated_at: daysAgo(15) },
  { id: 3, name: 'Cruz Household',     address: '8 Rizal Blvd, Pasig',            phone: '+63 912 100 0003', notes: null, members_count: 4, created_at: daysAgo(150), updated_at: daysAgo(10) },
]

// ── Prayer Requests ───────────────────────────────────────────────────────────
export const DEMO_PRAYERS: PrayerRequest[] = [
  { id: 1, created_by: 2, title: 'Healing for my mother', description: 'She was diagnosed last week and needs prayer.', category: 'health',    visibility: 'church_members', status: 'active',   anonymous: false, creator: { id: 2, name: 'Ben Santos' },        created_at: daysAgo(5),  updated_at: daysAgo(5) },
  { id: 2, created_by: null, title: 'Financial breakthrough', description: null,                                         category: 'financial', visibility: 'church_members', status: 'active',   anonymous: true,  creator: null,                                  created_at: daysAgo(8),  updated_at: daysAgo(8) },
  { id: 3, created_by: 3, title: 'Marriage restoration',     description: 'Pray for reconciliation in our family.',     category: 'family',    visibility: 'leaders_only',   status: 'active',   anonymous: false, creator: { id: 3, name: 'Carla Mendoza' },    created_at: daysAgo(12), updated_at: daysAgo(12) },
  { id: 4, created_by: 5, title: 'Job promotion answered!',  description: 'God provided!',                              category: 'work',      visibility: 'church_members', status: 'answered', anonymous: false, creator: { id: 5, name: 'Elena Bautista' },   created_at: daysAgo(20), updated_at: daysAgo(2) },
  { id: 5, created_by: 7, title: 'Spiritual growth for kids', description: 'Pray our teens stay on fire for God.',      category: 'spiritual', visibility: 'church_members', status: 'active',   anonymous: false, creator: { id: 7, name: 'Grace Villanueva' }, created_at: daysAgo(3),  updated_at: daysAgo(3) },
]

// ── Events ────────────────────────────────────────────────────────────────────
export const DEMO_EVENTS: Event[] = [
  { id: 1, name: 'Sunday Worship Service', date: daysAgo(7),  type: 'worship',    notes: null, attendees_count: 87,  total_giving: 45200, givers_count: 52, created_at: daysAgo(14) },
  { id: 2, name: 'Cell Group Night',       date: daysAgo(10), type: 'cell_group', notes: null, attendees_count: 34,  total_giving: null,  givers_count: null, created_at: daysAgo(14) },
  { id: 3, name: 'Sunday Worship Service', date: daysAgo(14), type: 'worship',    notes: null, attendees_count: 91,  total_giving: 52100, givers_count: 58, created_at: daysAgo(21) },
  { id: 4, name: 'Prayer Meeting',         date: daysAgo(17), type: 'prayer',     notes: null, attendees_count: 22,  total_giving: null,  givers_count: null, created_at: daysAgo(21) },
  { id: 5, name: 'Youth Encounter',        date: daysAgo(21), type: 'encounter',  notes: 'Overnight retreat', attendees_count: 45, total_giving: 12000, givers_count: 30, created_at: daysAgo(28) },
  { id: 6, name: 'Sunday Worship Service', date: daysAgo(21), type: 'worship',    notes: null, attendees_count: 79,  total_giving: 41800, givers_count: 47, created_at: daysAgo(28) },
  { id: 7, name: 'Outreach Program',       date: daysAgo(30), type: 'outreach',   notes: 'Barangay 15',       attendees_count: 18,  total_giving: null, givers_count: null, created_at: daysAgo(35) },
  { id: 8, name: 'Sunday Worship Service', date: daysAgo(28), type: 'worship',    notes: null, attendees_count: 83,  total_giving: 48500, givers_count: 50, created_at: daysAgo(35) },
]

// ── Ministries ────────────────────────────────────────────────────────────────
export const DEMO_MINISTRIES: Ministry[] = [
  { id: 1, name: 'Worship Ministry',       description: 'Music, sound, and media for Sunday services.',  members_count: 12, created_at: daysAgo(500) },
  { id: 2, name: 'Kids Ministry',          description: 'Sunday school and children\'s church program.', members_count: 8,  created_at: daysAgo(450) },
  { id: 3, name: 'Outreach Ministry',      description: 'Community evangelism and feeding programs.',    members_count: 15, created_at: daysAgo(400) },
  { id: 4, name: 'Prayer & Intercession',  description: 'Corporate prayer and intercessory team.',       members_count: 10, created_at: daysAgo(350) },
  { id: 5, name: 'Men\'s Ministry',        description: 'Brotherhood and discipleship for men.',          members_count: 9,  created_at: daysAgo(300) },
  { id: 6, name: 'Women\'s Ministry',      description: 'Fellowship and discipleship for women.',         members_count: 11, created_at: daysAgo(280) },
  { id: 7, name: 'Youth Ministry',         description: 'Teens and young adults — ages 13–25.',           members_count: 18, created_at: daysAgo(260) },
  { id: 8, name: 'Ushers & Hospitality',   description: 'Welcome team, ushers, and reception.',          members_count: 7,  created_at: daysAgo(240) },
]

// ── Giving Records ────────────────────────────────────────────────────────────
export const DEMO_GIVING: GivingRecord[] = [
  { id: 1,  member_id: 1,  group_id: null, event_id: 1, fund_id: null, type: 'tithe',    amount: 5000,  currency_iso: 'PHP', given_at: daysAgo(7),  notes: null, recorded_by: 1, status: 'approved', approved_by: 1, approved_at: daysAgo(7),  rejection_reason: null, member: { id: 1,  name: 'Ana Reyes' },        event: { id: 1, name: 'Sunday Worship', date: daysAgo(7)  }, fund: null, group: null, created_at: daysAgo(7),  updated_at: daysAgo(7) },
  { id: 2,  member_id: 2,  group_id: null, event_id: 1, fund_id: null, type: 'offering', amount: 1200,  currency_iso: 'PHP', given_at: daysAgo(7),  notes: null, recorded_by: 1, status: 'approved', approved_by: 1, approved_at: daysAgo(7),  rejection_reason: null, member: { id: 2,  name: 'Ben Santos' },       event: { id: 1, name: 'Sunday Worship', date: daysAgo(7)  }, fund: null, group: null, created_at: daysAgo(7),  updated_at: daysAgo(7) },
  { id: 3,  member_id: 4,  group_id: null, event_id: 3, fund_id: null, type: 'tithe',    amount: 3500,  currency_iso: 'PHP', given_at: daysAgo(14), notes: null, recorded_by: 1, status: 'approved', approved_by: 1, approved_at: daysAgo(14), rejection_reason: null, member: { id: 4,  name: 'Dan Cruz' },         event: { id: 3, name: 'Sunday Worship', date: daysAgo(14) }, fund: null, group: null, created_at: daysAgo(14), updated_at: daysAgo(14) },
  { id: 4,  member_id: 7,  group_id: null, event_id: 3, fund_id: null, type: 'tithe',    amount: 4000,  currency_iso: 'PHP', given_at: daysAgo(14), notes: null, recorded_by: 1, status: 'approved', approved_by: 1, approved_at: daysAgo(14), rejection_reason: null, member: { id: 7,  name: 'Grace Villanueva' }, event: { id: 3, name: 'Sunday Worship', date: daysAgo(14) }, fund: null, group: null, created_at: daysAgo(14), updated_at: daysAgo(14) },
  { id: 5,  member_id: 12, group_id: null, event_id: 5, fund_id: null, type: 'pledge',   amount: 2000,  currency_iso: 'PHP', given_at: daysAgo(21), notes: 'Building fund pledge', recorded_by: 1, status: 'pending', approved_by: null, approved_at: null, rejection_reason: null, member: { id: 12, name: 'Leo Aquino' },       event: { id: 5, name: 'Youth Encounter', date: daysAgo(21) }, fund: null, group: null, created_at: daysAgo(21), updated_at: daysAgo(21) },
  { id: 6,  member_id: 16, group_id: null, event_id: 6, fund_id: null, type: 'tithe',    amount: 6000,  currency_iso: 'PHP', given_at: daysAgo(21), notes: null, recorded_by: 1, status: 'approved', approved_by: 1, approved_at: daysAgo(21), rejection_reason: null, member: { id: 16, name: 'Patrick Flores' },   event: { id: 6, name: 'Sunday Worship', date: daysAgo(21) }, fund: null, group: null, created_at: daysAgo(21), updated_at: daysAgo(21) },
]

// ── Funds ─────────────────────────────────────────────────────────────────────
export const DEMO_FUNDS: Fund[] = [
  { id: 1, name: 'Building Fund',      purpose: 'New sanctuary construction', target_amount: 5000000, currency_iso: 'PHP', active: true,  notes: null, total_contributions: 1250000, total_withdrawals: 80000,  current_balance: 1170000, transactions_count: 24, created_at: daysAgo(400) },
  { id: 2, name: 'Missions Fund',      purpose: 'Local and foreign missions',  target_amount: 500000,  currency_iso: 'PHP', active: true,  notes: null, total_contributions: 320000,  total_withdrawals: 145000, current_balance: 175000,  transactions_count: 18, created_at: daysAgo(300) },
  { id: 3, name: 'Emergency Relief',   purpose: 'Typhoon and disaster aid',    target_amount: null,    currency_iso: 'PHP', active: true,  notes: null, total_contributions: 98000,   total_withdrawals: 98000,  current_balance: 0,       transactions_count: 12, created_at: daysAgo(200) },
]

// ── Budgets ───────────────────────────────────────────────────────────────────
export const DEMO_BUDGETS: Budget[] = [
  { id: 1, name: 'Monthly Operations',  department: 'Administration', period: '2026-07', allocated_amount: 120000, currency_iso: 'PHP', notes: null, spent_amount: 87500,  remaining_amount: 32500,  expenses_count: 14, created_at: daysAgo(60) },
  { id: 2, name: 'Youth Events Q3',     department: 'Youth',          period: '2026-Q3', allocated_amount: 50000,  currency_iso: 'PHP', notes: null, spent_amount: 22000,  remaining_amount: 28000,  expenses_count: 5,  created_at: daysAgo(30) },
  { id: 3, name: 'Outreach Programs',   department: 'Outreach',       period: '2026-07', allocated_amount: 30000,  currency_iso: 'PHP', notes: null, spent_amount: 11200,  remaining_amount: 18800,  expenses_count: 3,  created_at: daysAgo(25) },
]

// ── Dashboard Stats ───────────────────────────────────────────────────────────
export const DEMO_DASHBOARD: DashboardStats = {
  total_members: DEMO_MEMBERS.length,
  total_groups: DEMO_GROUPS.length,
  total_events: DEMO_EVENTS.length,
  giving_totals: { PHP: 187300 },
  by_status: { visitor: 3, attendee: 5, member: 12 },
  by_growth_stage: { new: 4, connected: 4, growing: 5, serving: 4, leader_ready: 3 },
  recent_members: DEMO_MEMBERS.slice(-5).reverse(),
  monthly_transitions: (() => {
    const t: Record<string, number> = {}
    for (let i = 11; i >= 0; i--) {
      const d = new Date(NOW)
      d.setMonth(d.getMonth() - i)
      t[`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`] = Math.floor(Math.random() * 4) + 1
    }
    return t
  })(),
  active_prayer_requests: 4,
  answered_prayer_requests: 1,
  closed_prayer_requests: 0,
}

// ── Service Assignments ───────────────────────────────────────────────────────
export const DEMO_ASSIGNMENTS: ServiceAssignment[] = [
  { id: 1, event_id: 1, ministry_id: 1, member_id: 2,  role: 'Worship Leader',  status: 'confirmed', notes: null, member: { id: 2,  name: 'Ben Santos',       phone: DEMO_MEMBERS[1].phone }, event: { id: 1, name: 'Sunday Worship Service', date: daysAgo(7)  }, ministry: { id: 1, name: 'Worship Ministry' },      created_at: daysAgo(10) },
  { id: 2, event_id: 1, ministry_id: 8, member_id: 5,  role: 'Usher',           status: 'confirmed', notes: null, member: { id: 5,  name: 'Elena Bautista',   phone: DEMO_MEMBERS[4].phone }, event: { id: 1, name: 'Sunday Worship Service', date: daysAgo(7)  }, ministry: { id: 8, name: 'Ushers & Hospitality' }, created_at: daysAgo(10) },
  { id: 3, event_id: 3, ministry_id: 1, member_id: 12, role: 'Sound Engineer',  status: 'assigned',  notes: null, member: { id: 12, name: 'Leo Aquino',        phone: DEMO_MEMBERS[11].phone }, event: { id: 3, name: 'Sunday Worship Service', date: daysAgo(14) }, ministry: { id: 1, name: 'Worship Ministry' },      created_at: daysAgo(16) },
  { id: 4, event_id: 5, ministry_id: 7, member_id: 17, role: 'Youth Facilitator', status: 'confirmed', notes: null, member: { id: 17, name: 'Queen Soriano', phone: DEMO_MEMBERS[16].phone }, event: { id: 5, name: 'Youth Encounter',       date: daysAgo(21) }, ministry: { id: 7, name: 'Youth Ministry' },        created_at: daysAgo(24) },
]

// ── Notifications ─────────────────────────────────────────────────────────────
export const DEMO_NOTIFICATIONS: NotificationSummary = {
  unread_count: 2,
  notifications: [
    { id: 1, type: 'giving_record',   title: 'New giving record pending',      body: 'Leo Aquino submitted a pledge for approval.', data: null, read_at: null,           created_at: daysAgo(1) },
    { id: 2, type: 'prayer_request',  title: 'New prayer request',             body: 'A new prayer request was submitted anonymously.', data: null, read_at: null,       created_at: daysAgo(2) },
    { id: 3, type: 'member_growth',   title: 'Growth stage updated',           body: 'Ben Santos moved to Serving stage.', data: null, read_at: daysAgo(3),              created_at: daysAgo(3) },
  ],
}

// ── Finance Report ────────────────────────────────────────────────────────────
export const DEMO_FINANCE_REPORT: FinanceReport = {
  period: { from: monthsAgo(12), to: iso(NOW) },
  default_currency: 'PHP',
  giving_by_type: [
    { type: 'tithe',    currency_iso: 'PHP', total: 124500 },
    { type: 'offering', currency_iso: 'PHP', total: 38200 },
    { type: 'pledge',   currency_iso: 'PHP', total: 18000 },
    { type: 'donation', currency_iso: 'PHP', total: 6600 },
  ],
  funds: DEMO_FUNDS.map(f => ({ id: f.id, name: f.name, purpose: f.purpose, currency_iso: f.currency_iso, contributions: f.total_contributions, withdrawals: f.total_withdrawals, balance: f.current_balance })),
  budgets: DEMO_BUDGETS.map(b => ({ id: b.id, name: b.name, department: b.department, period: b.period, allocated: b.allocated_amount, spent: b.spent_amount, remaining: b.remaining_amount })),
  expenses_by_category: [
    { category: 'Utilities',    currency_iso: 'PHP', total: 28000 },
    { category: 'Supplies',     currency_iso: 'PHP', total: 14500 },
    { category: 'Events',       currency_iso: 'PHP', total: 22000 },
    { category: 'Maintenance',  currency_iso: 'PHP', total: 9200 },
    { category: null,           currency_iso: 'PHP', total: 3000 },
  ],
  monthly_trend: (() => {
    const t: Record<string, { income: number; expenses: number }> = {}
    for (let i = 11; i >= 0; i--) {
      const d = new Date(NOW)
      d.setMonth(d.getMonth() - i)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      t[key] = { income: 80000 + Math.floor(Math.random() * 40000), expenses: 50000 + Math.floor(Math.random() * 30000) }
    }
    return t
  })(),
}

// ── Pastoral Analytics ────────────────────────────────────────────────────────
export const DEMO_PASTORAL: PastoralAnalytics = {
  growth_funnel: { new: 4, connected: 4, growing: 5, serving: 4, leader_ready: 3 },
  by_status: { visitor: 3, attendee: 5, member: 12 },
  care_gaps: [DEMO_MEMBERS[9], DEMO_MEMBERS[13]].map(m => ({ id: m.id, name: m.name, phone: m.phone, status: m.status, growth_stage: m.growth_stage, group: m.group, leader: m.leader })),
  care_gaps_count: 2,
  leader_multiplication: [
    { id: 1, name: 'Ana Reyes',   church_role: 'Cell Leader', disciples_count: 4 },
    { id: 4, name: 'Dan Cruz',    church_role: 'Cell Leader', disciples_count: 3 },
    { id: 7, name: 'Grace Villanueva', church_role: 'Cell Leader', disciples_count: 3 },
  ],
  attendance_trend: DEMO_EVENTS.filter(e => e.type === 'worship').map(e => ({ id: e.id, name: e.name, date: e.date, attendees_count: e.attendees_count })),
  monthly_transitions: DEMO_DASHBOARD.monthly_transitions,
  service_assignments: { pending: 1, confirmed: 3 },
}

// ── Monitoring / Discipleship ─────────────────────────────────────────────────
export const DEMO_MONITORING: MonitoringData = {
  lessons: {
    follow_up: [
      { id: 1, name: 'Assurance of Salvation', track: 'follow_up', sort_order: 1 },
      { id: 2, name: 'Baptism in Water',        track: 'follow_up', sort_order: 2 },
      { id: 3, name: 'Holy Spirit Baptism',     track: 'follow_up', sort_order: 3 },
    ],
    nlj: [
      { id: 4, name: 'NLJ 1 — Foundation',  track: 'nlj', sort_order: 1 },
      { id: 5, name: 'NLJ 2 — Growth',       track: 'nlj', sort_order: 2 },
    ],
  },
  members: DEMO_MEMBERS.map(m => ({
    id: m.id, name: m.name, phone: m.phone, status: m.status, growth_stage: m.growth_stage,
    church_role: m.church_role, evangelism_date: m.evangelism_date,
    group: m.group ? { id: m.group.id, name: m.group.name } : null,
    leader: m.leader,
    completed_lessons: m.id % 3 === 0 ? [1, 2] : m.id % 2 === 0 ? [1] : [],
    ministries: [],
  })),
}

export const DEMO_LIFE_GROUP: LifeGroupReport = {
  tiers: {
    functional: DEMO_MEMBERS.filter(m => ['serving', 'leader_ready'].includes(m.growth_stage)).map(m => ({ ...m, group: m.group ? { id: m.group.id, name: m.group.name } : null, leader: m.leader })),
    feasible:   DEMO_MEMBERS.filter(m => m.growth_stage === 'growing').map(m => ({ ...m, group: m.group ? { id: m.group.id, name: m.group.name } : null, leader: m.leader })),
    foundational: DEMO_MEMBERS.filter(m => ['new', 'connected'].includes(m.growth_stage)).map(m => ({ ...m, group: m.group ? { id: m.group.id, name: m.group.name } : null, leader: m.leader })),
  },
  totals: { functional: 7, feasible: 5, foundational: 8, total: 20 },
}

export const DEMO_KENOSIS: KenosisEnrollment = {
  tracks: [
    { id: 1, name: 'kenosis_1', label: 'Kenosis I',  sort_order: 1 },
    { id: 2, name: 'kenosis_2', label: 'Kenosis II', sort_order: 2 },
  ],
  members: DEMO_MEMBERS.filter(m => m.growth_stage === 'leader_ready' || m.growth_stage === 'serving').map(m => ({
    id: m.id, name: m.name, status: m.status, growth_stage: m.growth_stage, church_role: m.church_role,
    group: m.group ? { id: m.group.id, name: m.group.name } : null, leader: m.leader,
    enrolled_tracks: { '1': m.id % 2 === 0 ? daysAgo(30) : null, '2': null },
  })),
}

// ── My Profile ────────────────────────────────────────────────────────────────
export const DEMO_MY_PROFILE: MyProfile = {
  member: { id: 1, name: 'Ana Reyes', phone: '+63 912 111 0001', email: 'ana.reyes@demo.com', status: 'member', growth_stage: 'leader_ready', church_role: 'Cell Leader', evangelism_date: daysAgo(730), notes: null, group: { id: 1, name: 'Alpha Life Group' }, leader: null, household: { id: 1, name: 'Reyes Household' } },
  growth_logs: [
    { id: 1, old_stage: null,      new_stage: 'new',          notes: null,             created_at: daysAgo(730) },
    { id: 2, old_stage: 'new',     new_stage: 'connected',    notes: null,             created_at: daysAgo(600) },
    { id: 3, old_stage: 'connected', new_stage: 'growing',    notes: 'Completed NLJ', created_at: daysAgo(450) },
    { id: 4, old_stage: 'growing', new_stage: 'serving',      notes: null,             created_at: daysAgo(300) },
    { id: 5, old_stage: 'serving', new_stage: 'leader_ready', notes: 'Kenosis grad',  created_at: daysAgo(90) },
  ],
  recent_events: DEMO_EVENTS.slice(0, 4).map(e => ({ id: e.id, name: e.name, date: e.date, type: e.type })),
  giving_records: DEMO_GIVING.filter(g => g.member_id === 1).map(g => ({ id: g.id, type: g.type, amount: g.amount, currency_iso: g.currency_iso, given_at: g.given_at })),
  completed_lessons: [1, 2, 3, 4],
  service_assignments: [{ id: 1, role: 'Worship Leader', status: 'confirmed', event: { id: 1, name: 'Sunday Worship Service', date: daysAgo(7) }, ministry: { id: 1, name: 'Worship Ministry' } }],
}

// ── Absent Members Report ─────────────────────────────────────────────────────
export const DEMO_ABSENT: AbsentMembersReport = {
  events_checked: DEMO_EVENTS.slice(0, 3).map(e => ({ id: e.id, name: e.name, date: e.date, type: e.type })),
  members: [DEMO_MEMBERS[9], DEMO_MEMBERS[13], DEMO_MEMBERS[19]].map(m => ({
    id: m.id, name: m.name, status: m.status, growth_stage: m.growth_stage,
    group: m.group, leader: m.leader,
  })),
}
