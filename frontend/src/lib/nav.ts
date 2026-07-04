import type { LucideIcon } from 'lucide-react'
import {
  BookOpen, Mic, Image as ImageIcon, Video,
  Users, Home, GitBranch, LayoutGrid,
  GraduationCap, BarChart3, HandCoins, Wallet,
  Music, Zap, HeartHandshake, UtensilsCrossed, ShieldCheck,
  Palette, Trees, Hammer, Briefcase, Sparkles, Star,
  Shield, Scale, Heart, CheckSquare, Calendar, Award, Gift
} from 'lucide-react'

export type NavStatus = 'active' | 'ongoing' | 'coming_soon'

export interface NavItem {
  path: string
  label: string
  icon: LucideIcon
  status?: NavStatus
  requiresPermission?: 'view_giving' | 'staff'
}

export interface NavSubDept {
  label: string
  subtitle?: string
  items: NavItem[]
  /** Optional parent group header shown above this sub-dept in the sidebar */
  groupLabel?: string
}

export interface NavDepartment {
  key: string
  title: string
  subtitle?: string
  icon: LucideIcon
  basePath: string
  items?: NavItem[]
  subDepartments?: NavSubDept[]
}

export const NAV_DEPARTMENTS: NavDepartment[] = [
  {
    key: 'about',
    title: 'About Celebration Church',
    icon: BookOpen,
    basePath: '/about/constitution',
    items: [
      { path: '/about/constitution', label: 'Constitution', icon: BookOpen },
      { path: '/about/podcast', label: 'Podcast', icon: Mic, status: 'coming_soon' },
      { path: '/about/photos', label: 'Photos', icon: ImageIcon, status: 'coming_soon' },
      { path: '/about/videos', label: 'Videos', icon: Video, status: 'coming_soon' },
    ],
  },
  {
    key: 'community',
    title: 'Family Tree & Life Groups',
    icon: Users,
    basePath: '/members',
    items: [
      { path: '/members', label: 'Members', icon: Users, requiresPermission: 'staff' },
      { path: '/households', label: 'Households', icon: Home, requiresPermission: 'staff' },
      { path: '/hierarchy', label: 'Family Tree', icon: GitBranch, requiresPermission: 'staff' },
      { path: '/groups', label: 'Life Groups', icon: LayoutGrid, requiresPermission: 'staff' },
    ],
  },
  {
    key: 'admin',
    title: 'Administrative Department',
    icon: GraduationCap,
    basePath: '/admin/nlj/monitoring',
    subDepartments: [
      {
        groupLabel: 'Economical Department',
        label: 'New Life Journey',
        items: [
          { path: '/admin/nlj/monitoring', label: 'Student Monitoring', icon: CheckSquare, requiresPermission: 'staff' },
          { path: '/admin/nlj/lessons', label: 'Lesson Catalog', icon: BookOpen, requiresPermission: 'staff' },
        ],
      },
      {
        groupLabel: 'Economical Department',
        label: 'Kenosis Leadership',
        items: [
          { path: '/admin/kenosis/timeline', label: 'Annual Timeline', icon: Calendar, requiresPermission: 'staff' },
          { path: '/admin/kenosis/enrollment', label: 'Student Enrollment', icon: Award, requiresPermission: 'staff' },
        ],
      },
      {
        groupLabel: 'Economical Department',
        label: 'General Data Monitoring',
        items: [
          { path: '/admin/monitoring/prayer-3', label: 'Prayer for 3 List', icon: Heart, requiresPermission: 'staff' },
          { path: '/admin/monitoring/follow-up', label: 'Follow-up Board', icon: CheckSquare, requiresPermission: 'staff' },
          { path: '/admin/monitoring/three-f', label: 'Three F Categorization', icon: BarChart3, requiresPermission: 'staff' },
          { path: '/admin/monitoring/kenosis-admission', label: 'Kenosis Admission Status', icon: Award, requiresPermission: 'staff' },
        ],
      },
      {
        groupLabel: 'Finance Department',
        label: 'Finance Department',
        items: [
          { path: '/giving', label: 'Giving / Tithes', icon: HandCoins, requiresPermission: 'view_giving' },
          { path: '/finance', label: 'Funds & Expenses', icon: Wallet, requiresPermission: 'view_giving' },
          { path: '/finance-reports', label: 'Finance Reports', icon: BarChart3, requiresPermission: 'view_giving' },
          { path: '/donate', label: 'Donate', icon: Gift },
          { path: '/guest-prayer', label: 'Prayer Request', icon: Heart },
        ],
      },
    ],
  },
  {
    key: 'auxiliary',
    title: 'Auxiliary Department',
    icon: Shield,
    basePath: '/auxiliary/technical/worship',
    subDepartments: [
      {
        label: 'Technical Department',
        items: [
          { path: '/auxiliary/technical/worship', label: 'Worship Team', icon: Music, requiresPermission: 'staff' },
          { path: '/auxiliary/technical/media', label: 'Media & Sound', icon: Video, requiresPermission: 'staff' },
          { path: '/auxiliary/technical/electrical', label: 'Electrical Maint.', icon: Zap, requiresPermission: 'staff' },
        ],
      },
      {
        label: 'Environmental Department',
        items: [
          { path: '/auxiliary/environmental/ushering', label: 'Ushering', icon: HeartHandshake, requiresPermission: 'staff' },
          { path: '/auxiliary/environmental/kitchen', label: 'Kitchen Team', icon: UtensilsCrossed, requiresPermission: 'staff' },
          { path: '/auxiliary/environmental/marshal', label: 'Marshal Team', icon: ShieldCheck, requiresPermission: 'staff' },
          { path: '/auxiliary/environmental/arts', label: 'Arts & Design', icon: Palette, requiresPermission: 'staff' },
          { path: '/auxiliary/environmental/landscaping', label: 'Landscaping', icon: Trees, requiresPermission: 'staff' },
          { path: '/auxiliary/environmental/building', label: 'Building Maint.', icon: Hammer, requiresPermission: 'staff' },
          { path: '/ministries', label: 'Ministries', icon: Users },
          { path: '/events', label: 'Events', icon: Calendar, requiresPermission: 'staff' },
        ],
      },
      {
        label: 'Church Associations',
        items: [
          { path: '/auxiliary/associations/brotherhood', label: 'Brotherhood', icon: Users, requiresPermission: 'staff' },
          { path: '/auxiliary/associations/womens', label: "Women's", icon: Users, requiresPermission: 'staff' },
          { path: '/auxiliary/associations/youngpro', label: 'Young Professionals', icon: Briefcase, requiresPermission: 'staff' },
          { path: '/auxiliary/associations/youth', label: 'Youth Org.', icon: Sparkles, requiresPermission: 'staff' },
          { path: '/auxiliary/associations/kids', label: 'Celeb Kids', icon: Star, requiresPermission: 'staff' },
        ],
      },
    ],
  },
  {
    key: 'legal',
    title: 'Church Legal Department',
    icon: Scale,
    basePath: '/legal/presbytery',
    items: [
      { path: '/legal/presbytery', label: 'Presbytery', icon: Shield, status: 'ongoing', requiresPermission: 'staff' },
      { path: '/legal/legalities', label: 'Church Legalities', icon: Scale, status: 'ongoing', requiresPermission: 'staff' },
    ],
  },
]

export interface FlatNavItem extends NavItem {
  departmentKey: string
  departmentTitle: string
  subDeptLabel?: string
  groupLabel?: string
}

export function getAllFlatItems(): FlatNavItem[] {
  const result: FlatNavItem[] = []
  for (const dept of NAV_DEPARTMENTS) {
    if (dept.items) {
      for (const item of dept.items) {
        result.push({ ...item, departmentKey: dept.key, departmentTitle: dept.title })
      }
    }
    if (dept.subDepartments) {
      for (const sub of dept.subDepartments) {
        for (const item of sub.items) {
          result.push({
            ...item,
            departmentKey: dept.key,
            departmentTitle: dept.title,
            subDeptLabel: sub.label,
            groupLabel: sub.groupLabel,
          })
        }
      }
    }
  }
  return result
}

function canShowNavItem(item: NavItem, canViewGiving: boolean, isGuest: boolean): boolean {
  if (item.requiresPermission === 'view_giving') return canViewGiving
  if (item.requiresPermission === 'staff') return !isGuest
  return true
}

export function filterFlatItems(query: string, canViewGiving: boolean, isGuest = false): FlatNavItem[] {
  const q = query.toLowerCase().trim()
  if (!q) return []
  return getAllFlatItems()
    .filter(item => canShowNavItem(item, canViewGiving, isGuest))
    .filter(item =>
      item.label.toLowerCase().includes(q) ||
      item.departmentTitle.toLowerCase().includes(q) ||
      (item.subDeptLabel?.toLowerCase().includes(q) ?? false) ||
      (item.groupLabel?.toLowerCase().includes(q) ?? false)
    )
}

export function getVisibleDepartments(canViewGiving: boolean, isGuest = false): NavDepartment[] {
  return NAV_DEPARTMENTS.map(dept => {
    if (dept.subDepartments) {
      const subs = dept.subDepartments
        .map(sub => ({
          ...sub,
          items: sub.items.filter(item => canShowNavItem(item, canViewGiving, isGuest)),
        }))
        .filter(sub => sub.items.length > 0)
      if (subs.length === 0) return null
      return { ...dept, subDepartments: subs }
    }
    if (dept.items) {
      const items = dept.items.filter(item => canShowNavItem(item, canViewGiving, isGuest))
      if (items.length === 0) return null
      return { ...dept, items }
    }
    return dept
  }).filter(Boolean) as NavDepartment[]
}

export function statusLabel(status?: NavStatus): string | null {
  if (status === 'ongoing') return 'Ongoing'
  if (status === 'coming_soon') return 'Soon'
  return null
}

export function statusBadgeClass(status?: NavStatus): string {
  if (status === 'ongoing') return 'bg-warning-light text-warning-text'
  if (status === 'coming_soon') return 'bg-surface-hover text-muted'
  return ''
}
