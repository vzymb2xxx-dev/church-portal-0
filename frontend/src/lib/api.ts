// ponytail: demo mode — when VITE_DEMO_MODE=true all functions return static mock data.
// No backend, no auth, no network. Everything still goes through the same typed signatures.
import * as _demo from './demo'
const IS_DEMO = import.meta.env.VITE_DEMO_MODE === 'true'
const d = _demo // alias so lines stay short

const API_BASE = import.meta.env.VITE_API_URL ?? ''

export type Role = 'super_admin' | 'head_pastor' | 'finance_staff' | 'leader' | 'member' | 'guest'

export function canViewGiving(user?: Pick<User, 'role'> | null): boolean {
  return !!user && ['super_admin', 'head_pastor', 'finance_staff'].includes(user.role)
}

export function canManageSetup(user?: Pick<User, 'role'> | null): boolean {
  return user?.role === 'super_admin'
}

export function canManageUsers(user?: Pick<User, 'role'> | null): boolean {
  return !!user && ['super_admin', 'head_pastor'].includes(user.role)
}

export interface User {
  id: number
  name: string
  email: string
  role: Role
  is_active: boolean
  member_id: number | null
}

export interface UserPayload {
  name: string
  email: string
  password?: string
  role: Role
  is_active?: boolean
  member_id?: number | null
}

export type PrayerCategory = 'health' | 'family' | 'financial' | 'spiritual' | 'work' | 'other'
export type PrayerStatus = 'active' | 'answered' | 'closed' | 'archived'
export type PrayerVisibility = 'church_members' | 'leaders_only'

export interface LoginResponse {
  token: string
  user: User
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: { current_page: number; last_page: number; total: number }
}

export interface GrowthLog {
  id: number
  member_id: number
  old_stage: Member['growth_stage'] | null
  new_stage: Member['growth_stage']
  notes: string | null
  changed_by: User | null
  created_at: string
  updated_at: string
}

export interface Member {
  id: number
  name: string
  phone: string
  email: string | null
  status: 'visitor' | 'attendee' | 'member'
  group_id: number | null
  leader_id: number | null
  household_id: number | null
  growth_stage: 'new' | 'connected' | 'growing' | 'serving' | 'leader_ready'
  church_role: string | null
  evangelism_date: string | null
  notes: string | null
  group: Group | null
  household: Household | null
  leader: Pick<Member, 'id' | 'name'> | null
  disciples: Pick<Member, 'id' | 'name'>[]
  growth_logs: GrowthLog[]
  latest_growth_log: GrowthLog | null
  attendance_summary?: {
    recent_count: number
    last_attended_at: string | null
  }
  recent_events?: Pick<Event, 'id' | 'name' | 'date' | 'type'>[]
  giving_summary?: {
    records_count: number
    latest_given_at: string | null
    totals_by_currency: Record<string, number>
  }
  created_at: string
  updated_at: string
}

export interface MemberPayload {
  name: string
  phone: string
  email?: string | null
  status: 'visitor' | 'attendee' | 'member'
  group_id?: number | null
  leader_id?: number | null
  household_id?: number | null
  growth_stage: 'new' | 'connected' | 'growing' | 'serving' | 'leader_ready'
  growth_stage_note?: string | null
  church_role?: string | null
  evangelism_date?: string | null
  notes?: string | null
}

export interface TreeNode {
  id: number
  name: string
  status: Member['status']
  growth_stage: Member['growth_stage']
  group: Pick<Group, 'id' | 'name'> | null
  children: TreeNode[]
}

export interface Household {
  id: number
  name: string
  address: string | null
  phone: string | null
  notes: string | null
  members?: Member[]
  members_count?: number
  created_at: string
  updated_at: string
}

export interface HouseholdPayload {
  name: string
  address?: string | null
  phone?: string | null
  notes?: string | null
  member_ids?: number[]
}

export interface PrayerRequest {
  id: number
  created_by: number | null
  title: string
  description: string | null
  category: PrayerCategory
  visibility: PrayerVisibility
  status: PrayerStatus
  anonymous: boolean
  creator: Pick<User, 'id' | 'name'> | null
  created_at: string
  updated_at: string
}

export interface PrayerRequestPayload {
  title: string
  description?: string | null
  category: PrayerCategory
  visibility: PrayerVisibility
  status?: PrayerStatus
  anonymous?: boolean
}

export interface Group {
  id: number
  name: string
  coordinator_id: number | null
  description: string | null
  coordinator: Member | null
  members: Member[]
  health?: {
    member_count: number
    leader_name: string | null
    recent_cell_attendance_count: number
    growth_stage_mix: Record<Member['growth_stage'], number>
  }
  created_at: string
  updated_at: string
}

export interface GroupPayload {
  name: string
  coordinator_id?: number | null
  description?: string | null
}

export type GivingStatus = 'pending' | 'approved' | 'rejected'

export interface GivingRecord {
  id: number
  member_id: number | null
  group_id: number | null
  event_id: number | null
  fund_id: number | null
  type: 'tithe' | 'offering' | 'pledge' | 'donation' | 'others'
  amount: number
  // ponytail: currency_iso stamps the ISO code the amount was entered in.
  // Amounts are stored as-entered (no server-side conversion) — this is ground truth.
  currency_iso: string
  given_at: string
  notes: string | null
  recorded_by: number | null
  status: GivingStatus
  approved_by: number | null
  approved_at: string | null
  rejection_reason: string | null
  member: Pick<Member, 'id' | 'name'> | null
  event: Pick<Event, 'id' | 'name' | 'date'> | null
  fund: Pick<Fund, 'id' | 'name'> | null
  group: Pick<Group, 'id' | 'name'> | null
  created_at: string
  updated_at: string
}

export interface GivingRecordPayload {
  member_id?: number | null
  group_id?: number | null
  event_id?: number | null
  fund_id?: number | null
  type: 'tithe' | 'offering' | 'pledge' | 'donation' | 'others'
  amount: number
  currency_iso: string
  given_at: string
  notes?: string | null
  status?: GivingStatus
}

export interface Event {
  id: number
  name: string
  date: string
  type: 'worship' | 'cell_group' | 'encounter' | 'outreach' | 'retreat' | 'prayer' | 'seminar' | 'other'
  notes: string | null
  attendees_count: number
  total_giving: number | null
  givers_count: number | null
  created_at: string
}

export interface EventPayload {
  name: string
  date: string
  type?: Event['type']
  notes?: string | null
}

export interface EventDetail extends Event {
  attendees: Pick<Member, 'id' | 'name'>[]
  giving_records: GivingRecord[]
  giving_totals: Record<string, number> | null
}

export type MinistryRole = 'leader' | 'assistant' | 'member'

export interface Ministry {
  id: number
  name: string
  description: string | null
  members_count: number
  created_at: string
}

export interface MinistryPayload {
  name: string
  description?: string | null
}

export interface MinistryJoinRequestPayload {
  requester_name: string
  email?: string | null
  phone?: string | null
  message?: string | null
}

export interface MinistryMember {
  id: number
  name: string
  status: Member['status']
  growth_stage: Member['growth_stage']
  pivot: { role: MinistryRole }
  lessons_completed: number
  lessons_total: number
}

export interface MinistryDetail extends Ministry {
  members: MinistryMember[]
}

export interface DashboardStats {
  total_members: number
  total_groups: number
  total_events: number
  giving_totals?: Record<string, number>
  by_status: Record<string, number>
  by_growth_stage: Record<string, number>
  recent_members: Member[]
  monthly_transitions: Record<string, number>
  active_prayer_requests?: number
  answered_prayer_requests?: number
  closed_prayer_requests?: number
}

export interface AbsentMembersReport {
  events_checked: Pick<Event, 'id' | 'name' | 'date' | 'type'>[]
  members: Array<Pick<Member, 'id' | 'name' | 'status' | 'growth_stage'> & {
    group: Pick<Group, 'id' | 'name'> | null
    leader: Pick<Member, 'id' | 'name'> | null
  }>
}

function headers(token?: string): Record<string, string> {
  const h: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  }
  if (token) h.Authorization = `Bearer ${token}`
  return h
}

async function request<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, opts)
  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    const error = new Error(data.message ?? 'Request failed')
    if (data.errors) {
      try { error.message = JSON.stringify(data) } catch { /* keep original message */ }
    }
    throw error
  }
  return response.json()
}

// Auth
export async function login(email: string, password: string): Promise<LoginResponse> {
  if (IS_DEMO) return d.login(email, password)
  return request<LoginResponse>('/api/login', {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ email, password }),
  })
}

export async function loginAsGuest(): Promise<LoginResponse> {
  if (IS_DEMO) return d.loginAsGuest()
  return request<LoginResponse>('/api/login/guest', {
    method: 'POST',
    headers: headers(),
  })
}

export async function fetchUser(token: string): Promise<User> {
  if (IS_DEMO) return d.fetchUser(token)
  return request<User>('/api/user', { headers: headers(token) })
}

export async function logout(token: string): Promise<void> {
  if (IS_DEMO) return d.logout(token)
  await fetch(`${API_BASE}/api/logout`, {
    method: 'POST',
    headers: headers(token),
  })
}

// Users
export async function fetchUsers(
  token: string,
  params?: Record<string, string>,
  signal?: AbortSignal,
): Promise<PaginatedResponse<User>> {
  if (IS_DEMO) return d.fetchUsers(token) as unknown as PaginatedResponse<User>
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<PaginatedResponse<User>>(`/api/users${qs}`, { headers: headers(token), signal })
}

export async function createUser(token: string, payload: UserPayload): Promise<User> {
  if (IS_DEMO) return d.createUser(token, payload)
  return request<User>('/api/users', {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function updateUser(token: string, id: number, payload: Partial<UserPayload>): Promise<User> {
  if (IS_DEMO) return d.updateUser(token, id, payload)
  return request<User>(`/api/users/${id}`, {
    method: 'PUT',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function deleteUser(token: string, id: number): Promise<void> {
  if (IS_DEMO) return d.deleteUser(token, id)
  await request<{ message: string }>(`/api/users/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

// Dashboard
export async function fetchDashboard(token: string): Promise<DashboardStats> {
  if (IS_DEMO) return d.fetchDashboard(token)
  return request<DashboardStats>('/api/dashboard', { headers: headers(token) })
}

// Members
export async function fetchMembers(token: string, params?: Record<string, string>, signal?: AbortSignal): Promise<PaginatedResponse<Member>> {
  if (IS_DEMO) return d.fetchMembers(token, params)
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<PaginatedResponse<Member>>(`/api/members${qs}`, { headers: headers(token), signal })
}

export async function fetchMember(token: string, id: number): Promise<Member> {
  if (IS_DEMO) return d.fetchMember(token, id)
  return request<Member>(`/api/members/${id}`, { headers: headers(token) })
}

export async function createMember(token: string, payload: MemberPayload): Promise<Member> {
  if (IS_DEMO) return d.createMember(token, payload)
  return request<Member>('/api/members', {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function updateMember(token: string, id: number, payload: Partial<MemberPayload>): Promise<Member> {
  if (IS_DEMO) return d.updateMember(token, id, payload)
  return request<Member>(`/api/members/${id}`, {
    method: 'PUT',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function deleteMember(token: string, id: number): Promise<void> {
  if (IS_DEMO) return d.deleteMember(token, id)
  await request<{ message: string }>(`/api/members/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

export async function fetchMemberTree(token: string): Promise<TreeNode[]> {
  if (IS_DEMO) return d.fetchMemberTree(token)
  return request<TreeNode[]>('/api/members/tree', { headers: headers(token) })
}

// Households
export async function fetchHouseholds(token: string, params?: Record<string, string>, signal?: AbortSignal): Promise<PaginatedResponse<Household>> {
  if (IS_DEMO) return d.fetchHouseholds(token, params)
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<PaginatedResponse<Household>>(`/api/households${qs}`, { headers: headers(token), signal })
}

export async function createHousehold(token: string, payload: HouseholdPayload): Promise<Household> {
  if (IS_DEMO) return d.createHousehold(token, payload)
  return request<Household>('/api/households', {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function updateHousehold(token: string, id: number, payload: Partial<HouseholdPayload>): Promise<Household> {
  if (IS_DEMO) return d.updateHousehold(token, id, payload)
  return request<Household>(`/api/households/${id}`, {
    method: 'PUT',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function deleteHousehold(token: string, id: number): Promise<void> {
  if (IS_DEMO) return d.deleteHousehold(token, id)
  await request<{ message: string }>(`/api/households/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

// Prayer requests
export async function fetchPrayerRequests(token: string, params?: Record<string, string>, signal?: AbortSignal): Promise<PaginatedResponse<PrayerRequest>> {
  if (IS_DEMO) return d.fetchPrayerRequests(token, params)
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<PaginatedResponse<PrayerRequest>>(`/api/prayer-requests${qs}`, { headers: headers(token), signal })
}

export async function createPrayerRequest(token: string, payload: PrayerRequestPayload): Promise<PrayerRequest> {
  if (IS_DEMO) return d.createPrayerRequest(token, payload)
  return request<PrayerRequest>('/api/prayer-requests', {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function updatePrayerRequest(token: string, id: number, payload: Partial<PrayerRequestPayload>): Promise<PrayerRequest> {
  if (IS_DEMO) return d.updatePrayerRequest(token, id, payload)
  return request<PrayerRequest>(`/api/prayer-requests/${id}`, {
    method: 'PUT',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function deletePrayerRequest(token: string, id: number): Promise<void> {
  if (IS_DEMO) return d.deletePrayerRequest(token, id)
  await request<{ message: string }>(`/api/prayer-requests/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

// Groups
export async function fetchGroups(token: string, params?: Record<string, string>, signal?: AbortSignal): Promise<PaginatedResponse<Group>> {
  if (IS_DEMO) return d.fetchGroups(token, params)
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<PaginatedResponse<Group>>(`/api/groups${qs}`, { headers: headers(token), signal })
}

export async function createGroup(token: string, payload: GroupPayload): Promise<Group> {
  if (IS_DEMO) return d.createGroup(token, payload)
  return request<Group>('/api/groups', {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function updateGroup(token: string, id: number, payload: Partial<GroupPayload>): Promise<Group> {
  if (IS_DEMO) return d.updateGroup(token, id, payload)
  return request<Group>(`/api/groups/${id}`, {
    method: 'PUT',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function deleteGroup(token: string, id: number): Promise<void> {
  if (IS_DEMO) return d.deleteGroup(token, id)
  await request<{ message: string }>(`/api/groups/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

// Giving records
export async function fetchGivingRecords(token: string, params?: Record<string, string>, signal?: AbortSignal): Promise<PaginatedResponse<GivingRecord>> {
  if (IS_DEMO) return d.fetchGivingRecords(token, params)
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<PaginatedResponse<GivingRecord>>(`/api/giving-records${qs}`, { headers: headers(token), signal })
}

export async function createGivingRecord(token: string, payload: GivingRecordPayload): Promise<GivingRecord> {
  if (IS_DEMO) return d.createGivingRecord(token, payload)
  return request<GivingRecord>('/api/giving-records', {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function updateGivingRecord(token: string, id: number, payload: Partial<GivingRecordPayload>): Promise<GivingRecord> {
  if (IS_DEMO) return d.updateGivingRecord(token, id, payload)
  return request<GivingRecord>(`/api/giving-records/${id}`, {
    method: 'PUT',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function deleteGivingRecord(token: string, id: number): Promise<void> {
  if (IS_DEMO) return d.deleteGivingRecord(token, id)
  await request<{ message: string }>(`/api/giving-records/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

export async function approveGivingRecord(token: string, id: number): Promise<GivingRecord> {
  if (IS_DEMO) return d.approveGivingRecord(token, id)
  return request<GivingRecord>(`/api/giving-records/${id}/approve`, {
    method: 'PATCH',
    headers: headers(token),
  })
}

export async function rejectGivingRecord(token: string, id: number, reason: string): Promise<GivingRecord> {
  if (IS_DEMO) return d.rejectGivingRecord(token, id, reason)
  return request<GivingRecord>(`/api/giving-records/${id}/reject`, {
    method: 'PATCH',
    headers: headers(token),
    body: JSON.stringify({ rejection_reason: reason }),
  })
}

// Events
export async function fetchEvents(token: string, params?: Record<string, string>, signal?: AbortSignal): Promise<PaginatedResponse<Event>> {
  if (IS_DEMO) return d.fetchEvents(token, params)
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<PaginatedResponse<Event>>(`/api/events${qs}`, { headers: headers(token), signal })
}

export async function fetchEvent(token: string, id: number): Promise<EventDetail> {
  if (IS_DEMO) return d.fetchEvent(token, id)
  return request<EventDetail>(`/api/events/${id}`, { headers: headers(token) })
}

export async function createEvent(token: string, payload: EventPayload): Promise<Event> {
  if (IS_DEMO) return d.createEvent(token, payload)
  return request<Event>('/api/events', {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function updateEvent(token: string, id: number, payload: Partial<EventPayload>): Promise<Event> {
  if (IS_DEMO) return d.updateEvent(token, id, payload)
  return request<Event>(`/api/events/${id}`, {
    method: 'PUT',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function deleteEvent(token: string, id: number): Promise<void> {
  if (IS_DEMO) return d.deleteEvent(token, id)
  await request<{ message: string }>(`/api/events/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

export async function syncAttendance(token: string, eventId: number, memberId: number, attending: boolean): Promise<{ attendees: Pick<Member, 'id' | 'name'>[]; attendees_count: number }> {
  if (IS_DEMO) return d.syncAttendance(token, eventId, memberId, attending)
  return request<{ attendees: Pick<Member, 'id' | 'name'>[]; attendees_count: number }>(`/api/events/${eventId}/attendance`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({ member_id: memberId, attending }),
  })
}

export async function fetchAbsentMembers(token: string, params?: Record<string, string>): Promise<AbsentMembersReport> {
  if (IS_DEMO) return d.fetchAbsentMembers(token)
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<AbsentMembersReport>(`/api/attendance/absent-members${qs}`, { headers: headers(token) })
}

// Ministries
export async function fetchMinistries(token: string, params?: Record<string, string>, signal?: AbortSignal): Promise<PaginatedResponse<Ministry>> {
  if (IS_DEMO) return d.fetchMinistries(token, params)
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<PaginatedResponse<Ministry>>(`/api/ministries${qs}`, { headers: headers(token), signal })
}

export async function fetchMinistry(token: string, id: number): Promise<MinistryDetail> {
  if (IS_DEMO) return d.fetchMinistry(token, id)
  return request<MinistryDetail>(`/api/ministries/${id}`, { headers: headers(token) })
}

export async function createMinistry(token: string, payload: MinistryPayload): Promise<Ministry> {
  if (IS_DEMO) return d.createMinistry(token, payload)
  return request<Ministry>('/api/ministries', {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function updateMinistry(token: string, id: number, payload: Partial<MinistryPayload>): Promise<Ministry> {
  if (IS_DEMO) return d.updateMinistry(token, id, payload)
  return request<Ministry>(`/api/ministries/${id}`, {
    method: 'PUT',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function deleteMinistry(token: string, id: number): Promise<void> {
  if (IS_DEMO) return d.deleteMinistry(token, id)
  await request<{ message: string }>(`/api/ministries/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

export async function syncMinistryMember(token: string, ministryId: number, memberId: number, role: MinistryRole): Promise<{ members: MinistryMember[]; members_count: number }> {
  if (IS_DEMO) return d.syncMinistryMember(token, ministryId, memberId, role)
  return request<{ members: MinistryMember[]; members_count: number }>(`/api/ministries/${ministryId}/members`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({ member_id: memberId, role }),
  })
}

export async function removeMinistryMember(token: string, ministryId: number, memberId: number): Promise<{ members: MinistryMember[]; members_count: number }> {
  if (IS_DEMO) return d.removeMinistryMember(token, ministryId, memberId)
  return request<{ members: MinistryMember[]; members_count: number }>(`/api/ministries/${ministryId}/members?member_id=${memberId}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

export async function createMinistryJoinRequest(token: string, ministryId: number, payload: MinistryJoinRequestPayload): Promise<void> {
  if (IS_DEMO) return d.createMinistryJoinRequest(token, ministryId, payload)
  await request<{ id: number }>(`/api/ministries/${ministryId}/join-requests`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

// Discipleship
export interface Lesson {
  id: number
  name: string
  track: 'follow_up' | 'nlj' | 'milestone' | 'kenosis'
  sort_order: number
}

export interface MonitoringMember {
  id: number
  name: string
  phone: string
  status: Member['status']
  growth_stage: Member['growth_stage']
  church_role: string | null
  evangelism_date: string | null
  group: Pick<Group, 'id' | 'name'> | null
  leader: Pick<Member, 'id' | 'name'> | null
  completed_lessons: number[]
  ministries: Array<{ id: number; name: string; role: string }>
}

export interface MonitoringData {
  lessons: Record<string, Lesson[]>
  members: MonitoringMember[]
}

export interface LifeGroupTierMember {
  id: number
  name: string
  phone: string
  status: Member['status']
  growth_stage: Member['growth_stage']
  church_role: string | null
  notes: string | null
  group: Pick<Group, 'id' | 'name'> | null
  leader: Pick<Member, 'id' | 'name'> | null
}

export interface LifeGroupReport {
  tiers: {
    functional: LifeGroupTierMember[]
    feasible: LifeGroupTierMember[]
    foundational: LifeGroupTierMember[]
  }
  totals: {
    functional: number
    feasible: number
    foundational: number
    total: number
  }
}

export async function fetchMonitoring(token: string, params?: Record<string, string>): Promise<MonitoringData> {
  if (IS_DEMO) return d.fetchMonitoring(token)
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<MonitoringData>(`/api/discipleship/monitoring${qs}`, { headers: headers(token) })
}

export async function toggleLesson(token: string, lessonId: number, memberId: number): Promise<{ completed: boolean; lesson_id: number; member_id: number }> {
  if (IS_DEMO) return d.toggleLesson(token, lessonId, memberId)
  return request<{ completed: boolean; lesson_id: number; member_id: number }>(`/api/discipleship/lessons/${lessonId}/toggle`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({ member_id: memberId }),
  })
}

export async function fetchLifeGroupReport(token: string, params?: Record<string, string>): Promise<LifeGroupReport> {
  if (IS_DEMO) return d.fetchLifeGroupReport(token)
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<LifeGroupReport>(`/api/discipleship/life-group-report${qs}`, { headers: headers(token) })
}

export interface LessonPayload {
  name: string
  track: Lesson['track']
  sort_order?: number
}

// Kenosis Leadership Training
export interface KenosisTrack {
  id: number
  name: string
  label: string
  sort_order: number
}

export interface KenosisMember {
  id: number
  name: string
  status: Member['status']
  growth_stage: Member['growth_stage']
  church_role: string | null
  group: Pick<Group, 'id' | 'name'> | null
  leader: Pick<Member, 'id' | 'name'> | null
  /** Maps lesson_id (as string key) → completed_at date string or null */
  enrolled_tracks: Record<string, string | null>
}

export interface KenosisEnrollment {
  tracks: KenosisTrack[]
  members: KenosisMember[]
}

export async function fetchKenosisEnrollment(token: string, params?: Record<string, string>): Promise<KenosisEnrollment> {
  if (IS_DEMO) return d.fetchKenosisEnrollment(token)
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<KenosisEnrollment>(`/api/discipleship/kenosis-enrollment${qs}`, { headers: headers(token) })
}

export async function fetchLessons(token: string): Promise<Lesson[]> {
  if (IS_DEMO) return d.fetchLessons(token)
  return request<Lesson[]>('/api/discipleship/lessons', { headers: headers(token) })
}

export async function createLesson(token: string, payload: LessonPayload): Promise<Lesson> {
  if (IS_DEMO) return d.createLesson(token, payload)
  return request<Lesson>('/api/discipleship/lessons', {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function updateLesson(token: string, id: number, payload: Partial<LessonPayload>): Promise<Lesson> {
  if (IS_DEMO) return d.updateLesson(token, id, payload)
  return request<Lesson>(`/api/discipleship/lessons/${id}`, {
    method: 'PUT',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function deleteLesson(token: string, id: number): Promise<void> {
  if (IS_DEMO) return d.deleteLesson(token, id)
  await request<{ message: string }>(`/api/discipleship/lessons/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

// Funds & Fund Transactions
export interface Fund {
  id: number
  name: string
  purpose: string
  target_amount: number | null
  currency_iso: string
  active: boolean
  notes: string | null
  total_contributions: number
  total_withdrawals: number
  current_balance: number
  transactions_count: number
  created_at: string
}

export interface FundPayload {
  name: string
  purpose: string
  target_amount?: number | null
  currency_iso?: string
  active?: boolean
  notes?: string | null
}

export interface FundTransaction {
  id: number
  type: 'contribution' | 'withdrawal'
  amount: number
  currency_iso: string
  transaction_date: string
  description: string | null
  member: Pick<Member, 'id' | 'name'> | null
}

export interface FundTransactionPayload {
  type: 'contribution' | 'withdrawal'
  amount: number
  currency_iso?: string
  transaction_date: string
  member_id?: number | null
  description?: string | null
}

export interface FundDetail extends Fund {
  transactions: FundTransaction[]
}

// Budgets & Expenses
export interface Budget {
  id: number
  name: string
  department: string | null
  period: string
  allocated_amount: number
  currency_iso: string
  notes: string | null
  spent_amount: number
  remaining_amount: number
  expenses_count: number
  created_at: string
}

export interface BudgetPayload {
  name: string
  department?: string | null
  period: string
  allocated_amount: number
  currency_iso?: string
  notes?: string | null
}

export interface Expense {
  id: number
  description: string
  amount: number
  currency_iso: string
  expense_date: string
  category: string | null
  notes: string | null
}

export interface ExpensePayload {
  description: string
  amount: number
  currency_iso?: string
  expense_date: string
  category?: string | null
  notes?: string | null
}

export interface BudgetDetail extends Budget {
  expenses: Expense[]
}

// Service Assignments (Volunteer Scheduling)
export type AssignmentStatus = 'assigned' | 'confirmed' | 'declined'

export interface ServiceAssignment {
  id: number
  event_id: number | null
  ministry_id: number | null
  member_id: number
  role: string
  status: AssignmentStatus
  notes: string | null
  member: Pick<Member, 'id' | 'name' | 'phone'>
  event: Pick<Event, 'id' | 'name' | 'date'> | null
  ministry: Pick<Ministry, 'id' | 'name'> | null
  created_at: string
}

export interface ServiceAssignmentPayload {
  event_id?: number | null
  ministry_id?: number | null
  member_id: number
  role?: string
  status?: AssignmentStatus
  notes?: string | null
}

// Phase 3 — Notifications
export interface AppNotification {
  id: number
  type: string
  title: string
  body: string | null
  data: Record<string, unknown> | null
  read_at: string | null
  created_at: string
}

export interface NotificationSummary {
  notifications: AppNotification[]
  unread_count: number
}

// Phase 3 — Finance Reports
export interface FinanceReport {
  period: { from: string; to: string }
  default_currency: string
  giving_by_type: Array<{ type: string; currency_iso: string; total: number }>
  funds: Array<{
    id: number; name: string; purpose: string; currency_iso: string
    contributions: number; withdrawals: number; balance: number
  }>
  budgets: Array<{
    id: number; name: string; department: string | null; period: string
    allocated: number; spent: number; remaining: number
  }>
  expenses_by_category: Array<{ category: string | null; currency_iso: string; total: number }>
  monthly_trend: Record<string, { income: number; expenses: number }>
}

// Phase 3 — Pastoral Analytics
export interface PastoralAnalytics {
  growth_funnel: Record<string, number>
  by_status: Record<string, number>
  care_gaps: Array<{
    id: number; name: string; phone: string; status: string; growth_stage: string
    group: { id: number; name: string } | null
    leader: { id: number; name: string } | null
  }>
  care_gaps_count: number
  leader_multiplication: Array<{
    id: number; name: string; church_role: string | null; disciples_count: number
  }>
  attendance_trend: Array<{
    id: number; name: string; date: string; attendees_count: number
  }>
  monthly_transitions: Record<string, number>
  service_assignments: { pending: number; confirmed: number }
}

// Phase 3 — Member Portal
export interface MyProfile {
  member: {
    id: number; name: string; phone: string; email: string | null
    status: Member['status']; growth_stage: Member['growth_stage']
    church_role: string | null; evangelism_date: string | null; notes: string | null
    group: Pick<Group, 'id' | 'name'> | null
    leader: Pick<Member, 'id' | 'name'> | null
    household: { id: number; name: string } | null
  }
  growth_logs: Array<{
    id: number; old_stage: string | null; new_stage: string; notes: string | null; created_at: string
  }>
  recent_events: Array<{ id: number; name: string; date: string; type: string }>
  giving_records: Array<{
    id: number; type: string; amount: number; currency_iso: string; given_at: string
  }> | null
  completed_lessons: number[]
  service_assignments: Array<{
    id: number; role: string; status: string
    event: { id: number; name: string; date: string } | null
    ministry: { id: number; name: string } | null
  }>
}

// Funds
export async function fetchFunds(token: string, params?: Record<string, string>, signal?: AbortSignal): Promise<PaginatedResponse<Fund>> {
  if (IS_DEMO) return d.fetchFunds(token)
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<PaginatedResponse<Fund>>(`/api/funds${qs}`, { headers: headers(token), signal })
}

export async function fetchFund(token: string, id: number): Promise<FundDetail> {
  if (IS_DEMO) return d.fetchFund(token, id)
  return request<FundDetail>(`/api/funds/${id}`, { headers: headers(token) })
}

export async function createFund(token: string, payload: FundPayload): Promise<Fund> {
  if (IS_DEMO) return d.createFund(token, payload)
  return request<Fund>('/api/funds', {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function updateFund(token: string, id: number, payload: Partial<FundPayload>): Promise<Fund> {
  if (IS_DEMO) return d.updateFund(token, id, payload)
  return request<Fund>(`/api/funds/${id}`, {
    method: 'PUT',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function deleteFund(token: string, id: number): Promise<void> {
  if (IS_DEMO) return d.deleteFund(token, id)
  await request<{ message: string }>(`/api/funds/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

export async function createFundTransaction(token: string, fundId: number, payload: FundTransactionPayload): Promise<FundTransaction> {
  if (IS_DEMO) return d.createFundTransaction(token, fundId, payload)
  return request<FundTransaction>(`/api/funds/${fundId}/transactions`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function deleteFundTransaction(token: string, fundId: number, transactionId: number): Promise<void> {
  if (IS_DEMO) return d.deleteFundTransaction(token, fundId, transactionId)
  await request<{ message: string }>(`/api/funds/${fundId}/transactions/${transactionId}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

// Budgets & Expenses
export async function fetchBudgets(token: string, params?: Record<string, string>, signal?: AbortSignal): Promise<PaginatedResponse<Budget>> {
  if (IS_DEMO) return d.fetchBudgets(token)
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<PaginatedResponse<Budget>>(`/api/budgets${qs}`, { headers: headers(token), signal })
}

export async function fetchBudget(token: string, id: number): Promise<BudgetDetail> {
  if (IS_DEMO) return d.fetchBudget(token, id)
  return request<BudgetDetail>(`/api/budgets/${id}`, { headers: headers(token) })
}

export async function createBudget(token: string, payload: BudgetPayload): Promise<Budget> {
  if (IS_DEMO) return d.createBudget(token, payload)
  return request<Budget>('/api/budgets', {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function updateBudget(token: string, id: number, payload: Partial<BudgetPayload>): Promise<Budget> {
  if (IS_DEMO) return d.updateBudget(token, id, payload)
  return request<Budget>(`/api/budgets/${id}`, {
    method: 'PUT',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function deleteBudget(token: string, id: number): Promise<void> {
  if (IS_DEMO) return d.deleteBudget(token, id)
  await request<{ message: string }>(`/api/budgets/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

export async function createExpense(token: string, budgetId: number, payload: ExpensePayload): Promise<Expense> {
  if (IS_DEMO) return d.createExpense(token, budgetId, payload)
  return request<Expense>(`/api/budgets/${budgetId}/expenses`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function deleteExpense(token: string, budgetId: number, expenseId: number): Promise<void> {
  if (IS_DEMO) return d.deleteExpense(token, budgetId, expenseId)
  await request<{ message: string }>(`/api/budgets/${budgetId}/expenses/${expenseId}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

// Service Assignments
export async function fetchServiceAssignments(token: string, params?: Record<string, string>, signal?: AbortSignal): Promise<PaginatedResponse<ServiceAssignment>> {
  if (IS_DEMO) return d.fetchServiceAssignments(token)
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<PaginatedResponse<ServiceAssignment>>(`/api/service-assignments${qs}`, { headers: headers(token), signal })
}

export async function createServiceAssignment(token: string, payload: ServiceAssignmentPayload): Promise<ServiceAssignment> {
  if (IS_DEMO) return d.createServiceAssignment(token, payload)
  return request<ServiceAssignment>('/api/service-assignments', {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function updateServiceAssignment(token: string, id: number, payload: Partial<ServiceAssignmentPayload>): Promise<ServiceAssignment> {
  if (IS_DEMO) return d.updateServiceAssignment(token, id, payload)
  return request<ServiceAssignment>(`/api/service-assignments/${id}`, {
    method: 'PUT',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function deleteServiceAssignment(token: string, id: number): Promise<void> {
  if (IS_DEMO) return d.deleteServiceAssignment(token, id)
  await request<{ message: string }>(`/api/service-assignments/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

export interface ImportResult {
  imported: number
  errors: Array<{ row: number; error: string }>
}

export async function importData(token: string, resource: string, rows: Record<string, unknown>[]): Promise<ImportResult> {
  if (IS_DEMO) return d.importData(token, resource, rows)
  return request<ImportResult>(`/api/import/${resource}`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({ rows }),
  })
}

// Notifications
export async function fetchNotifications(token: string): Promise<NotificationSummary> {
  if (IS_DEMO) return d.fetchNotifications(token)
  return request<NotificationSummary>('/api/notifications', { headers: headers(token) })
}

export async function markNotificationRead(token: string, id: number): Promise<void> {
  if (IS_DEMO) return d.markNotificationRead(token, id)
  await request<{ read: boolean }>(`/api/notifications/${id}/read`, {
    method: 'PATCH',
    headers: headers(token),
  })
}

export async function markAllNotificationsRead(token: string): Promise<void> {
  if (IS_DEMO) return d.markAllNotificationsRead(token)
  await request<{ read: boolean }>('/api/notifications/read-all', {
    method: 'POST',
    headers: headers(token),
  })
}

export async function deleteNotification(token: string, id: number): Promise<void> {
  if (IS_DEMO) return d.deleteNotification(token, id)
  await request<{ message: string }>(`/api/notifications/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

// Finance Reports
export async function fetchFinanceReport(token: string, params?: Record<string, string>): Promise<FinanceReport> {
  if (IS_DEMO) return d.fetchFinanceReport(token)
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<FinanceReport>(`/api/finance/summary${qs}`, { headers: headers(token) })
}

// Pastoral Analytics
export async function fetchPastoralAnalytics(token: string): Promise<PastoralAnalytics> {
  if (IS_DEMO) return d.fetchPastoralAnalytics(token)
  return request<PastoralAnalytics>('/api/analytics/pastoral', { headers: headers(token) })
}

// Member Portal
export async function fetchMyProfile(token: string): Promise<MyProfile> {
  if (IS_DEMO) return d.fetchMyProfile(token)
  return request<MyProfile>('/api/me', { headers: headers(token) })
}

export const TOKEN_KEY = 'church_portal_token'

export const STATUSES: Record<Member['status'], { label: string; bg: string; text: string }> = {
  visitor:  { label: 'Visitor',  bg: 'bg-status-1',  text: 'text-status-1-text' },
  attendee: { label: 'Attendee', bg: 'bg-status-2',  text: 'text-status-2-text' },
  member:   { label: 'Member',   bg: 'bg-status-3',  text: 'text-status-3-text' },
}

export const GROWTH_STAGES: Record<Member['growth_stage'], { label: string; bg: string; text: string }> = {
  new:           { label: 'New',           bg: 'bg-growth-1', text: 'text-growth-1-text' },
  connected:     { label: 'Connected',     bg: 'bg-growth-2', text: 'text-growth-2-text' },
  growing:       { label: 'Growing',       bg: 'bg-growth-3', text: 'text-growth-3-text' },
  serving:       { label: 'Serving',       bg: 'bg-growth-4', text: 'text-growth-4-text' },
  leader_ready:  { label: 'Leader-ready',  bg: 'bg-growth-5', text: 'text-growth-5-text' },
}

export interface AppSettings {
  default_currency: string | null
  church_name?: string | null
  setup_completed?: string | null
  demo_data_loaded?: string | null
}

export async function fetchSettings(token: string): Promise<AppSettings> {
  if (IS_DEMO) return d.fetchSettings(token)
  return request<AppSettings>('/api/settings', { headers: headers(token) })
}

export async function updateSettings(token: string, payload: Partial<AppSettings>): Promise<AppSettings> {
  if (IS_DEMO) return d.updateSettings(token, payload)
  return request<AppSettings>('/api/settings', {
    method: 'PUT',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function resetChurch(token: string): Promise<{ message: string; settings: AppSettings }> {
  if (IS_DEMO) return d.resetChurch(token)
  return request<{ message: string; settings: AppSettings }>('/api/settings/reset-church', {
    method: 'POST',
    headers: headers(token),
  })
}

export async function loadDemoData(token: string): Promise<AppSettings> {
  if (IS_DEMO) return d.loadDemoData(token)
  return request<AppSettings>('/api/settings/load-demo-data', {
    method: 'POST',
    headers: headers(token),
  })
}
