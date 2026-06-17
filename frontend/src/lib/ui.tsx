import { useState, useEffect, useRef, useCallback } from 'react'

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
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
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
    <dialog ref={dialogRef} onClose={onCancel} className="rounded-xl border border-surface-border bg-bg p-6 shadow-card backdrop:bg-ink/30">
      <p className="text-sm text-ink">{message}</p>
      <div className="mt-4 flex justify-end gap-2">
        <button onClick={onCancel} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Cancel</button>
        <button onClick={onConfirm} className="rounded-lg bg-error px-4 py-2 text-sm font-medium text-bg hover:bg-error/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Delete</button>
      </div>
    </dialog>
  )
}

/* ─── Inline Error Banner ─── */
export function ErrorBanner({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  return (
    <div className="rounded-lg bg-error-light px-3 py-2 text-sm text-error-text flex items-center justify-between">
      <span>{message}</span>
      {onDismiss && (
        <button onClick={onDismiss} className="ml-2 text-error-text hover:text-error font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label="Dismiss error">✕</button>
      )}
    </div>
  )
}

/* ─── Field Error ─── */
export function FieldError({ message, id }: { message?: string; id?: string }) {
  if (!message) return null
  return <p id={id} className="mt-1 text-xs text-error-text">{message}</p>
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
      // not JSON — fall through
    }
  }
  return {}
}
