import { useState, useEffect, useRef, useCallback, forwardRef, createContext, useContext, useMemo, useId } from 'react'
import { AlertCircle, X, Trash2, Sun, Moon, Monitor, ArrowUpRight, Pencil, CheckCircle, Undo2, ChevronRight, ChevronDown, ArrowUpDown, Upload, Loader2, Download } from 'lucide-react'
import { GROWTH_STAGES, STATUSES, type GrowthLog, type Member, fetchSettings, updateSettings, importData } from './api'

const GROWTH_KEYS = Object.keys(GROWTH_STAGES) as Member['growth_stage'][]

/* ─── Growth Path Popover ─── */
export function GrowthPathPopover({ currentStage }: { currentStage: Member['growth_stage'] }) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') { setOpen(false); triggerRef.current?.focus() }
    }
    function handleOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node) && triggerRef.current && !triggerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handleOutside)
    return () => { document.removeEventListener('keydown', handleKeyDown); document.removeEventListener('mousedown', handleOutside) }
  }, [open])

  return (
    <span className="relative inline-flex" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        ref={triggerRef}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-block rounded-full px-3 py-1 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${GROWTH_STAGES[currentStage].bg} ${GROWTH_STAGES[currentStage].text}`}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`${GROWTH_STAGES[currentStage].label} — view growth path`}
      >
        {GROWTH_STAGES[currentStage].label}
      </button>
      {open && (
        <div
          ref={panelRef}
          role="tooltip"
          className="absolute left-1/2 -translate-x-1/2 top-full mt-2 z-50 rounded-xl border border-surface-border bg-bg px-4 py-3 shadow-card w-auto"
        >
          <p className="text-xs font-semibold text-ink mb-2">Growth path</p>
          <ol className="flex items-center gap-1">
            {GROWTH_KEYS.map((key, i) => (
              <li key={key} className="flex items-center gap-1">
                <span
                  className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${key === currentStage ? `${GROWTH_STAGES[key].bg} ${GROWTH_STAGES[key].text} ring-2 ring-input-focus-ring` : 'bg-surface text-muted'}`}
                  aria-current={key === currentStage ? 'step' : undefined}
                >
                  {GROWTH_STAGES[key].label}
                </span>
                {i < GROWTH_KEYS.length - 1 && (
                  <ChevronRight size={12} strokeWidth={1.5} className="text-muted shrink-0" aria-hidden="true" />
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
    </span>
  )
}

/* ─── Disclosure (Progressive Disclosure) ─── */
export function Disclosure({ title, icon, badge, defaultOpen = false, children }: {
  title: string
  icon: React.ReactNode
  badge?: string
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  const panelId = useId()

  return (
    <section>
      <h2>
        <button
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-left transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
        >
          <span className="text-primary shrink-0">{icon}</span>
          <span className="text-sm font-semibold text-ink">{title}</span>
          {badge && (
            <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-primary-light px-2 py-0.5 text-xs font-medium text-primary-text">
              {badge}
            </span>
          )}
          <ChevronDown
            size={16}
            strokeWidth={1.5}
            className={`text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''} ${badge ? 'ml-2' : 'ml-auto'}`}
            aria-hidden="true"
          />
        </button>
      </h2>
      <div
        id={panelId}
        role="region"
        aria-label={title}
        className="grid"
        style={{
          gridTemplateRows: open ? '1fr' : '0fr',
          transition: 'grid-template-rows 200ms cubic-bezier(0.25, 1, 0.5, 1)',
        }}
      >
        <div className="overflow-hidden">
          <div className="pt-4">
            {children}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ─── Skeleton ─── */
export function Skeleton({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-surface ${className ?? ''}`} />
}

export function MemberTableSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 py-3 px-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-14 rounded-full" />
          <Skeleton className="h-4 w-20" />
        </div>
      ))}
    </div>
  )
}

export function GroupCardSkeleton() {
  return (
    <div className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
      <Skeleton className="h-4 w-32 mb-2" />
      <Skeleton className="h-3 w-24" />
    </div>
  )
}

/* ─── Empty State ─── */
export function EmptyState({ title, description, actionLabel, onAction }: {
  title: string
  description: string
  actionLabel: string
  onAction: () => void
}) {
  return (
    <div className="rounded-xl border border-surface-border bg-bg p-8 shadow-card text-center">
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      <p className="mt-1 text-sm text-muted">{description}</p>
      <button onClick={onAction} className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">{actionLabel}</button>
    </div>
  )
}

/* ─── Confirm Dialog ─── */
export function ConfirmDialog({ message, onConfirm, onCancel }: {
  message: string
  onConfirm: () => void
  onCancel: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  return (
    <dialog ref={dialogRef} onClose={onCancel} aria-label={message} className="rounded-xl border border-surface-border bg-bg p-6 shadow-card backdrop:bg-ink/30 m-auto">
      <p className="text-sm text-ink">{message}</p>
      <div className="mt-4 flex justify-end gap-2">
        <button onClick={onCancel} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Cancel</button>
        <button onClick={onConfirm} className="inline-flex items-center gap-1.5 rounded-lg bg-error px-4 py-2 text-sm font-medium text-bg hover:bg-error-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Trash2 size={16} strokeWidth={1.5} />Delete</button>
      </div>
    </dialog>
  )
}

/* ─── Inline Error Banner ─── */
export function ErrorBanner({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  return (
    <div role="alert" className="rounded-lg bg-error-light px-3 py-2 text-sm text-error-text flex items-center justify-between">
      <span className="inline-flex items-center gap-1.5"><AlertCircle size={16} strokeWidth={1.5} />{message}</span>
      {onDismiss && (
        <button onClick={onDismiss} className="ml-2 text-error-text hover:text-error font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label="Dismiss error"><X size={16} strokeWidth={1.5} /></button>
      )}
    </div>
  )
}

/* ─── Field Error ─── */
export function FieldError({ message, id }: { message?: string; id?: string }) {
  if (!message) return null
  return <p id={id} role="alert" className="mt-1 text-xs text-error-text">{message}</p>
}

/* ─── useConfirm hook ─── */
export function useConfirm() {
  const [state, setState] = useState<{ message: string; resolve: (ok: boolean) => void } | null>(null)

  const confirm = useCallback((message: string): Promise<boolean> => {
    return new Promise((resolve) => {
      setState({ message, resolve })
    })
  }, [])

  function handleConfirm() {
    state?.resolve(true)
    setState(null)
  }

  function handleCancel() {
    state?.resolve(false)
    setState(null)
  }

  const dialog = state ? (
    <ConfirmDialog message={state.message} onConfirm={handleConfirm} onCancel={handleCancel} />
  ) : null

  return { confirm, dialog }
}

/* ─── Validation error parser ─── */
export function parseValidationErrors(error: unknown): Record<string, string> {
  if (error instanceof Error) {
    try {
      const parsed = JSON.parse(error.message)
      if (parsed.errors && typeof parsed.errors === 'object') {
        const result: Record<string, string> = {}
        for (const [field, messages] of Object.entries(parsed.errors)) {
          result[field] = Array.isArray(messages) ? messages[0] : String(messages)
        }
        return result
      }
    } catch {
      // not JSON — surface the raw message so the form doesn't silently swallow it
    }
    return { _form: error.message || 'Something went wrong. Please try again.' }
  }
  return { _form: 'Something went wrong. Please try again.' }
}

/* ─── Toast ─── */
export function useToast() {
  const [toasts, setToasts] = useState<{ id: number; message: string }[]>([])
  const nextId = useRef(0)

  function toast(message: string) {
    const id = nextId.current++
    setToasts((prev) => [...prev, { id, message }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3500)
  }

  function dismissToast(id: number) {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  const toastElements = toasts.length > 0 ? (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="inline-flex items-center gap-2 rounded-lg bg-success-light px-4 py-3 text-sm font-medium text-success-text shadow-card animate-[slideIn_200ms_ease-out-quart]">
          <CheckCircle size={16} strokeWidth={1.5} />
          <span>{t.message}</span>
          <button onClick={() => dismissToast(t.id)} className="ml-2 text-success-text hover:text-success focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label="Dismiss"><X size={14} strokeWidth={1.5} /></button>
        </div>
      ))}
    </div>
  ) : null

  return { toast, toastElements }
}

/* ─── Undo Toast ─── */
export function useUndoToast() {
  const [pending, setPending] = useState<{ id: number; message: string; onUndo: () => void; onExpire: () => void; timer: ReturnType<typeof setTimeout> } | null>(null)
  const nextId = useRef(0)

  function showUndo(message: string, onUndo: () => void, onExpire: () => void, delayMs = 5000) {
    if (pending) {
      clearTimeout(pending.timer)
      pending.onExpire()
    }
    const id = nextId.current++
    const timer = setTimeout(() => {
      setPending(null)
      onExpire()
    }, delayMs)
    setPending({ id, message, onUndo, onExpire, timer })
  }

  function handleUndo() {
    if (!pending) return
    clearTimeout(pending.timer)
    pending.onUndo()
    setPending(null)
  }

  function handleDismiss() {
    if (!pending) return
    clearTimeout(pending.timer)
    pending.onExpire()
    setPending(null)
  }

  const undoToastElement = pending ? (
    <div className="fixed bottom-16 right-4 z-50" aria-live="assertive">
      <div className="inline-flex items-center gap-3 rounded-lg bg-ink px-4 py-3 text-sm font-medium text-bg shadow-card animate-[slideIn_200ms_ease-out-quart]">
        <span>{pending.message}</span>
        <button onClick={handleUndo} className="inline-flex items-center gap-1 rounded px-2 py-1 text-sm font-semibold text-primary-light hover:text-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
          <Undo2 size={14} strokeWidth={1.5} />Undo
        </button>
        <button onClick={handleDismiss} className="text-bg/60 hover:text-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label="Dismiss"><X size={14} strokeWidth={1.5} /></button>
      </div>
    </div>
  ) : null

  return { showUndo, undoToastElement }
}

/* ─── Theme Toggle ─── */
export type Theme = 'light' | 'dark' | 'system'

const THEME_KEY = 'church_portal_theme'

function applyTheme(theme: Theme) {
  if (theme === 'light') {
    document.documentElement.setAttribute('data-theme', 'light')
  } else if (theme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark')
  } else {
    document.documentElement.removeAttribute('data-theme')
  }
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    const stored = localStorage.getItem(THEME_KEY)
    if (stored === 'light' || stored === 'dark' || stored === 'system') return stored
    return 'system'
  })

  useEffect(() => {
    applyTheme(theme)
    localStorage.setItem(THEME_KEY, theme)
  }, [theme])

  // Listen for system preference changes when in system mode
  useEffect(() => {
    if (theme !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    function handler() { applyTheme('system') }
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [theme])

  function cycleTheme() {
    setTheme((prev) => {
      if (prev === 'light') return 'dark'
      if (prev === 'dark') return 'system'
      return 'light'
    })
  }

  return { theme, setTheme, cycleTheme }
}

export function ThemeToggle({ theme, cycleTheme }: { theme: Theme; cycleTheme: () => void }) {
  const icon = theme === 'light' ? <Sun size={18} strokeWidth={1.5} />
    : theme === 'dark' ? <Moon size={18} strokeWidth={1.5} />
    : <Monitor size={18} strokeWidth={1.5} />

  const nextLabel = theme === 'light' ? 'Switch to dark'
    : theme === 'dark' ? 'Switch to system'
    : 'Switch to light'

  return (
    <button
      onClick={cycleTheme}
      className="inline-flex items-center justify-center rounded-lg border border-surface-border px-2 py-1.5 text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
      aria-label={nextLabel}
      title={nextLabel}
    >
      {icon}
    </button>
  )
}

/* ─── Accent Picker ─── */
export type Accent = 'coral' | 'brick' | 'indigo' | 'amber' | 'forest' | 'rose' | 'plum' | 'ocean' | 'teal' | 'slate'

const ACCENT_KEY = 'church_portal_accent'

const ACCENTS: { id: Accent; label: string; color: string }[] = [
  { id: 'coral', label: 'Coral', color: 'oklch(0.50 0.151 40)' },
  { id: 'brick', label: 'Brick', color: 'oklch(0.50 0.151 15)' },
  { id: 'rose', label: 'Rose', color: 'oklch(0.46 0.151 350)' },
  { id: 'plum', label: 'Plum', color: 'oklch(0.46 0.151 310)' },
  { id: 'indigo', label: 'Indigo', color: 'oklch(0.50 0.151 260)' },
  { id: 'ocean', label: 'Ocean', color: 'oklch(0.50 0.151 230)' },
  { id: 'teal', label: 'Teal', color: 'oklch(0.50 0.151 185)' },
  { id: 'forest', label: 'Forest', color: 'oklch(0.50 0.151 145)' },
  { id: 'amber', label: 'Amber', color: 'oklch(0.42 0.140 80)' },
  { id: 'slate', label: 'Slate', color: 'oklch(0.45 0.050 250)' },
]

const VALID_ACCENTS = new Set<string>(ACCENTS.map(a => a.id))

export function useAccent() {
  const [accent, setAccent] = useState<Accent>(() => {
    const stored = localStorage.getItem(ACCENT_KEY)
    if (stored && VALID_ACCENTS.has(stored)) return stored as Accent
    return 'coral'
  })

  useEffect(() => {
    if (accent === 'coral') {
      document.documentElement.removeAttribute('data-accent')
    } else {
      document.documentElement.setAttribute('data-accent', accent)
    }
    localStorage.setItem(ACCENT_KEY, accent)
  }, [accent])

  return { accent, setAccent, accents: ACCENTS }
}

export function AccentPicker({ accent, setAccent, accents }: { accent: Accent; setAccent: (a: Accent) => void; accents: typeof ACCENTS }) {
  return (
    <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="Accent color">
      {accents.map(a => (
        <button
          key={a.id}
          role="radio"
          aria-checked={accent === a.id}
          onClick={() => setAccent(a.id)}
          className={`group flex flex-col items-center gap-2 rounded-xl p-3 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${accent === a.id ? 'ring-2 ring-input-focus-ring bg-surface' : 'hover:bg-surface-hover'}`}
        >
          <span
            className={`inline-block h-8 w-8 rounded-full transition ${accent === a.id ? 'ring-2 ring-offset-2 ring-offset-bg ring-primary' : ''}`}
            style={{ backgroundColor: a.color }}
          />
          <span className={`text-xs font-medium ${accent === a.id ? 'text-ink' : 'text-muted'}`}>{a.label}</span>
        </button>
      ))}
    </div>
  )
}

/* ─── Theme Mode Selector ─── */
export function ThemeModeSelector({ theme, setTheme }: { theme: Theme; setTheme: (t: Theme) => void }) {
  const modes: { id: Theme; label: string; desc: string }[] = [
    { id: 'light', label: 'Light', desc: 'Bright interface for daytime use' },
    { id: 'dark', label: 'Dark', desc: 'Reduced brightness for low-light settings' },
    { id: 'system', label: 'System', desc: 'Follows your device preference' },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Theme mode">
      {modes.map(m => (
        <button
          key={m.id}
          role="radio"
          aria-checked={theme === m.id}
          onClick={() => setTheme(m.id)}
          className={`rounded-xl border p-4 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring text-left ${
            theme === m.id
              ? 'border-primary ring-2 ring-input-focus-ring bg-surface'
              : 'border-surface-border hover:bg-surface-hover'
          }`}
        >
          {/* Mini preview */}
          <div className={`rounded-lg p-2 mb-3 border border-surface-border ${
            m.id === 'light' ? 'bg-white text-gray-900'
            : m.id === 'dark' ? 'bg-gray-900 text-gray-100'
            : 'bg-gradient-to-r from-white to-gray-900 text-gray-600'
          }`}>
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-3 w-6 rounded"
                style={{ backgroundColor: 'oklch(0.50 0.151 var(--hue-primary, 40))' }}
              />
              <span className={`text-xs font-medium ${m.id === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Nav</span>
            </div>
            <div className="mt-1">
              <span className={`text-xs ${m.id === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Content line</span>
            </div>
          </div>
          <p className="text-sm font-semibold text-ink">{m.label}</p>
          <p className="text-xs text-muted mt-0.5">{m.desc}</p>
        </button>
      ))}
    </div>
  )
}

/* ─── Growth History Timeline ─── */
export function GrowthHistory({ logs }: { logs: GrowthLog[] }) {
  if (logs.length === 0) {
    return <p className="text-sm text-muted">No growth history yet.</p>
  }

  return (
    <ul className="space-y-3">
      {logs.map((log) => (
        <li key={log.id} className="flex items-start gap-3">
          <span className="mt-0.5 shrink-0 inline-flex items-center justify-center rounded-full h-6 w-6 bg-primary-light text-primary-text">
            <ArrowUpRight size={14} strokeWidth={1.5} />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm">
              {log.old_stage ? (
                <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${GROWTH_STAGES[log.old_stage].bg} ${GROWTH_STAGES[log.old_stage].text}`}>
                  {GROWTH_STAGES[log.old_stage].label}
                </span>
              ) : (
                <span className="inline-block rounded-full px-2 py-0.5 text-xs font-medium bg-surface text-muted">None</span>
              )}
              <span className="text-muted">→</span>
              <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${GROWTH_STAGES[log.new_stage].bg} ${GROWTH_STAGES[log.new_stage].text}`}>
                {GROWTH_STAGES[log.new_stage].label}
              </span>
            </div>
            {log.notes && <p className="mt-0.5 text-xs text-muted">{log.notes}</p>}
            <p className="mt-0.5 text-xs text-muted">
              {new Date(log.created_at).toLocaleDateString()}
              {log.changed_by && ` · by ${log.changed_by.name}`}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}

/* ─── Member Detail Modal ─── */
export function MemberDetailModal({ member, onClose, onEdit }: {
  member: Member
  onClose: () => void
  onEdit: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const { format, currency } = useCurrency()

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  function handleClose() {
    dialogRef.current?.close()
    onClose()
  }

  function handleEdit() {
    dialogRef.current?.close()
    onEdit()
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={handleClose}
      aria-label={`${member.name} details`}
      className="rounded-xl border border-surface-border bg-bg p-0 shadow-card backdrop:bg-ink/30 max-w-[480px] w-full m-auto"
    >
      <div className="px-6 py-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-ink">{member.name}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUSES[member.status].bg} ${STATUSES[member.status].text}`}>
                {STATUSES[member.status].label}
              </span>
              <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${GROWTH_STAGES[member.growth_stage].bg} ${GROWTH_STAGES[member.growth_stage].text}`}>
                {GROWTH_STAGES[member.growth_stage].label}
              </span>
            </div>
          </div>
          <button onClick={handleClose} className="rounded-lg p-1.5 text-muted hover:text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label="Close">
            <X size={20} strokeWidth={1.5} />
          </button>
        </div>

        {/* Contact */}
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-muted shrink-0 w-14">Phone</span>
            <span className="text-ink">{member.phone}</span>
          </div>
          {member.email && (
            <div className="flex items-center gap-2">
              <span className="text-muted shrink-0 w-14">Email</span>
              <span className="text-ink">{member.email}</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <span className="text-muted shrink-0 w-20">Household</span>
            <span className="text-ink">{member.household?.name ?? '—'}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted shrink-0 w-20">Group</span>
            <span className="text-ink">{member.group?.name ?? '—'}</span>
          </div>
          {member.leader && (
            <div className="flex items-center gap-2">
              <span className="text-muted shrink-0 w-20">Leader</span>
              <span className="text-ink">{member.leader.name}</span>
            </div>
          )}
          {member.disciples && member.disciples.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-muted shrink-0 w-20">Disciples</span>
              <span className="text-ink">{member.disciples.length} — {member.disciples.map(d => d.name).join(', ')}</span>
            </div>
          )}
          {member.attendance_summary && (
            <div className="flex items-center gap-2">
              <span className="text-muted shrink-0 w-20">Attendance</span>
              <span className="text-ink">{member.attendance_summary.recent_count} recent check-ins{member.attendance_summary.last_attended_at ? `, last ${fmtDate(member.attendance_summary.last_attended_at)}` : ''}</span>
            </div>
          )}
        </div>

        {member.giving_summary && (
          <div className="mt-4 grid gap-2 rounded-lg border border-surface-border bg-surface p-3 text-sm sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted">Giving records</p>
              <p className="font-semibold text-ink">{member.giving_summary.records_count}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Total recorded</p>
              <p className="font-semibold text-ink">{Object.entries(member.giving_summary.totals_by_currency).map(([iso, amt]) => iso === currency ? format(amt) : `${amt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${iso}`).join(' · ')}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Latest gift</p>
              <p className="font-semibold text-ink">{fmtDate(member.giving_summary.latest_given_at)}</p>
            </div>
          </div>
        )}

        {member.recent_events && member.recent_events.length > 0 && (
          <div className="mt-4 pt-4 border-t border-surface-divider">
            <h3 className="mb-2 text-sm font-semibold text-ink">Recent Attendance</h3>
            <div className="space-y-1.5 text-sm">
              {member.recent_events.map(event => (
                <div key={event.id} className="flex items-center justify-between gap-3 rounded-lg bg-surface px-3 py-2">
                  <span className="font-medium text-ink">{event.name}</span>
                  <span className="text-muted">{fmtDate(event.date)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Notes */}
        {member.notes && (
          <div className="mt-4 pt-4 border-t border-surface-divider">
            <h3 className="mb-1 text-sm font-semibold text-ink">Notes</h3>
            <p className="text-sm text-ink whitespace-pre-wrap">{member.notes}</p>
          </div>
        )}

        {/* Growth History */}
        {member.growth_logs && member.growth_logs.length > 0 && (
          <div className="mt-4 pt-4 border-t border-surface-divider">
            <h3 className="mb-3 text-sm font-semibold text-ink">Growth History</h3>
            <GrowthHistory logs={member.growth_logs} />
          </div>
        )}

        {/* Footer */}
        <div className="mt-5 pt-4 border-t border-surface-divider flex justify-end gap-2">
          <button onClick={handleClose} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
            Close
          </button>
          <button onClick={handleEdit} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
            <Pencil size={14} strokeWidth={1.5} />Edit
          </button>
        </div>
      </div>
    </dialog>
  )
}

/* ─── Form Modal ─── */
export function FormModal({ title, onClose, dirty, children }: {
  title: string
  onClose: () => void
  dirty?: boolean
  children: React.ReactNode
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [showDiscard, setShowDiscard] = useState(false)

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  // Intercept Escape before the dialog closes — cancel event is cancellable, close event is not
  useEffect(() => {
    if (!dirty) return
    const el = dialogRef.current
    if (!el) return
    function onCancel(e: Event) {
      e.preventDefault()
      setShowDiscard(true)
    }
    el.addEventListener('cancel', onCancel)
    return () => el.removeEventListener('cancel', onCancel)
  }, [dirty])

  function tryClose() {
    if (dirty) {
      setShowDiscard(true)
    } else {
      dialogRef.current?.close()
      onClose()
    }
  }

  function forceClose() {
    setShowDiscard(false)
    dialogRef.current?.close()
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={() => { if (!showDiscard) onClose() }}
      aria-label={title}
      className="rounded-xl border border-surface-border bg-bg p-0 shadow-card backdrop:bg-ink/30 max-w-[480px] w-full m-auto"
    >
      <div className="px-6 py-4 flex items-center justify-between border-b border-surface-divider">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        <button onClick={tryClose} className="rounded-lg p-1.5 text-muted hover:text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label="Close">
          <X size={18} strokeWidth={1.5} />
        </button>
      </div>
      <div className="px-6 py-4 max-h-[85vh] overflow-y-auto">
        {children}
      </div>
      {showDiscard && (
        <div className="border-t border-surface-divider px-6 py-4 bg-surface">
          <p className="text-sm text-ink">You have unsaved changes. Discard them?</p>
          <div className="mt-3 flex justify-end gap-2">
            <button onClick={() => setShowDiscard(false)} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Keep editing</button>
            <button onClick={forceClose} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Discard changes</button>
          </div>
        </div>
      )}
    </dialog>
  )
}

/* ─── Searchable Select ─── */
const SELECT_PAGE_SIZE = 15

export function SearchableSelect({ items, value, onChange, label, inputId }: {
  items: Array<{ id: number; name: string }>
  value: number | null
  onChange: (id: number | null) => void
  label: string
  inputId: string
}) {
  const [search, setSearch] = useState('')
  const [offset, setOffset] = useState(0)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const selected = items.find(i => i.id === value)
  const filtered = search
    ? items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()))
    : items

  useEffect(() => {
    function outside(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', outside)
    return () => document.removeEventListener('mousedown', outside)
  }, [])

  useEffect(() => { setOffset(0) }, [search])

  function pick(id: number | null) {
    onChange(id)
    setSearch(id ? (items.find(i => i.id === id)?.name ?? '') : '')
    setOpen(false)
  }

  const visible = filtered.slice(offset, offset + SELECT_PAGE_SIZE)
  const hasMore = filtered.length > offset + SELECT_PAGE_SIZE

  useEffect(() => {
    if (value && !search) setSearch(items.find(i => i.id === value)?.name ?? '')
  }, [value]) // ponytail: intentional — items is stable after initial fetch

  return (
    <div ref={ref} className="relative">
      <label htmlFor={inputId} className="mb-1 block text-sm font-medium text-ink">{label}</label>
      <div className="relative">
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${inputId}-listbox`}
          aria-autocomplete="list"
          value={selected && !open ? selected.name : search}
          onChange={e => { setSearch(e.target.value); setOpen(true); onChange(items.find(m => m.name === e.target.value)?.id ?? null) }}
          onFocus={() => setOpen(true)}
          placeholder="Search or type name…"
          className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
        />
        {value && (
          <button type="button" onClick={() => pick(null)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label="Clear selection">
            <X size={16} strokeWidth={1.5} />
          </button>
        )}
      </div>
      {open && filtered.length > 0 && (
        <div id={`${inputId}-listbox`} role="listbox" aria-label={label} className="absolute z-50 mt-1 w-full max-h-[15rem] overflow-y-auto rounded-lg border border-input-border bg-bg shadow-lg">
          {visible.map(item => (
            <button
              key={item.id}
              type="button"
              role="option"
              aria-selected={item.id === value}
              onClick={() => pick(item.id)}
              className={`w-full text-left px-3 py-2.5 text-sm hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${item.id === value ? 'bg-primary-light text-primary-text font-medium' : 'text-ink'}`}
            >
              {item.name}
            </button>
          ))}
          {hasMore && (
            <button
              type="button"
              onClick={() => setOffset(prev => prev + SELECT_PAGE_SIZE)}
              className="w-full px-3 py-2.5 text-xs text-muted hover:text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
            >
              Load more…
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/* ─── Sortable Table Header ─── */
export function SortHeader({ label, sortBy, sortKey, sortDir, onSort }: {
  label: string
  sortBy: string
  sortKey: string
  sortDir: 'asc' | 'desc'
  onSort: (key: string) => void
}) {
  const active = sortKey === sortBy
  const ariaDir = !active ? 'none' : sortDir === 'asc' ? 'ascending' : 'descending'
  return (
    <th scope="col" className="px-4 py-3 text-left font-medium text-muted" aria-sort={ariaDir}>
      <button onClick={() => onSort(sortBy)} className="inline-flex items-center gap-1 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded">
        {label} <ArrowUpDown size={12} strokeWidth={1.5} className={active ? 'text-primary' : 'text-muted'} />
      </button>
    </th>
  )
}

/* ─── Format ISO date to locale string ─── */
export function fmtDate(iso: string | null | undefined) {
  if (!iso) return '—'
  // ponytail: backend may send date-only OR full datetime; strip time if already present
  const d = new Date(iso.includes('T') ? iso : iso + 'T00:00:00')
  return isNaN(d.getTime()) ? '—' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

/* ─── Reusable Table & Head ─── */
interface TableProps extends React.HTMLAttributes<HTMLDivElement> {
  maxHeightClassName?: string
  children: React.ReactNode
}

export const Table = forwardRef<HTMLDivElement, TableProps>(
  ({ children, maxHeightClassName, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={`hidden sm:block overflow-x-auto rounded-xl border border-surface-border bg-bg shadow-card ${maxHeightClassName ?? ''} ${className ?? ''}`}
        {...props}
      >
        <table className="w-full text-sm">
          {children}
        </table>
      </div>
    )
  }
)
Table.displayName = 'Table'

export function TableHead({ children, sticky }: { children: React.ReactNode; sticky?: boolean }) {
  return (
    <thead className={`border-b border-surface-divider bg-surface ${sticky ? 'sticky top-0 z-10' : ''}`}>
      {children}
    </thead>
  )
}

/* ─── Currency Context & Converter ─── */
export type Currency = 'USD' | 'EUR' | 'GBP' | 'SGD' | 'PHP'

const CURRENCY_SYMBOLS: Record<Currency, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  SGD: 'S$',
  PHP: '₱',
}

const VALID_CURRENCIES = new Set<string>(['USD', 'EUR', 'GBP', 'SGD', 'PHP'])

// ponytail: module-level cache — Intl.NumberFormat construction is expensive.
const _fmtCache = new Map<string, Intl.NumberFormat>()
export function formatCurrency(amount: number, iso: string): string {
  let f = _fmtCache.get(iso)
  if (!f) {
    f = new Intl.NumberFormat(undefined, { style: 'currency', currency: iso, minimumFractionDigits: 2, maximumFractionDigits: 2 })
    _fmtCache.set(iso, f)
  }
  return f.format(amount)
}

// ponytail: fallback rates if fetch fails. Rates are relative to USD.
const FALLBACK_RATES: Record<Currency, number> = {
  USD: 1.0, EUR: 0.92, GBP: 0.79, SGD: 1.35, PHP: 58.5,
}

export const CURRENCY_OPTIONS: { id: Currency; name: string }[] = [
  { id: 'USD', name: 'US Dollar' },
  { id: 'EUR', name: 'Euro' },
  { id: 'GBP', name: 'British Pound' },
  { id: 'SGD', name: 'Singapore Dollar' },
  { id: 'PHP', name: 'Philippine Peso' },
]

interface CurrencyContextType {
  currency: Currency
  setCurrency: (c: Currency) => void
  symbol: string
  format: (amount: number) => string
  rates: Record<Currency, number>
  convert: (amount: number, from: Currency, to: Currency) => number
}

const CurrencyContext = createContext<CurrencyContextType | null>(null)

export function CurrencyProvider({ token, children }: { token?: string; children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<Currency>(() => {
    const stored = localStorage.getItem('church_portal_currency')
    return (stored as Currency) || 'USD'
  })

  const [rates, setRates] = useState<Record<Currency, number>>(() => {
    const stored = localStorage.getItem('church_portal_rates')
    if (stored) { try { return JSON.parse(stored) } catch { /* ignore */ } }
    return FALLBACK_RATES
  })

  // ponytail: fetch live rates once on mount. No sync UI — rates are display-only.
  useEffect(() => {
    fetch('https://open.er-api.com/v6/latest/USD')
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(data => {
        if (!data?.rates) return
        const next: Record<Currency, number> = {
          USD: 1.0,
          EUR: data.rates.EUR || FALLBACK_RATES.EUR,
          GBP: data.rates.GBP || FALLBACK_RATES.GBP,
          SGD: data.rates.SGD || FALLBACK_RATES.SGD,
          PHP: data.rates.PHP || FALLBACK_RATES.PHP,
        }
        setRates(next)
        localStorage.setItem('church_portal_rates', JSON.stringify(next))
      })
      .catch(() => { /* keep fallback */ })
  }, [])

  // ponytail: on mount, fetch server default_currency so the DB setting is the source
  // of truth. We only apply it if it differs from localStorage (avoids flicker).
  useEffect(() => {
    if (!token) return
    fetchSettings(token)
      .then((s) => {
        if (s.default_currency && VALID_CURRENCIES.has(s.default_currency as Currency)) {
          const serverCurrency = s.default_currency as Currency
          setCurrencyState(serverCurrency)
          localStorage.setItem('church_portal_currency', serverCurrency)
        }
      })
      .catch(() => { /* offline/error — keep localStorage value */ })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const symbol = CURRENCY_SYMBOLS[currency] || '$'

  // ponytail: amounts are stored as-entered in their original currency_iso —
  // no exchange-rate conversion. format() just prepends the church's currency symbol.
  const format = useCallback((amount: number) => {
    return `${symbol}${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }, [symbol])

  // ponytail: convert via USD cross-rate. amount * (rate_to / rate_from)
  const convert = useCallback((amount: number, from: Currency, to: Currency) => {
    return amount * (rates[to] || 1) / (rates[from] || 1)
  }, [rates])

  const value = useMemo(() => ({
    currency,
    setCurrency: (c: Currency) => {
      setCurrencyState(c)
      localStorage.setItem('church_portal_currency', c)
      if (token) {
        updateSettings(token, { default_currency: c }).catch(() => { /* non-critical */ })
      }
    },
    symbol,
    format,
    rates,
    convert,
  }), [currency, symbol, format, rates, convert, token])

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  )
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext)
  if (!ctx) throw new Error('useCurrency must be used within CurrencyProvider')
  return ctx
}

export function CurrencySelector() {
  const { currency, setCurrency } = useCurrency()

  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3" role="radiogroup" aria-label="Currency selection">
      {CURRENCY_OPTIONS.map(c => {
        const isSelected = currency === c.id
        const sym = CURRENCY_SYMBOLS[c.id]

        return (
          <button
            key={c.id}
            role="radio"
            aria-checked={isSelected}
            onClick={() => setCurrency(c.id)}
            className={`rounded-xl border p-4 transition text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
              isSelected
                ? 'border-primary ring-2 ring-input-focus-ring bg-surface'
                : 'border-surface-border hover:bg-surface-hover'
            }`}
          >
            <p className="text-sm font-semibold text-ink">{c.id}</p>
            <p className="text-2xl font-bold text-primary mt-1">{sym}</p>
            <p className="text-xs text-muted mt-2 truncate" title={c.name}>{c.name}</p>
          </button>
        )
      })}
    </div>
  )
}

/* ─── Import Button ─── */
export function ImportButton({ token, resource, onDone, toast }: {
  token: string
  resource: string
  onDone: () => void
  toast: (message: string) => void
}) {
  const [loading, setLoading] = useState(false)

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setLoading(true)
    try {
      const rows = JSON.parse(await file.text())
      if (!Array.isArray(rows)) throw new Error('JSON must be an array of objects')
      const result = await importData(token, resource, rows)
      toast(`Imported ${result.imported} record${result.imported === 1 ? '' : 's'}`)
      if (result.errors.length > 0) {
        toast(`${result.errors.length} row${result.errors.length === 1 ? '' : 's'} failed — check console for details`)
        console.error('Import errors:', result.errors)
      }
      onDone()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Import failed')
    } finally {
      setLoading(false)
      e.target.value = ''
    }
  }

  return (
    <label className="inline-flex items-center gap-1.5 rounded-lg border border-input-border bg-bg px-4 py-2 text-sm font-medium text-ink hover:bg-input-border/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring cursor-pointer">
      {loading ? <Loader2 size={18} strokeWidth={1.5} className="animate-spin" /> : <Upload size={18} strokeWidth={1.5} />}
      {loading ? 'Importing…' : 'Import JSON'}
      <input type="file" accept=".json" className="hidden" onChange={handleFile} disabled={loading} />
    </label>
  )
}

/* ─── Export Button ─── */
// ponytail: strips nested objects/arrays so output is flat fillable fields — round-trip safe with ImportButton
export function ExportButton({ data, filename, disabled }: {
  data: object[]
  filename: string
  disabled?: boolean
}) {
  function handleExport() {
    const flat = data.map(row =>
      Object.fromEntries(
        Object.entries(row as Record<string, unknown>)
          .filter(([, v]) => v === null || typeof v !== 'object')
      )
    )
    const blob = new Blob([JSON.stringify(flat, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <button onClick={handleExport} disabled={disabled || data.length === 0} className="inline-flex items-center gap-1.5 rounded-lg border border-input-border bg-bg px-4 py-2 text-sm font-medium text-ink hover:bg-input-border/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-50 disabled:cursor-not-allowed">
      <Download size={18} strokeWidth={1.5} />
      Export JSON
    </button>
  )
}

