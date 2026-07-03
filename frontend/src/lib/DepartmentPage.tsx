import type { LucideIcon } from 'lucide-react'
import type { NavStatus } from './nav'
import { statusLabel, statusBadgeClass } from './nav'

export interface DeptTabItem {
  key: string
  label: string
  icon: LucideIcon
  status?: NavStatus
}

export interface DeptTabGroup {
  label?: string
  subtitle?: string
  items: DeptTabItem[]
}

interface DepartmentPageProps {
  title: string
  subtitle?: string
  coordinator?: string
  icon: LucideIcon
  tabGroups: DeptTabGroup[]
  activeTab: string
  onTabChange: (key: string) => void
  children: React.ReactNode
}

export function DepartmentPage({
  title, subtitle, coordinator, icon: Icon, tabGroups, activeTab, onTabChange, children,
}: DepartmentPageProps) {
  const allTabs = tabGroups.flatMap(g => g.items)
  const hasGroups = tabGroups.length > 1 || (tabGroups.length === 1 && tabGroups[0].label != null)

  return (
    <div className="space-y-6">
      {/* Department Header */}
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light">
          <Icon size={22} strokeWidth={1.5} className="text-primary-text" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-ink">{title}</h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
            {coordinator && (
              <span className="inline-flex items-center gap-1 rounded-full border border-surface-border bg-surface px-2.5 py-0.5 text-[10px] font-medium text-muted">
                Coor.: <span className="text-ink">{coordinator}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Desktop Tab Bar — icon + label, grouped by sub-department */}
      <div className="hidden sm:flex border-b border-surface-border overflow-x-auto">
        {hasGroups ? (
          <div className="flex items-end gap-4">
            {tabGroups.map((group, gi) => (
              <div key={group.label ?? `g${gi}`} className="flex items-end gap-1">
                {group.label && (
                  <span className="mr-1 mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted/70">
                    {group.label}
                  </span>
                )}
                {group.items.map(tab => (
                  <TabButton
                    key={tab.key}
                    tab={tab}
                    active={activeTab === tab.key}
                    onClick={() => onTabChange(tab.key)}
                  />
                ))}
                {gi < tabGroups.length - 1 && (
                  <div className="mx-1 mb-2 h-6 w-px bg-surface-divider" />
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-end gap-1">
            {allTabs.map(tab => (
              <TabButton
                key={tab.key}
                tab={tab}
                active={activeTab === tab.key}
                onClick={() => onTabChange(tab.key)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Mobile Tab Bar — icon + tiny label, horizontal scroll */}
      <nav aria-label="Department tabs" className="sm:hidden -mx-4 px-4 overflow-x-auto">
        <div className="flex gap-1 pb-2">
          {allTabs.map(tab => {
            const TabIcon = tab.icon
            const active = activeTab === tab.key
            return (
              <button
                key={tab.key}
                onClick={() => onTabChange(tab.key)}
                className={`flex min-w-[4.5rem] flex-col items-center gap-1 rounded-lg px-2 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
                  active ? 'bg-primary-light text-primary-text' : 'text-muted hover:bg-surface-hover'
                }`}
              >
                <TabIcon size={20} strokeWidth={1.5} />
                <span className="truncate max-w-[4rem]">{tab.label}</span>
                {tab.status && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[8px] leading-none ${statusBadgeClass(tab.status)}`}>
                    {statusLabel(tab.status)}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </nav>

      {/* Content */}
      {children}
    </div>
  )
}

function TabButton({ tab, active, onClick }: {
  tab: DeptTabItem
  active: boolean
  onClick: () => void
}) {
  const Icon = tab.icon
  const badge = statusLabel(tab.status)
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
        active ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-ink'
      }`}
    >
      <Icon size={18} strokeWidth={1.5} />
      {tab.label}
      {badge && (
        <span className={`rounded-full px-1.5 py-0.5 text-[9px] leading-none ${statusBadgeClass(tab.status)}`}>
          {badge}
        </span>
      )}
    </button>
  )
}
