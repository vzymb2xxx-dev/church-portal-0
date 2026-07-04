import { useState, useEffect } from 'react'
import { useOutletContext } from 'react-router-dom'
import { canViewGiving, createGivingRecord, fetchGivingRecords, type User, type GivingRecord, type GivingStatus, type PaginatedResponse } from '../lib/api'
import { FormModal, TableEmpty, ErrorBanner, FieldError, parseValidationErrors, useToast, useCurrency, formatCurrency } from '../lib/ui'
import { DepartmentPage, type DeptTabGroup } from '../lib/DepartmentPage'
import { Heart, ClipboardList, ChevronLeft, ChevronRight } from 'lucide-react'
import { parseDonorName, parsePaymentMethod, buildDonationPayload, validateDonationAmount, validateFieldLength, validateDonationDate } from '../lib/donate-helpers'

type DonateTab = 'info' | 'log'

function DonationInfoSection({ onOpenForm }: { onOpenForm: () => void }) {
  const [gcashError, setGcashError] = useState(false)
  const [mayaError, setMayaError] = useState(false)

  return (
    <div className="space-y-8">
      {/* QR Codes */}
      <div className="flex flex-col sm:flex-row gap-6">
        <figure className="flex flex-col items-center gap-2">
          {gcashError ? (
            <div
              role="img"
              aria-label="GCash QR Code (unavailable)"
              className="flex h-[200px] w-[200px] items-center justify-center rounded-lg border border-border bg-surface-secondary text-sm font-medium text-muted">
              GCash
            </div>
          ) : (
            <img
              src="/qr-gcash.png"
              alt="GCash QR Code"
              className="h-[200px] w-[200px] rounded-lg border border-border object-contain"
              onError={() => setGcashError(true)}
            />
          )}
          <figcaption className="text-sm font-medium text-default">GCash</figcaption>
        </figure>

        <figure className="flex flex-col items-center gap-2">
          {mayaError ? (
            <div
              role="img"
              aria-label="Maya QR Code (unavailable)"
              className="flex h-[200px] w-[200px] items-center justify-center rounded-lg border border-border bg-surface-secondary text-sm font-medium text-muted">
              Maya
            </div>
          ) : (
            <img
              src="/qr-maya.png"
              alt="Maya QR Code"
              className="h-[200px] w-[200px] rounded-lg border border-border object-contain"
              onError={() => setMayaError(true)}
            />
          )}
          <figcaption className="text-sm font-medium text-default">Maya</figcaption>
        </figure>
      </div>

      {/* BANK_TRANSFER_INFO — edit bank details here */}
      <div className="rounded-lg border border-border bg-surface-secondary p-4 space-y-1">
        <h3 className="text-sm font-semibold text-default">Bank Transfer</h3>
        <p className="text-sm text-muted">Bank: <span className="text-default">BDO Unibank</span></p>
        <p className="text-sm text-muted">Account Name: <span className="text-default">Celebration Church</span></p>
        <p className="text-sm text-muted">Account Number: <span className="text-default">006-180-123456</span></p>
        <p className="text-sm text-muted">Branch: <span className="text-default">Calamba Branch</span></p>
      </div>

      <button
        onClick={onOpenForm}
        className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
      >
        Submit a Donation
      </button>
    </div>
  )
}

function DonationFormSection({ token, user, onClose }: { token: string; user: User; onClose: () => void }) {
  const { symbol } = useCurrency()
  const { toast, toastElements } = useToast()

  // Form fields
  const [amount, setAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('GCash')
  const [donorName, setDonorName] = useState('')
  const [referenceNumber, setReferenceNumber] = useState('')
  const [notes, setNotes] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))

  // Error states
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  // Compute date constraints
  const today = new Date().toISOString().slice(0, 10)
  const minDate = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setFieldErrors({})

    // Client-side validation
    const amountNum = parseFloat(amount)
    if (!validateDonationAmount(amountNum)) {
      setFieldErrors({ amount: 'Amount must be between 0.01 and 999,999,999.99 with at most 2 decimal places.' })
      return
    }
    if (!validateFieldLength(donorName, 200)) {
      setFieldErrors({ donor_name: 'Donor name must be 200 characters or less.' })
      return
    }
    if (!validateFieldLength(referenceNumber, 100)) {
      setFieldErrors({ reference_number: 'Reference number must be 100 characters or less.' })
      return
    }
    if (!validateFieldLength(notes, 1000)) {
      setFieldErrors({ notes: 'Notes must be 1000 characters or less.' })
      return
    }
    if (!validateDonationDate(date, today)) {
      setFieldErrors({ given_at: 'Date must be within the last 365 days.' })
      return
    }

    const payload = buildDonationPayload(
      {
        amount: amountNum,
        payment_method: paymentMethod,
        donor_name: donorName,
        reference_number: referenceNumber,
        notes,
        given_at: date,
      },
      user
    )

    setSubmitting(true)
    try {
      await createGivingRecord(token, payload)
      toast('Donation submitted successfully')
      // Reset form
      setAmount('')
      setPaymentMethod('GCash')
      setDonorName('')
      setReferenceNumber('')
      setNotes('')
      setDate(new Date().toISOString().slice(0, 10))
      setTimeout(onClose, 3000) // ponytail: coupled to useToast's 3500ms duration — if toast duration changes, update this too
    } catch (err) {
      const parsed = parseValidationErrors(err)
      if (parsed._form) {
        setError(parsed._form)
        delete parsed._form
      }
      setFieldErrors(parsed)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {/* Amount */}
      <div>
        <label htmlFor="donation-amount" className="mb-1 block text-sm font-medium text-ink">
          Amount ({symbol})
        </label>
        <input
          id="donation-amount"
          type="number"
          step="0.01"
          min="0.01"
          max="999999999.99"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          aria-describedby={fieldErrors.amount ? 'donation-amount-error' : undefined}
          className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
            fieldErrors.amount ? 'border-error' : 'border-input-border'
          }`}
          required
        />
        <FieldError message={fieldErrors.amount} id="donation-amount-error" />
      </div>

      {/* Payment Method */}
      <div>
        <label htmlFor="donation-payment-method" className="mb-1 block text-sm font-medium text-ink">
          Payment Method
        </label>
        <select
          id="donation-payment-method"
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value)}
          className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
          required
        >
          <option value="GCash">GCash</option>
          <option value="Maya">Maya</option>
          <option value="Bank Transfer">Bank Transfer</option>
          <option value="Cash">Cash</option>
          <option value="Other">Other</option>
        </select>
      </div>

      {/* Donor Name */}
      <div>
        <label htmlFor="donation-donor-name" className="mb-1 block text-sm font-medium text-ink">
          Donor Name <span className="text-muted font-normal">(optional)</span>
        </label>
        <input
          id="donation-donor-name"
          type="text"
          maxLength={200}
          value={donorName}
          onChange={(e) => setDonorName(e.target.value)}
          aria-describedby={fieldErrors.donor_name ? 'donation-donor-name-error' : undefined}
          className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
            fieldErrors.donor_name ? 'border-error' : 'border-input-border'
          }`}
        />
        <FieldError message={fieldErrors.donor_name} id="donation-donor-name-error" />
      </div>

      {/* Reference Number */}
      <div>
        <label htmlFor="donation-reference-number" className="mb-1 block text-sm font-medium text-ink">
          Reference Number <span className="text-muted font-normal">(optional)</span>
        </label>
        <input
          id="donation-reference-number"
          type="text"
          maxLength={100}
          value={referenceNumber}
          onChange={(e) => setReferenceNumber(e.target.value)}
          aria-describedby="donation-reference-number-hint donation-reference-number-error"
          className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
            fieldErrors.reference_number ? 'border-error' : 'border-input-border'
          }`}
        />
        <p id="donation-reference-number-hint" className="mt-1 text-xs text-muted">
          GCash/Maya transaction ID or bank reference number
        </p>
        <FieldError message={fieldErrors.reference_number} id="donation-reference-number-error" />
      </div>

      {/* Notes */}
      <div>
        <label htmlFor="donation-notes" className="mb-1 block text-sm font-medium text-ink">
          Notes <span className="text-muted font-normal">(optional)</span>
        </label>
        <textarea
          id="donation-notes"
          maxLength={1000}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          aria-describedby={fieldErrors.notes ? 'donation-notes-error' : undefined}
          className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
            fieldErrors.notes ? 'border-error' : 'border-input-border'
          }`}
        />
        <FieldError message={fieldErrors.notes} id="donation-notes-error" />
      </div>

      {/* Date */}
      <div>
        <label htmlFor="donation-date" className="mb-1 block text-sm font-medium text-ink">
          Date
        </label>
        <input
          id="donation-date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          max={today}
          min={minDate}
          aria-describedby={fieldErrors.given_at ? 'donation-date-error' : undefined}
          className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
            fieldErrors.given_at ? 'border-error' : 'border-input-border'
          }`}
          required
        />
        <FieldError message={fieldErrors.given_at} id="donation-date-error" />
      </div>

      {/* Submit */}
      <div className="flex gap-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-input-border px-4 py-2 text-sm font-medium text-ink hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-50"
        >
          {submitting ? 'Submitting…' : 'Submit Donation'}
        </button>
      </div>

      {toastElements}
    </form>
  )
}

// ponytail: duplicate STATUS_COLORS/STATUS_LABELS from GivingPage.tsx — fine for two files
const STATUS_LABELS: Record<GivingStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
}

const STATUS_COLORS: Record<GivingStatus, { bg: string; text: string }> = {
  pending: { bg: 'bg-growth-2', text: 'text-growth-2-text' },
  approved: { bg: 'bg-growth-3', text: 'text-growth-3-text' },
  rejected: { bg: 'bg-error-light', text: 'text-error-text' },
}

function GivingLogSection({ token }: { token: string }) {
  const [page, setPage] = useState(1)
  const [data, setData] = useState<PaginatedResponse<GivingRecord> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const { currency } = useCurrency()

  useEffect(() => {
    let cancelled = false
    const ctrl = new AbortController()
    setLoading(true)
    setError(null)
    fetchGivingRecords(token, { type: 'donation', page: String(page), per_page: '50' }, ctrl.signal)
      .then((res) => { if (!cancelled) setData(res) })
      .catch((err) => { if (!cancelled && err.name !== 'AbortError') setError(err.message ?? 'Failed to load giving records.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true; ctrl.abort() }
  }, [token, page])

  const records = data?.data ?? []
  const lastPage = data?.meta?.last_page ?? 1

  return (
    <div className="space-y-4">
      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-surface text-left text-xs font-semibold uppercase tracking-wide text-muted">
              <th className="px-4 py-2">Date</th>
              <th className="px-4 py-2">Donor</th>
              <th className="px-4 py-2 text-right">Amount</th>
              <th className="px-4 py-2">Currency</th>
              <th className="px-4 py-2">Payment Method</th>
              <th className="px-4 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-muted text-sm">Loading…</td>
              </tr>
            ) : records.length === 0 ? (
              <TableEmpty colSpan={6} message="No donation records found." />
            ) : (
              records.map((r) => (
                <tr key={r.id} className="hover:bg-surface motion-safe:transition-colors">
                  <td className="px-4 py-2 whitespace-nowrap text-ink">{new Date(r.given_at).toLocaleDateString()}</td>
                  <td className="px-4 py-2 text-ink">{parseDonorName(r.notes ?? null)}</td>
                  <td className="px-4 py-2 text-right tabular-nums text-ink">
                    {formatCurrency(r.amount, r.currency_iso ?? currency)}
                  </td>
                  <td className="px-4 py-2 text-muted">{r.currency_iso}</td>
                  <td className="px-4 py-2 text-ink">{parsePaymentMethod(r.notes ?? null)}</td>
                  <td className="px-4 py-2">
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[r.status].bg} ${STATUS_COLORS[r.status].text}`}>
                      {STATUS_LABELS[r.status]}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Server-side pagination */}
      {lastPage > 1 && (
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            aria-label="Previous page"
            className="rounded p-1 text-muted hover:text-ink disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
          >
            <ChevronLeft size={18} strokeWidth={1.5} />
          </button>
          <span className="text-sm text-muted">Page {page} of {lastPage}</span>
          <button
            onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
            disabled={page === lastPage}
            aria-label="Next page"
            className="rounded p-1 text-muted hover:text-ink disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
          >
            <ChevronRight size={18} strokeWidth={1.5} />
          </button>
        </div>
      )}
    </div>
  )
}

// ── Main page ──

export function DonatePage() {
  const { token, user } = useOutletContext<{ token: string; user: User }>()
  const [tab, setTab] = useState<DonateTab>('info')
  const [showForm, setShowForm] = useState(false)

  const canViewLog = canViewGiving(user)

  const tabGroups: DeptTabGroup[] = [
    {
      items: [
        { key: 'info', label: 'Donation Info', icon: Heart },
        ...(canViewLog ? [{ key: 'log' as const, label: 'Giving Log', icon: ClipboardList }] : []),
      ],
    },
  ]

  return (
    <>
      <DepartmentPage
        title="Donation & Giving Information"
        subtitle="Give online or in person"
        icon={Heart}
        tabGroups={tabGroups}
        activeTab={tab}
        onTabChange={(key) => setTab(key as DonateTab)}
      >
        {tab === 'info' && (
          <DonationInfoSection onOpenForm={() => setShowForm(true)} />
        )}
        {tab === 'log' && canViewLog && (
          <GivingLogSection token={token} />
        )}
      </DepartmentPage>

      {showForm && (
        <FormModal title="Submit a Donation" onClose={() => setShowForm(false)}>
          <DonationFormSection
            token={token}
            user={user}
            onClose={() => setShowForm(false)}
          />
        </FormModal>
      )}
    </>
  )
}

export default DonatePage
