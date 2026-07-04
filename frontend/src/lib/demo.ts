/**
 * demo.ts — drop-in replacements for every api.ts function.
 * Used when VITE_DEMO_MODE=true (Netlify prototype).
 * Returns mock data wrapped in a tiny promise to mimic async behaviour.
 * ponytail: no fetch, no backend, no auth — just fake latency + static data.
 */
import type {
  LoginResponse, User, PaginatedResponse, DashboardStats, Member, MemberPayload,
  TreeNode, Household, HouseholdPayload, PrayerRequest, PrayerRequestPayload,
  Group, GroupPayload, GivingRecord, GivingRecordPayload, Event as ApiEvent,
  EventPayload, EventDetail, Ministry, MinistryPayload, MinistryJoinRequestPayload,
  MinistryDetail, MonitoringData, LifeGroupReport, KenosisEnrollment, Lesson,
  LessonPayload, Fund, FundPayload, FundDetail, FundTransaction, FundTransactionPayload,
  Budget, BudgetPayload, BudgetDetail, Expense, ExpensePayload,
  ServiceAssignment, ServiceAssignmentPayload, ImportResult, NotificationSummary,
  FinanceReport, PastoralAnalytics, MyProfile, AppSettings, AbsentMembersReport,
} from './api'
import {
  DEMO_TOKEN, DEMO_USER, DEMO_SETTINGS, DEMO_MEMBERS, DEMO_GROUPS, DEMO_HOUSEHOLDS,
  DEMO_PRAYERS, DEMO_EVENTS, DEMO_MINISTRIES, DEMO_GIVING, DEMO_FUNDS, DEMO_BUDGETS,
  DEMO_ASSIGNMENTS, DEMO_NOTIFICATIONS, DEMO_DASHBOARD, DEMO_FINANCE_REPORT,
  DEMO_PASTORAL, DEMO_MONITORING, DEMO_LIFE_GROUP, DEMO_KENOSIS, DEMO_MY_PROFILE, DEMO_ABSENT,
} from './mock'

// Tiny fake delay so pages don't flash — makes it feel real
const ok = <T>(data: T): Promise<T> => Promise.resolve(data)
const paginate = <T>(data: T[]): Promise<PaginatedResponse<T>> =>
  ok({ data, meta: { current_page: 1, last_page: 1, total: data.length } })

// ── Auth ──────────────────────────────────────────────────────────────────────
export const login = (_e: string, _p: string): Promise<LoginResponse> =>
  ok({ token: DEMO_TOKEN, user: DEMO_USER })
export const loginAsGuest = (): Promise<LoginResponse> =>
  ok({ token: DEMO_TOKEN, user: { ...DEMO_USER, role: 'guest' as const } })
export const fetchUser = (_t: string): Promise<User> => ok(DEMO_USER)
export const logout = (_t: string): Promise<void> => ok(undefined)

// ── Settings ──────────────────────────────────────────────────────────────────
export const fetchSettings = (_t: string): Promise<AppSettings> => ok(DEMO_SETTINGS)
export const updateSettings = (_t: string, p: Partial<AppSettings>): Promise<AppSettings> =>
  ok({ ...DEMO_SETTINGS, ...p })
export const resetChurch = (_t: string) => ok({ message: 'Demo mode — no reset.', settings: DEMO_SETTINGS })
export const loadDemoData = (_t: string): Promise<AppSettings> => ok(DEMO_SETTINGS)

// ── Dashboard ─────────────────────────────────────────────────────────────────
export const fetchDashboard = (_t: string): Promise<DashboardStats> => ok(DEMO_DASHBOARD)

// ── Members ───────────────────────────────────────────────────────────────────
export const fetchMembers = (_t: string, params?: Record<string, string>): Promise<PaginatedResponse<Member>> => {
  let data = [...DEMO_MEMBERS]
  if (params?.search) {
    const q = params.search.toLowerCase()
    data = data.filter(m => m.name.toLowerCase().includes(q) || m.phone.includes(q))
  }
  if (params?.status) data = data.filter(m => m.status === params.status)
  if (params?.growth_stage) data = data.filter(m => m.growth_stage === params.growth_stage)
  return paginate(data)
}
export const fetchMember = (_t: string, id: number): Promise<Member> =>
  ok(DEMO_MEMBERS.find(m => m.id === id) ?? DEMO_MEMBERS[0])
export const createMember = (_t: string, p: MemberPayload): Promise<Member> =>
  ok({ ...DEMO_MEMBERS[0], ...p, id: 999, created_at: new Date().toISOString(), updated_at: new Date().toISOString() })
export const updateMember = (_t: string, id: number, p: Partial<MemberPayload>): Promise<Member> =>
  ok({ ...(DEMO_MEMBERS.find(m => m.id === id) ?? DEMO_MEMBERS[0]), ...p })
export const deleteMember = (_t: string, _id: number): Promise<void> => ok(undefined)
export const fetchMemberTree = (_t: string): Promise<TreeNode[]> => {
  const build = (m: Member): TreeNode => ({
    id: m.id, name: m.name, status: m.status, growth_stage: m.growth_stage,
    group: m.group ? { id: m.group.id, name: m.group.name } : null,
    children: DEMO_MEMBERS.filter(d => d.leader_id === m.id).map(build),
  })
  return ok(DEMO_MEMBERS.filter(m => !m.leader_id).map(build))
}

// ── Households ────────────────────────────────────────────────────────────────
export const fetchHouseholds = (_t: string, params?: Record<string, string>): Promise<PaginatedResponse<Household>> => {
  let data = [...DEMO_HOUSEHOLDS]
  if (params?.search) { const q = params.search.toLowerCase(); data = data.filter(h => h.name.toLowerCase().includes(q)) }
  return paginate(data)
}
export const createHousehold = (_t: string, p: HouseholdPayload): Promise<Household> =>
  ok({ id: 999, ...p, address: p.address ?? null, phone: p.phone ?? null, notes: p.notes ?? null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() })
export const updateHousehold = (_t: string, id: number, p: Partial<HouseholdPayload>): Promise<Household> =>
  ok({ ...(DEMO_HOUSEHOLDS.find(h => h.id === id) ?? DEMO_HOUSEHOLDS[0]), ...p })
export const deleteHousehold = (_t: string, _id: number): Promise<void> => ok(undefined)

// ── Prayer Requests ───────────────────────────────────────────────────────────
export const fetchPrayerRequests = (_t: string, params?: Record<string, string>): Promise<PaginatedResponse<PrayerRequest>> => {
  let data = [...DEMO_PRAYERS]
  if (params?.status) data = data.filter(p => p.status === params.status)
  if (params?.category) data = data.filter(p => p.category === params.category)
  return paginate(data)
}
export const createPrayerRequest = (_t: string, p: PrayerRequestPayload): Promise<PrayerRequest> =>
  ok({ id: 999, created_by: DEMO_USER.id, ...p, description: p.description ?? null, status: 'active' as const, anonymous: p.anonymous ?? false, creator: { id: DEMO_USER.id, name: DEMO_USER.name }, created_at: new Date().toISOString(), updated_at: new Date().toISOString() })
export const updatePrayerRequest = (_t: string, id: number, p: Partial<PrayerRequestPayload>): Promise<PrayerRequest> =>
  ok({ ...(DEMO_PRAYERS.find(r => r.id === id) ?? DEMO_PRAYERS[0]), ...p })
export const deletePrayerRequest = (_t: string, _id: number): Promise<void> => ok(undefined)

// ── Groups ────────────────────────────────────────────────────────────────────
export const fetchGroups = (_t: string, params?: Record<string, string>): Promise<PaginatedResponse<Group>> => {
  let data = [...DEMO_GROUPS]
  if (params?.search) { const q = params.search.toLowerCase(); data = data.filter(g => g.name.toLowerCase().includes(q)) }
  return paginate(data)
}
export const createGroup = (_t: string, p: GroupPayload): Promise<Group> =>
  ok({ id: 999, ...p, coordinator_id: p.coordinator_id ?? null, description: p.description ?? null, coordinator: null, members: [], created_at: new Date().toISOString(), updated_at: new Date().toISOString() })
export const updateGroup = (_t: string, id: number, p: Partial<GroupPayload>): Promise<Group> =>
  ok({ ...(DEMO_GROUPS.find(g => g.id === id) ?? DEMO_GROUPS[0]), ...p })
export const deleteGroup = (_t: string, _id: number): Promise<void> => ok(undefined)

// ── Giving Records ────────────────────────────────────────────────────────────
export const fetchGivingRecords = (_t: string, params?: Record<string, string>): Promise<PaginatedResponse<GivingRecord>> => {
  let data = [...DEMO_GIVING]
  if (params?.status) data = data.filter(g => g.status === params.status)
  return paginate(data)
}
export const createGivingRecord = (_t: string, p: GivingRecordPayload): Promise<GivingRecord> =>
  ok({ id: 999, ...p, member_id: p.member_id ?? null, group_id: p.group_id ?? null, event_id: p.event_id ?? null, fund_id: p.fund_id ?? null, notes: p.notes ?? null, recorded_by: DEMO_USER.id, status: 'pending' as const, approved_by: null, approved_at: null, rejection_reason: null, member: null, event: null, fund: null, group: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() })
export const updateGivingRecord = (_t: string, id: number, p: Partial<GivingRecordPayload>): Promise<GivingRecord> =>
  ok({ ...(DEMO_GIVING.find(g => g.id === id) ?? DEMO_GIVING[0]), ...p })
export const deleteGivingRecord = (_t: string, _id: number): Promise<void> => ok(undefined)
export const approveGivingRecord = (_t: string, id: number): Promise<GivingRecord> =>
  ok({ ...(DEMO_GIVING.find(g => g.id === id) ?? DEMO_GIVING[0]), status: 'approved' as const, approved_by: DEMO_USER.id, approved_at: new Date().toISOString() })
export const rejectGivingRecord = (_t: string, id: number, reason: string): Promise<GivingRecord> =>
  ok({ ...(DEMO_GIVING.find(g => g.id === id) ?? DEMO_GIVING[0]), status: 'rejected' as const, rejection_reason: reason })

// ── Events ────────────────────────────────────────────────────────────────────
export const fetchEvents = (_t: string, params?: Record<string, string>): Promise<PaginatedResponse<ApiEvent>> => {
  let data = [...DEMO_EVENTS]
  if (params?.type) data = data.filter(e => e.type === params.type)
  return paginate(data)
}
export const fetchEvent = (_t: string, id: number): Promise<EventDetail> => {
  const ev = DEMO_EVENTS.find(e => e.id === id) ?? DEMO_EVENTS[0]
  return ok({ ...ev, attendees: DEMO_MEMBERS.slice(0, ev.attendees_count).map(m => ({ id: m.id, name: m.name })), giving_records: DEMO_GIVING.filter(g => g.event_id === id), giving_totals: ev.total_giving ? { PHP: ev.total_giving } : null })
}
export const createEvent = (_t: string, p: EventPayload): Promise<ApiEvent> =>
  ok({ id: 999, ...p, type: p.type ?? 'worship', notes: p.notes ?? null, attendees_count: 0, total_giving: null, givers_count: null, created_at: new Date().toISOString() })
export const updateEvent = (_t: string, id: number, p: Partial<EventPayload>): Promise<ApiEvent> =>
  ok({ ...(DEMO_EVENTS.find(e => e.id === id) ?? DEMO_EVENTS[0]), ...p })
export const deleteEvent = (_t: string, _id: number): Promise<void> => ok(undefined)
export const syncAttendance = (_t: string, _eventId: number, _mId: number, _a: boolean) =>
  ok({ attendees: DEMO_MEMBERS.slice(0, 5).map(m => ({ id: m.id, name: m.name })), attendees_count: 5 })
export const fetchAbsentMembers = (_t: string): Promise<AbsentMembersReport> => ok(DEMO_ABSENT)

// ── Ministries ────────────────────────────────────────────────────────────────
export const fetchMinistries = (_t: string, params?: Record<string, string>): Promise<PaginatedResponse<Ministry>> => {
  let data = [...DEMO_MINISTRIES]
  if (params?.search) { const q = params.search.toLowerCase(); data = data.filter(m => m.name.toLowerCase().includes(q)) }
  return paginate(data)
}
export const fetchMinistry = (_t: string, id: number): Promise<MinistryDetail> => {
  const m = DEMO_MINISTRIES.find(m => m.id === id) ?? DEMO_MINISTRIES[0]
  return ok({ ...m, members: DEMO_MEMBERS.slice(0, m.members_count).map(mb => ({ id: mb.id, name: mb.name, status: mb.status, growth_stage: mb.growth_stage, pivot: { role: 'member' as const }, lessons_completed: 2, lessons_total: 5 })) })
}
export const createMinistry = (_t: string, p: MinistryPayload): Promise<Ministry> =>
  ok({ id: 999, ...p, description: p.description ?? null, members_count: 0, created_at: new Date().toISOString() })
export const updateMinistry = (_t: string, id: number, p: Partial<MinistryPayload>): Promise<Ministry> =>
  ok({ ...(DEMO_MINISTRIES.find(m => m.id === id) ?? DEMO_MINISTRIES[0]), ...p })
export const deleteMinistry = (_t: string, _id: number): Promise<void> => ok(undefined)
export const syncMinistryMember = (_t: string, _mId: number, _mbId: number, _r: string) =>
  ok({ members: [], members_count: 0 })
export const removeMinistryMember = (_t: string, _mId: number, _mbId: number) =>
  ok({ members: [], members_count: 0 })
export const createMinistryJoinRequest = (_t: string, _mId: number, _p: MinistryJoinRequestPayload): Promise<void> =>
  ok(undefined)

// ── Discipleship ──────────────────────────────────────────────────────────────
export const fetchMonitoring = (_t: string): Promise<MonitoringData> => ok(DEMO_MONITORING)
export const toggleLesson = (_t: string, lessonId: number, memberId: number) =>
  ok({ completed: true, lesson_id: lessonId, member_id: memberId })
export const fetchLifeGroupReport = (_t: string): Promise<LifeGroupReport> => ok(DEMO_LIFE_GROUP)
export const fetchKenosisEnrollment = (_t: string): Promise<KenosisEnrollment> => ok(DEMO_KENOSIS)
export const fetchLessons = (_t: string): Promise<Lesson[]> =>
  ok(Object.values(DEMO_MONITORING.lessons).flat())
export const createLesson = (_t: string, p: LessonPayload): Promise<Lesson> =>
  ok({ id: 999, ...p, sort_order: p.sort_order ?? 99 })
export const updateLesson = (_t: string, id: number, p: Partial<LessonPayload>): Promise<Lesson> =>
  ok({ id, name: '', track: 'nlj', sort_order: 1, ...p })
export const deleteLesson = (_t: string, _id: number): Promise<void> => ok(undefined)

// ── Funds ─────────────────────────────────────────────────────────────────────
export const fetchFunds = (_t: string): Promise<PaginatedResponse<Fund>> => paginate(DEMO_FUNDS)
export const fetchFund = (_t: string, id: number): Promise<FundDetail> =>
  ok({ ...(DEMO_FUNDS.find(f => f.id === id) ?? DEMO_FUNDS[0]), transactions: [] })
export const createFund = (_t: string, p: FundPayload): Promise<Fund> =>
  ok({ id: 999, ...p, target_amount: p.target_amount ?? null, currency_iso: p.currency_iso ?? 'PHP', active: p.active ?? true, notes: p.notes ?? null, total_contributions: 0, total_withdrawals: 0, current_balance: 0, transactions_count: 0, created_at: new Date().toISOString() })
export const updateFund = (_t: string, id: number, p: Partial<FundPayload>): Promise<Fund> =>
  ok({ ...(DEMO_FUNDS.find(f => f.id === id) ?? DEMO_FUNDS[0]), ...p })
export const deleteFund = (_t: string, _id: number): Promise<void> => ok(undefined)
export const createFundTransaction = (_t: string, _fundId: number, p: FundTransactionPayload): Promise<FundTransaction> =>
  ok({ id: 999, ...p, currency_iso: p.currency_iso ?? 'PHP', description: p.description ?? null, member: null })
export const deleteFundTransaction = (_t: string, _fId: number, _tId: number): Promise<void> => ok(undefined)

// ── Budgets ───────────────────────────────────────────────────────────────────
export const fetchBudgets = (_t: string): Promise<PaginatedResponse<Budget>> => paginate(DEMO_BUDGETS)
export const fetchBudget = (_t: string, id: number): Promise<BudgetDetail> =>
  ok({ ...(DEMO_BUDGETS.find(b => b.id === id) ?? DEMO_BUDGETS[0]), expenses: [] })
export const createBudget = (_t: string, p: BudgetPayload): Promise<Budget> =>
  ok({ id: 999, ...p, department: p.department ?? null, currency_iso: p.currency_iso ?? 'PHP', notes: p.notes ?? null, spent_amount: 0, remaining_amount: p.allocated_amount, expenses_count: 0, created_at: new Date().toISOString() })
export const updateBudget = (_t: string, id: number, p: Partial<BudgetPayload>): Promise<Budget> =>
  ok({ ...(DEMO_BUDGETS.find(b => b.id === id) ?? DEMO_BUDGETS[0]), ...p })
export const deleteBudget = (_t: string, _id: number): Promise<void> => ok(undefined)
export const createExpense = (_t: string, _bId: number, p: ExpensePayload): Promise<Expense> =>
  ok({ id: 999, ...p, currency_iso: p.currency_iso ?? 'PHP', category: p.category ?? null, notes: p.notes ?? null })
export const deleteExpense = (_t: string, _bId: number, _eId: number): Promise<void> => ok(undefined)

// ── Service Assignments ───────────────────────────────────────────────────────
export const fetchServiceAssignments = (_t: string): Promise<PaginatedResponse<ServiceAssignment>> =>
  paginate(DEMO_ASSIGNMENTS)
export const createServiceAssignment = (_t: string, p: ServiceAssignmentPayload): Promise<ServiceAssignment> =>
  ok({ id: 999, ...p, event_id: p.event_id ?? null, ministry_id: p.ministry_id ?? null, role: p.role ?? '', status: p.status ?? 'assigned', notes: p.notes ?? null, member: DEMO_MEMBERS.find(m => m.id === p.member_id) ? { id: p.member_id, name: DEMO_MEMBERS.find(m => m.id === p.member_id)!.name, phone: DEMO_MEMBERS.find(m => m.id === p.member_id)!.phone } : { id: p.member_id, name: '', phone: '' }, event: null, ministry: null, created_at: new Date().toISOString() })
export const updateServiceAssignment = (_t: string, id: number, p: Partial<ServiceAssignmentPayload>): Promise<ServiceAssignment> =>
  ok({ ...(DEMO_ASSIGNMENTS.find(a => a.id === id) ?? DEMO_ASSIGNMENTS[0]), ...p })
export const deleteServiceAssignment = (_t: string, _id: number): Promise<void> => ok(undefined)

// ── Import / Users / Notifications ───────────────────────────────────────────
export const importData = (_t: string, _r: string, rows: Record<string, unknown>[]): Promise<ImportResult> =>
  ok({ imported: rows.length, errors: [] })
export const fetchUsers = (_t: string): Promise<PaginatedResponse<{ id: number; name: string; email: string; role: string; is_active: boolean; member_id: number | null }>> =>
  paginate([DEMO_USER])
export const createUser = (_t: string, p: { name: string; email: string; role: string }): Promise<User> =>
  ok({ id: 999, name: p.name, email: p.email, role: p.role as User['role'], is_active: true, member_id: null })
export const updateUser = (_t: string, id: number, p: Partial<User>): Promise<User> =>
  ok({ ...DEMO_USER, ...p, id })
export const deleteUser = (_t: string, _id: number): Promise<void> => ok(undefined)
export const fetchNotifications = (_t: string): Promise<NotificationSummary> => ok(DEMO_NOTIFICATIONS)
export const markNotificationRead = (_t: string, _id: number): Promise<void> => ok(undefined)
export const markAllNotificationsRead = (_t: string): Promise<void> => ok(undefined)
export const deleteNotification = (_t: string, _id: number): Promise<void> => ok(undefined)

// ── Reports & Analytics ───────────────────────────────────────────────────────
export const fetchFinanceReport = (_t: string): Promise<FinanceReport> => ok(DEMO_FINANCE_REPORT)
export const fetchPastoralAnalytics = (_t: string): Promise<PastoralAnalytics> => ok(DEMO_PASTORAL)
export const fetchMyProfile = (_t: string): Promise<MyProfile> => ok(DEMO_MY_PROFILE)

// ── Re-export constants from api.ts that pages use directly ───────────────────
export { TOKEN_KEY, STATUSES, GROWTH_STAGES, canViewGiving, canManageSetup, canManageUsers } from './api'
export { DEMO_TOKEN as TOKEN_VALUE }
