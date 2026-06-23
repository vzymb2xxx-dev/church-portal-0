import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { canManageSetup, resetChurch, type AppSettings, type User } from '../lib/api'
import { useTheme, useAccent, ThemeModeSelector, AccentPicker, CurrencySelector, ConfirmDialog } from '../lib/ui'
import { DatabaseBackup, Loader2, ShieldCheck, Trash2 } from 'lucide-react'

export function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const { accent, setAccent, accents } = useAccent()
  const { token, user, settings, setSettings } = useOutletContext<{
    token: string
    user: User
    settings: AppSettings
    setSettings: (s: AppSettings) => void
  }>()

  const [showConfirm, setShowConfirm] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [error, setError] = useState('')

  async function handleResetChurch() {
    setShowConfirm(false)
    setResetting(true)
    setError('')
    try {
      const res = await resetChurch(token)
      // Update app settings state, which triggers SetupMode rendering since setup_completed will be 'false'
      setSettings(res.settings)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset church data')
      setResetting(false)
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-ink">Settings</h1>
        {resetting && (
          <span className="flex items-center gap-1 text-xs text-muted">
            <Loader2 className="animate-spin" size={14} />
            Resetting church space…
          </span>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-error-light px-3 py-2 text-sm text-error-text">
          {error}
        </p>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold text-ink">Appearance</h2>
        <ThemeModeSelector theme={theme} setTheme={setTheme} />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-ink">Accent color</h2>
        <AccentPicker accent={accent} setAccent={setAccent} accents={accents} />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-ink">Currency symbol</h2>
        <CurrencySelector />
      </section>

      <section className="border-t border-surface-divider pt-8">
        <h2 className="mb-3 text-sm font-semibold text-ink">Trust & Backup</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-surface-border bg-bg p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink"><ShieldCheck size={16} strokeWidth={1.5} />Data privacy</div>
            <p className="text-xs leading-5 text-muted">Giving records are visible only to Super Admin, Head Pastor, and Finance Staff. Leaders can work with ministry records without seeing financial details.</p>
          </div>
          <div className="rounded-xl border border-surface-border bg-bg p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink"><DatabaseBackup size={16} strokeWidth={1.5} />Backup habit</div>
            <p className="text-xs leading-5 text-muted">Before weekly use, back up the database from the local church server. CSV exports can be added next for spreadsheet handoff.</p>
          </div>
        </div>
        {settings.demo_data_loaded === 'true' && (
          <p className="mt-3 rounded-lg bg-warning-light px-3 py-2 text-xs font-medium text-warning-text">Demo data is loaded. Reset before entering real church records.</p>
        )}
      </section>

      {canManageSetup(user) && (
        <section className="border-t border-surface-divider pt-8">
          <h2 className="mb-2 text-sm font-semibold text-error-text">Danger Zone</h2>
          <p className="mb-4 text-xs text-muted max-w-xl">
            Want to start fresh or configure a new church? This will delete all households, members, groups, events, giving records, and growth logs. User accounts are preserved, and the system will enter Setup Mode.
          </p>
          <button
            type="button"
            onClick={() => setShowConfirm(true)}
            disabled={resetting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-error-light bg-error-light px-4 py-2 text-sm font-medium text-error-text hover:bg-error-hover hover:text-bg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error disabled:opacity-60"
          >
            <Trash2 size={16} />
            Reset & Create New Church
          </button>
      </section>
      )}

      {showConfirm && (
        <ConfirmDialog
          message="Are you absolutely sure you want to delete all members, groups, events, and transactional records to set up a new church? This action is permanent and cannot be undone."
          onConfirm={handleResetChurch}
          onCancel={() => setShowConfirm(false)}
        />
      )}
    </div>
  )
}
