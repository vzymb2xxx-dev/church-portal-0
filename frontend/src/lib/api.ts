const API_BASE = import.meta.env.VITE_API_URL ?? ''

export interface User {
  id: number
  name: string
  email: string
}

export interface LoginResponse {
  token: string
  user: User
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
  growth_stage: 'new' | 'connected' | 'growing' | 'serving' | 'leader_ready'
  notes: string | null
  group: Group | null
  leader: Pick<Member, 'id' | 'name'> | null
  disciples: Pick<Member, 'id' | 'name'>[]
  growth_logs: GrowthLog[]
  latest_growth_log: GrowthLog | null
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
  growth_stage: 'new' | 'connected' | 'growing' | 'serving' | 'leader_ready'
  growth_stage_note?: string | null
  notes?: string | null
}

export interface Group {
  id: number
  name: string
  coordinator_id: number | null
  description: string | null
  coordinator: Member | null
  members: Member[]
  created_at: string
  updated_at: string
}

export interface GroupPayload {
  name: string
  coordinator_id?: number | null
  description?: string | null
}

export interface GivingRecord {
  id: number
  member_id: number | null
  event_id: number | null
  type: 'tithe' | 'offering' | 'pledge' | 'donation' | 'others'
  amount: number
  // ponytail: currency_iso stamps the ISO code the amount was entered in.
  // Amounts are stored as-entered (no server-side conversion) — this is ground truth.
  currency_iso: string
  given_at: string
  notes: string | null
  member: Pick<Member, 'id' | 'name'> | null
  event: Pick<Event, 'id' | 'name' | 'date'> | null
  created_at: string
  updated_at: string
}

export interface GivingRecordPayload {
  member_id?: number | null
  event_id?: number | null
  type: 'tithe' | 'offering' | 'pledge' | 'donation' | 'others'
  amount: number
  currency_iso: string
  given_at: string
  notes?: string | null
}

export interface Event {
  id: number
  name: string
  date: string
  type: 'worship' | 'cell_group' | 'retreat' | 'prayer' | 'seminar' | 'other'
  notes: string | null
  attendees_count: number
  total_giving: number
  givers_count: number
  created_at: string
}

export interface EventPayload {
  name: string
  date: string
  type?: 'worship' | 'cell_group' | 'retreat' | 'prayer' | 'seminar' | 'other'
  notes?: string | null
}

export interface EventDetail extends Event {
  attendees: Pick<Member, 'id' | 'name'>[]
  giving_records: GivingRecord[]
}

export interface DashboardStats {
  total_members: number
  total_groups: number
  by_status: Record<string, number>
  by_growth_stage: Record<string, number>
  recent_members: Member[]
  monthly_transitions: Record<string, number>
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
  return request<LoginResponse>('/api/login', {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ email, password }),
  })
}

export async function fetchUser(token: string): Promise<User> {
  return request<User>('/api/user', { headers: headers(token) })
}

export async function logout(token: string): Promise<void> {
  await fetch(`${API_BASE}/api/logout`, {
    method: 'POST',
    headers: headers(token),
  })
}

// Dashboard
export async function fetchDashboard(token: string): Promise<DashboardStats> {
  return request<DashboardStats>('/api/dashboard', { headers: headers(token) })
}

// Members
export async function fetchMembers(token: string, params?: Record<string, string>): Promise<Member[]> {
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<Member[]>(`/api/members${qs}`, { headers: headers(token) })
}

export async function fetchMember(token: string, id: number): Promise<Member> {
  return request<Member>(`/api/members/${id}`, { headers: headers(token) })
}

export async function createMember(token: string, payload: MemberPayload): Promise<Member> {
  return request<Member>('/api/members', {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function updateMember(token: string, id: number, payload: Partial<MemberPayload>): Promise<Member> {
  return request<Member>(`/api/members/${id}`, {
    method: 'PUT',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function deleteMember(token: string, id: number): Promise<void> {
  await request<{ message: string }>(`/api/members/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

// Groups
export async function fetchGroups(token: string, params?: Record<string, string>): Promise<Group[]> {
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<Group[]>(`/api/groups${qs}`, { headers: headers(token) })
}

export async function createGroup(token: string, payload: GroupPayload): Promise<Group> {
  return request<Group>('/api/groups', {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function updateGroup(token: string, id: number, payload: Partial<GroupPayload>): Promise<Group> {
  return request<Group>(`/api/groups/${id}`, {
    method: 'PUT',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function deleteGroup(token: string, id: number): Promise<void> {
  await request<{ message: string }>(`/api/groups/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

// Giving records
export async function fetchGivingRecords(token: string, params?: Record<string, string>): Promise<GivingRecord[]> {
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<GivingRecord[]>(`/api/giving-records${qs}`, { headers: headers(token) })
}

export async function createGivingRecord(token: string, payload: GivingRecordPayload): Promise<GivingRecord> {
  return request<GivingRecord>('/api/giving-records', {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function updateGivingRecord(token: string, id: number, payload: Partial<GivingRecordPayload>): Promise<GivingRecord> {
  return request<GivingRecord>(`/api/giving-records/${id}`, {
    method: 'PUT',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function deleteGivingRecord(token: string, id: number): Promise<void> {
  await request<{ message: string }>(`/api/giving-records/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

// Events
export async function fetchEvents(token: string, params?: Record<string, string>): Promise<Event[]> {
  const qs = params ? '?' + new URLSearchParams(params).toString() : ''
  return request<Event[]>(`/api/events${qs}`, { headers: headers(token) })
}

export async function fetchEvent(token: string, id: number): Promise<EventDetail> {
  return request<EventDetail>(`/api/events/${id}`, { headers: headers(token) })
}

export async function createEvent(token: string, payload: EventPayload): Promise<Event> {
  return request<Event>('/api/events', {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function updateEvent(token: string, id: number, payload: Partial<EventPayload>): Promise<Event> {
  return request<Event>(`/api/events/${id}`, {
    method: 'PUT',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function deleteEvent(token: string, id: number): Promise<void> {
  await request<{ message: string }>(`/api/events/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  })
}

export async function syncAttendance(token: string, eventId: number, memberId: number, attending: boolean): Promise<{ attendees: Pick<Member, 'id' | 'name'>[]; attendees_count: number }> {
  return request<{ attendees: Pick<Member, 'id' | 'name'>[]; attendees_count: number }>(`/api/events/${eventId}/attendance`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify({ member_id: memberId, attending }),
  })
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
}

export async function fetchSettings(token: string): Promise<AppSettings> {
  return request<AppSettings>('/api/settings', { headers: headers(token) })
}

export async function updateSettings(token: string, payload: Partial<AppSettings>): Promise<AppSettings> {
  return request<AppSettings>('/api/settings', {
    method: 'PUT',
    headers: headers(token),
    body: JSON.stringify(payload),
  })
}

export async function resetChurch(token: string): Promise<{ message: string; settings: AppSettings }> {
  return request<{ message: string; settings: AppSettings }>('/api/settings/reset-church', {
    method: 'POST',
    headers: headers(token),
  })
}

export async function loadDemoData(token: string): Promise<AppSettings> {
  return request<AppSettings>('/api/settings/load-demo-data', {
    method: 'POST',
    headers: headers(token),
  })
}
