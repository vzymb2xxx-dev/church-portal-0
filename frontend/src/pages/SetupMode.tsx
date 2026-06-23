import { useState } from 'react'
import {
  createMember,
  createGroup,
  createHousehold,
  updateSettings,
  loadDemoData,
  type AppSettings,
  type GivingRecord,
} from '../lib/api'
import {
  useAccent,
  useTheme,
  ThemeToggle,
  ErrorBanner,
  AccentPicker,
} from '../lib/ui'
import {
  Building,
  User,
  Users,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Loader2,
} from 'lucide-react'

interface SetupModeProps {
  token: string
  settings?: AppSettings
  onSetupComplete: (settings: AppSettings) => void
}

export function SetupMode({ token, onSetupComplete }: SetupModeProps) {
  const { accent, setAccent, accents } = useAccent()
  const { theme, cycleTheme } = useTheme()

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Step 1: Identity
  const [churchName, setChurchName] = useState('')
  const [currency, setCurrency] = useState<GivingRecord['currency_iso']>('USD')

  // Step 2: Senior Leader
  const [leaderName, setLeaderName] = useState('')
  const [leaderPhone, setLeaderPhone] = useState('')
  const [leaderEmail, setLeaderEmail] = useState('')
  const [householdName, setHouseholdName] = useState('')

  // Step 3: First Small Group
  const [groupName, setGroupName] = useState('')
  const [groupDesc, setGroupDesc] = useState('')

  async function handleLoadDemoData() {
    setError('')
    setLoading(true)
    try {
      const newSettings = await loadDemoData(token)
      onSetupComplete(newSettings)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load demo data')
      setLoading(false)
    }
  }

  async function handleFinishSetup() {
    setError('')
    setLoading(true)
    try {
      // 1. Update basic settings: name, currency, and mark setup completed
      const updated = await updateSettings(token, {
        church_name: churchName,
        default_currency: currency,
        setup_completed: 'true',
        demo_data_loaded: 'false',
      })

      // 2. Create the first leader (member status = member, growth_stage = leader_ready)
      const leader = await createMember(token, {
        name: leaderName,
        phone: leaderPhone,
        email: leaderEmail || null,
        status: 'member',
        growth_stage: 'leader_ready',
        notes: 'Senior Pastor / Main coordinator created during church setup.',
      })

      if (householdName) {
        await createHousehold(token, {
          name: householdName,
          phone: leaderPhone,
          member_ids: [leader.id],
        })
      }

      // 3. Create the first small group led by this leader
      await createGroup(token, {
        name: groupName,
        coordinator_id: leader.id,
        description: groupDesc || 'First small group.',
      })

      // Complete setup
      onSetupComplete(updated)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Setup failed. Please check your inputs.')
      setLoading(false)
    }
  }

  const stepClasses = (s: number) => {
    if (step === s) return 'border-primary text-primary font-semibold'
    if (step > s) return 'border-success text-success-text bg-success-light'
    return 'border-surface-border text-muted'
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12 bg-surface transition-colors duration-200">
      {/* Floating Theme Toggle */}
      <div className="absolute top-4 right-4">
        <ThemeToggle theme={theme} cycleTheme={cycleTheme} />
      </div>

      <div className="w-full max-w-2xl rounded-2xl border border-surface-border bg-bg p-6 sm:p-8 shadow-card relative overflow-hidden transition-all">
        {/* Decorative corner indicator */}
        <div className="absolute top-0 right-0 h-24 w-24 bg-primary-light/30 rounded-bl-full pointer-events-none transition-colors" />

        {/* Wizard Header */}
        <div className="mb-8 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-light text-primary-text text-xs font-semibold uppercase tracking-wider mb-2">
            <Sparkles size={12} />
            Getting Started
          </div>
          <h1 className="text-3xl font-bold text-ink">Configure Your Church</h1>
          <p className="mt-1.5 text-sm text-muted">
            Start with the church, senior leader, first household, and first cell group.
          </p>
          <div className="mt-4 grid gap-2 text-xs text-muted sm:grid-cols-5">
            {['Church', 'Users/Roles', 'People & Families', 'Groups', 'Attendance'].map((label, index) => (
              <span key={label} className={`rounded-full border px-2 py-1 text-center ${index === 0 ? 'border-primary bg-primary-light text-primary-text' : 'border-surface-border bg-surface'}`}>{label}</span>
            ))}
          </div>
        </div>

        {/* Progress Bar */}
        <nav aria-label="Progress" className="mb-8">
          <ol className="grid grid-cols-3 gap-2 text-center text-xs font-medium text-muted list-none p-0 m-0">
            <li className="flex flex-col items-center gap-2" aria-current={step === 1 ? 'step' : undefined}>
              <span className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm transition-all duration-300 ${stepClasses(1)}`}>
                {step > 1 ? <CheckCircle2 size={16} /> : 1}
              </span>
              <span className={step === 1 ? 'text-ink font-semibold' : ''}>Church Identity</span>
            </li>
            <li className="flex flex-col items-center gap-2" aria-current={step === 2 ? 'step' : undefined}>
              <span className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm transition-all duration-300 ${stepClasses(2)}`}>
                {step > 2 ? <CheckCircle2 size={16} /> : 2}
              </span>
              <span className={step === 2 ? 'text-ink font-semibold' : ''}>Senior Leader</span>
            </li>
            <li className="flex flex-col items-center gap-2" aria-current={step === 3 ? 'step' : undefined}>
              <span className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm transition-all duration-300 ${stepClasses(3)}`}>
                3
              </span>
              <span className={step === 3 ? 'text-ink font-semibold' : ''}>First Group</span>
            </li>
          </ol>
        </nav>

        {/* Error Message */}
        {error && (
          <div className="mb-6">
            <ErrorBanner message={error} />
          </div>
        )}

        {/* Step Contents */}
        <div className="mb-8 min-h-[220px]">
          {step === 1 && (
            <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex items-center gap-2 pb-2 border-b border-surface-border">
                <Building className="text-primary" size={20} />
                <h2 className="text-base font-bold text-ink">Step 1: Brand & Identity</h2>
              </div>
              <div className="space-y-4">
                <div>
                  <label htmlFor="church-name" className="mb-1 block text-sm font-medium text-ink">Church Name</label>
                  <input
                    id="church-name"
                    type="text"
                    value={churchName}
                    onChange={(e) => setChurchName(e.target.value)}
                    placeholder="e.g. Grace Community Church"
                    className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
                    required
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="church-currency" className="mb-1 block text-sm font-medium text-ink">Default Currency</label>
                    <select
                      id="church-currency"
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value as GivingRecord['currency_iso'])}
                      className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
                    >
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                      <option value="SGD">SGD (S$)</option>
                      <option value="PHP">PHP (₱)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-3 block text-sm font-medium text-ink">Theme Accent</label>
                    <AccentPicker accent={accent} setAccent={setAccent} accents={accents} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex items-center gap-2 pb-2 border-b border-surface-border">
                <User className="text-primary" size={20} />
                <h2 className="text-base font-bold text-ink">Step 2: Senior Leader Setup</h2>
              </div>
              <p className="text-xs text-muted">
                Every church needs an administrator or pastor who coordinates the network.
                This person will be created as a Leader-ready Member in the portal.
              </p>
              <div className="space-y-4">
                <div>
                  <label htmlFor="leader-name" className="mb-1 block text-sm font-medium text-ink">Full Name</label>
                  <input
                    id="leader-name"
                    type="text"
                    value={leaderName}
                    onChange={(e) => setLeaderName(e.target.value)}
                    placeholder="e.g. Pastor John Doe"
                    className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
                    required
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="leader-phone" className="mb-1 block text-sm font-medium text-ink">Phone Number</label>
                    <input
                      id="leader-phone"
                      type="tel"
                      value={leaderPhone}
                      onChange={(e) => setLeaderPhone(e.target.value)}
                      placeholder="e.g. +1 555-0199"
                      className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="leader-email" className="mb-1 block text-sm font-medium text-ink">Email (Optional)</label>
                    <input
                      id="leader-email"
                      type="email"
                      value={leaderEmail}
                      onChange={(e) => setLeaderEmail(e.target.value)}
                      placeholder="e.g. leader@mychurch.com"
                      className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="household-name" className="mb-1 block text-sm font-medium text-ink">Household Name (Optional)</label>
                  <input
                    id="household-name"
                    type="text"
                    value={householdName}
                    onChange={(e) => setHouseholdName(e.target.value)}
                    placeholder="e.g. Doe Household"
                    className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex items-center gap-2 pb-2 border-b border-surface-border">
                <Users className="text-primary" size={20} />
                <h2 className="text-base font-bold text-ink">Step 3: Initial Cell Group</h2>
              </div>
              <p className="text-xs text-muted">
                Small groups form the backbone of the G12 model. We'll set up your first cell group and assign the leader we just defined.
              </p>
              <div className="space-y-4">
                <div>
                  <label htmlFor="group-name" className="mb-1 block text-sm font-medium text-ink">Cell Group Name</label>
                  <input
                    id="group-name"
                    type="text"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="e.g. Sunday Morning Fellowship"
                    className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="group-desc" className="mb-1 block text-sm font-medium text-ink">Description (Optional)</label>
                  <textarea
                    id="group-desc"
                    value={groupDesc}
                    onChange={(e) => setGroupDesc(e.target.value)}
                    placeholder="Brief description of when this group meets, its purpose, etc."
                    className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring min-h-[80px] resize-y max-h-[160px]"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Wizard Footer Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-surface-border pt-6 mt-6">
          {/* Quick-start options */}
          <div className="flex items-center">
            {step === 1 && (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={handleLoadDemoData}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 text-xs text-primary hover:text-primary-hover font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-lg disabled:opacity-60"
                >
                  <Sparkles size={14} />
                  Quick-start: Load Demo Data
                </button>
                <p className="max-w-xs text-xs text-muted">Demo data is for learning the app. Reset before entering real church records.</p>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 ml-auto w-full sm:w-auto">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                disabled={loading}
                className="inline-flex items-center justify-center min-h-[44px] gap-1.5 rounded-lg border border-surface-border px-4 py-2 text-sm font-medium text-ink hover:bg-surface-hover transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60"
              >
                Back
              </button>
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                disabled={
                  loading ||
                  (step === 1 && !churchName) ||
                  (step === 2 && (!leaderName || !leaderPhone))
                }
                className="inline-flex items-center justify-center min-h-[44px] gap-1.5 rounded-lg bg-primary px-5 py-2 text-sm font-medium text-bg hover:bg-primary-hover transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60"
              >
                Next
                <ArrowRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinishSetup}
                disabled={loading || !groupName}
                className="inline-flex items-center justify-center min-h-[44px] gap-1.5 rounded-lg bg-primary px-6 py-2.5 text-sm font-medium text-bg hover:bg-primary-hover transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={16} />
                    Finalizing…
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} />
                    Finish Setup
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
