import { useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { createPrayerRequest, type PrayerCategory, type PrayerRequestPayload } from '../lib/api'
import { FieldError, parseValidationErrors } from '../lib/ui'
import { Heart, CheckCircle2, Sparkles, HeartPulse, Home, Briefcase, DollarSign, Cross, MessageCircle, Leaf } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

const CATEGORIES: { value: PrayerCategory; label: string; icon: LucideIcon }[] = [
  { value: 'healing',    label: 'Healing',    icon: HeartPulse    },
  { value: 'family',     label: 'Family',     icon: Home          },
  { value: 'employment', label: 'Employment', icon: Briefcase     },
  { value: 'financial',  label: 'Financial',  icon: DollarSign    },
  { value: 'salvation',  label: 'Salvation',  icon: Cross         },
  { value: 'counseling', label: 'Counseling', icon: MessageCircle },
  { value: 'other',      label: 'Other',      icon: Leaf          },
]

const ENCOURAGEMENTS = [
  "Your prayer has been received. Our team will hold you in prayer. You are not alone.",
  "We've received your request. The church is standing with you in this. Be encouraged.",
  "Thank you for trusting us with this. Heaven hears, and so do we. We're praying for you.",
  "Your request is in loving hands. May you feel peace as you wait on God's answer.",
  "We're grateful you shared this with us. Our prayer team will lift you up today.",
]

export function GuestPrayerPage() {
  const { token } = useOutletContext<{ token: string }>()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<PrayerCategory>('other')
  const [saving, setSaving] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitted, setSubmitted] = useState(false)
  const [encouragement] = useState(
    () => ENCOURAGEMENTS[Math.floor(Math.random() * ENCOURAGEMENTS.length)]
  )
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [countdown, setCountdown] = useState(8)

  // Auto-reset after success so guest can submit another
  useEffect(() => {
    if (!submitted) return
    let remaining = 8
    const interval = setInterval(() => {
      remaining -= 1
      setCountdown(remaining)
      if (remaining <= 0) {
        clearInterval(interval)
        setSubmitted(false)
        setTitle('')
        setDescription('')
        setCategory('other')
        setCountdown(8)
      }
    }, 1000)
    closeTimerRef.current = interval
    return () => clearInterval(interval)
  }, [submitted])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFieldErrors({})
    if (!title.trim()) {
      setFieldErrors({ title: 'Please describe your prayer request.' })
      return
    }
    setSaving(true)
    try {
      const payload: PrayerRequestPayload = {
        title: title.trim(),
        description: description.trim() || null,
        category,
        priority: 'normal',
        status: 'open',
        is_confidential: false,
      }
      await createPrayerRequest(token, payload)
      setSubmitted(true)
    } catch (err) {
      const parsed = parseValidationErrors(err)
      if (Object.keys(parsed).length > 0) {
        setFieldErrors(parsed)
      } else {
        setFieldErrors({ _form: err instanceof Error ? err.message : 'Failed to submit. Please try again.' })
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      {/* Header */}
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary shadow-sm">
          <Heart size={28} strokeWidth={1.5} />
        </div>
        <h1 className="text-xl font-bold text-ink">Share a Prayer Request</h1>
        <p className="mt-1.5 text-sm text-muted">
          Let the church carry this with you. Our prayer team reviews every request with care.
        </p>
      </div>

      {submitted ? (
        /* ── Success Card ── */
        <div className="rounded-2xl border border-success-light bg-success-light px-6 py-8 text-center shadow-card">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success text-bg shadow">
            <CheckCircle2 size={32} strokeWidth={1.5} />
          </div>
          <h2 className="text-lg font-bold text-success-text">Prayer Request Received</h2>
          <p className="mt-3 text-sm leading-relaxed text-success-text/80">{encouragement}</p>
          <div className="mt-6 flex items-center justify-center gap-1.5 text-xs text-success-text/60">
            <Sparkles size={12} strokeWidth={1.5} />
            <span>This will close in {countdown}s — or submit another below</span>
          </div>
          <button
            onClick={() => {
              if (closeTimerRef.current) clearInterval(closeTimerRef.current)
              setSubmitted(false)
              setTitle('')
              setDescription('')
              setCategory('other')
              setCountdown(8)
            }}
            className="mt-4 rounded-lg border border-success/30 bg-bg px-4 py-2 text-sm font-medium text-success-text transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
          >
            Submit another request
          </button>
        </div>
      ) : (
        /* ── Form ── */
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-surface-border bg-bg p-6 shadow-card space-y-5"
        >
          {fieldErrors._form && (
            <div role="alert" className="rounded-lg bg-error-light px-3 py-2 text-sm text-error-text">
              {fieldErrors._form}
            </div>
          )}

          {/* Category pills */}
          <div>
            <p className="mb-2 text-sm font-medium text-ink">Category</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Prayer category">
              {CATEGORIES.map(c => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setCategory(c.value)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
                    category === c.value
                      ? 'bg-primary text-bg shadow-sm'
                      : 'bg-surface text-muted hover:bg-surface-hover hover:text-ink'
                  }`}
                >
                  <c.icon size={14} strokeWidth={1.5} aria-hidden="true" />
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div>
            <label htmlFor="prayer-title" className="mb-1 block text-sm font-medium text-ink">
              Prayer request <span className="text-error">*</span>
            </label>
            <input
              id="prayer-title"
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Praying for healing for my mother…"
              maxLength={255}
              className={`w-full rounded-lg border bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${
                fieldErrors.title ? 'border-error' : 'border-input-border'
              }`}
              aria-describedby={fieldErrors.title ? 'prayer-title-error' : undefined}
            />
            <FieldError message={fieldErrors.title} id="prayer-title-error" />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="prayer-desc" className="mb-1 block text-sm font-medium text-ink">
              More details <span className="text-muted text-xs font-normal">(optional)</span>
            </label>
            <textarea
              id="prayer-desc"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Share more context if you'd like…"
              rows={4}
              className="w-full rounded-lg border border-input-border bg-bg px-3 py-2.5 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring resize-none"
            />
          </div>

          <p className="text-xs text-muted">
            Your request will be handled with care and confidentiality by our pastoral team.
          </p>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-bg transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60"
          >
            <Heart size={16} strokeWidth={1.5} />
            {saving ? 'Submitting…' : 'Submit Prayer Request'}
          </button>
        </form>
      )}
    </div>
  )
}
