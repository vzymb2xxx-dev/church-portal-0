import type { GivingRecordPayload, GivingStatus, User } from './api'
import { canViewGiving } from './api'

// ponytail: payment_method + ref_number + donor_name get packed into notes
// because giving_records has no dedicated columns. Format:
// "[Method: GCash] [Ref: TXN123] John Doe — user notes"
export function buildNotesPayload(
  method: string,
  refNumber: string,
  donorName: string,
  userNotes: string
): string {
  const parts: string[] = []
  
  parts.push(`[Method: ${method}]`)
  if (refNumber) parts.push(`[Ref: ${refNumber}]`)
  if (donorName) parts.push(donorName)
  if (userNotes) parts.push(`— ${userNotes}`)
  
  return parts.join(' ')
}

// Extracts donor name from encoded notes or returns "Anonymous"
export function parseDonorName(notes: string | null): string {
  if (!notes) return 'Anonymous'
  
  // Remove [Method: ...] and [Ref: ...] segments
  let remaining = notes.replace(/\[Method:[^\]]*\]/g, '').replace(/\[Ref:[^\]]*\]/g, '').trim()
  
  // Split on " — " separator (user notes)
  const parts = remaining.split(' — ')
  const namePart = parts[0].trim()
  
  return namePart || 'Anonymous'
}

// Extracts payment method from encoded notes or returns "—"
export function parsePaymentMethod(notes: string | null): string {
  if (!notes) return '—'
  
  const match = notes.match(/\[Method:\s*([^\]]+)\]/)
  return match ? match[1].trim() : '—'
}

// Returns user currency or "PHP" default. Valid ISO 4217 = exactly 3 uppercase letters.
export function resolveCurrencyIso(user: Pick<User, 'role'> & { currency_iso?: string | null }): string {
  const iso = user.currency_iso
  if (iso && /^[A-Z]{3}$/.test(iso)) {
    return iso
  }
  return 'PHP'
}

// Checks 0.01 to 999999999.99 range, at most 2 decimal places
export function validateDonationAmount(amount: number): boolean {
  if (!Number.isFinite(amount)) return false
  if (amount < 0.01 || amount > 999999999.99) return false
  
  // Check at most 2 decimal places
  const str = amount.toFixed(10) // High precision to avoid floating point issues
  const decimalIndex = str.indexOf('.')
  if (decimalIndex === -1) return true
  
  // Count non-zero digits after decimal point
  const afterDecimal = str.slice(decimalIndex + 1)
  const significantDecimals = afterDecimal.replace(/0+$/, '').length
  
  return significantDecimals <= 2
}

// Checks character limits
export function validateFieldLength(value: string, max: number): boolean {
  return value.length <= max
}

// Checks date is within [today - 365 days, today] inclusive
export function validateDonationDate(dateStr: string, today: Date | string): boolean {
  const todayDate = typeof today === 'string' ? new Date(today) : today
  const inputDate = new Date(dateStr)
  
  if (isNaN(inputDate.getTime()) || isNaN(todayDate.getTime())) return false
  
  // Compare dates by day only — strip time to avoid timezone edge cases at boundary
  const inputTime = new Date(inputDate.getFullYear(), inputDate.getMonth(), inputDate.getDate()).getTime()
  const todayTime = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate()).getTime()
  const minTime  = todayTime - 365 * 24 * 60 * 60 * 1000
  
  return inputTime >= minTime && inputTime <= todayTime
}

interface DonationFormValues {
  amount: number
  payment_method: string
  donor_name: string
  reference_number: string
  notes: string
  given_at: string
}

// Assembles API payload from form values
export function buildDonationPayload(
  formValues: DonationFormValues,
  user: Pick<User, 'role'> & { currency_iso?: string | null }
): GivingRecordPayload {
  const notes = buildNotesPayload(
    formValues.payment_method,
    formValues.reference_number,
    formValues.donor_name,
    formValues.notes
  )
  
  const status: GivingStatus = canViewGiving(user) ? 'approved' : 'pending'
  
  return {
    member_id: null,
    type: 'donation',
    amount: formValues.amount,
    currency_iso: resolveCurrencyIso(user),
    given_at: formValues.given_at,
    notes,
    status
  }
}
