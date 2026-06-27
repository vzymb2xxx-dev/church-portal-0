---
name: multi-currency-stored-as-entered
description: Audit and fix multi-currency amount handling in Laravel+React apps where amounts are stored as-entered per currency_iso — individual records display raw + ISO badge, aggregate dashboard totals group by currency then convert to default for a grand total.
source: auto-skill
extracted_at: '2026-06-27T07:19:55.421Z'
---

# Multi-Currency: Stored As-Entered Pattern

When amounts are stored as-entered in their original `currency_iso` (no server-side conversion), there are **two distinct display modes** that must not be confused:

1. **Individual record display** — raw amount + ISO badge. NO conversion. A ₱500 record shows as "500.00 PHP", never as "$8.55".
2. **Aggregate dashboard totals** — group by `currency_iso`, then convert each group to the church's default currency for a single grand total. This is the one place conversion belongs.

The #1 bug is applying conversion to individual records (treating every stored amount as if it were USD and multiplying by an exchange rate). The #2 bug is cross-currency summation (`sum('amount')` across mixed `currency_iso` values).

## When to apply

A Laravel+React app has a money/amount field with a per-record `currency_iso` column, and the design says "stored as-entered, no conversion." Symptoms of breakage:

1. A `format()` function multiplies every amount by an exchange rate as if all amounts were in a single base currency (e.g. USD), but they're actually in their original `currency_iso`.
2. Backend `sum('amount')` across records with different `currency_iso` values produces meaningless totals (e.g. 100 USD + 500 PHP = "600").
3. `currency_iso` is missing from some controller's serialized output, so the frontend can't tell what currency a record is in.
4. No way to change currency per-record on the entry form — it silently uses the global setting.

## Audit checklist

Find every place amounts touch the display or are aggregated:

### Backend
- **Migration**: confirm `amount` is `decimal(12,2)` (or similar) and `currency_iso` is `string(3)->default('USD')`. The migration should comment "stored as-entered, no conversion."
- **Model**: `currency_iso` in `$fillable`. No accessor/mutator converting amounts.
- **Every `sum('amount')` / `withSum(...)` / collection `->sum()`**: grep for these and check whether they filter by `currency_iso` or group by it. Cross-currency sums are the #1 bug.
  - `DashboardController` — aggregate stats
  - Any resource controller's `show()` that computes a total for a parent entity (events, members)
  - Any `index()` using `withSum` on a relationship
- **Serialization**: every controller that outputs giving/amount records must include `currency_iso` in the mapped array. Grep for `'amount' =>` and check the adjacent line.
- **Validation**: `currency_iso` should be `required|string|size:3|in:USD,EUR,...` on store and `sometimes|required|...` on update.

### Frontend
- **`format()` function in CurrencyProvider**: if it multiplies by a rate, it's wrong for individual records. `format()` should just prepend the church's currency symbol: `` `${symbol}${amount.toLocaleString(...)}` ``. No conversion.
- **`convert()` function**: conversion is needed for the dashboard grand total. Keep a minimal `convert(amount, from, to)` using USD cross-rate. See "Dashboard conversion" below.
- **Individual record display**: should show raw amount + ISO badge, NOT `format()` or `convert()`. Pattern: `{r.amount.toLocaleString(...)} <span>{r.currency_iso}</span>`.
- **Aggregate totals (list pages)**: group by `currency_iso`. Display each currency's subtotal separately, or show the default-currency total with a note "(excludes other currencies)".
- **Dashboard grand total**: group ALL records by `currency_iso`, convert each group to the church's default currency, sum for grand total. Show a breakdown card (only when multiple currencies exist) with raw → converted per row.
- **API types**: update `DashboardStats`, `Member.giving_summary`, `EventDetail` to use `Record<string, number>` (keyed by ISO) instead of a single `number`.
- **Entry form**: needs a currency `<select>` defaulting to the church's `default_currency` setting. Edit forms default to the record's original `currency_iso`.

## The fix pattern

### 1. Simplify `format()` for individual records (frontend CurrencyProvider)

`format()` does NOT convert. It prepends the church's currency symbol only:

```ts
const format = useCallback((amount: number) => {
  return `${symbol}${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}, [symbol])
```

Delete the old rate system that applied conversion inside `format()` — `fromBase()`, `toBase()`, the `format()` that called `fromBase(amount)`. But **keep a minimal rate system** for `convert()` (see step 2).

Export a `CURRENCY_OPTIONS` array `[{id, name}]` so forms can render a `<select>` without duplicating the list.

Also export a `formatCurrency()` helper with a module-level cache — `Intl.NumberFormat` construction is expensive and should never happen inside `.map()` or render paths:

```ts
const _fmtCache = new Map<string, Intl.NumberFormat>()
export function formatCurrency(amount: number, iso: string): string {
  let f = _fmtCache.get(iso)
  if (!f) {
    f = new Intl.NumberFormat(undefined, { style: 'currency', currency: iso, minimumFractionDigits: 2, maximumFractionDigits: 2 })
    _fmtCache.set(iso, f)
  }
  return f.format(amount)
}
```

Use `formatCurrency(amount, iso)` everywhere a raw amount needs its own currency symbol (breakdown rows, form previews). Use `format(amount)` (the context function, no conversion) for the church's default-currency totals.

### 2. Add minimal `convert()` for dashboard aggregate display

Bring back exchange rates as a bare `Record<Currency, number>` — no sync UI, no `lastSynced`, no `syncing` flag, no manual sync button. Fetch once on mount, cache in localStorage, fall back to hardcoded `FALLBACK_RATES`:

```ts
const FALLBACK_RATES: Record<Currency, number> = {
  USD: 1.0, EUR: 0.92, GBP: 0.79, SGD: 1.35, PHP: 58.5,
}

// In provider: fetch once on mount
useEffect(() => {
  fetch('https://open.er-api.com/v6/latest/USD')
    .then(r => r.ok ? r.json() : Promise.reject())
    .then(data => {
      if (!data?.rates) return
      const next = { USD: 1.0, EUR: data.rates.EUR || FALLBACK_RATES.EUR, ... }
      setRates(next)
      localStorage.setItem('church_portal_rates', JSON.stringify(next))
    })
    .catch(() => { /* keep fallback */ })
}, [])
```

The `convert()` function uses USD cross-rate:

```ts
const convert = useCallback((amount: number, from: Currency, to: Currency) => {
  return amount * (rates[to] || 1) / (rates[from] || 1)
}, [rates])
```

**Key distinction**: `format()` is for individual record display (no conversion). `convert()` is for the dashboard grand total only. Never apply `convert()` to a single record in a list view.

### 3. Group backend sums by currency_iso

Replace every cross-currency sum:

```php
// WRONG — sums USD + PHP + EUR into one meaningless number
$payload['giving_total'] = (float) GivingRecord::sum('amount');

// RIGHT — grouped by currency_iso
$payload['giving_totals'] = GivingRecord::selectRaw('currency_iso, sum(amount) as total')
    ->groupBy('currency_iso')
    ->pluck('total', 'currency_iso')
    ->map(fn($v) => (float) $v)
    ->toArray();
```

For `withSum` on relationships (e.g. events listing), filter to the default currency:

```php
$defaultCurrency = Setting::get('default_currency', 'USD');
$query->withSum(
    ['givingRecords as total_giving' => fn($q) => $q->where('currency_iso', $defaultCurrency)],
    'amount'
);
```

For collection-based sums in `show()` methods, group the loaded collection:

```php
'giving_totals' => $event->givingRecords
    ->groupBy('currency_iso')
    ->map(fn($group) => (float) $group->sum('amount'))
    ->toArray(),
```

### 4. Add currency_iso to all serialized records

Any controller mapping giving records must include `'currency_iso' => $r->currency_iso ?? 'USD'` in the output array. Grep for `'amount' =>` to find all serialization sites.

### 5. Fix frontend display — two modes

**Individual records** (GivingPage table rows, EventsPage detail lists, MemberDetailModal): show raw amount + ISO badge, never `format()` or `convert()`:

```tsx
{r.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} <span>{r.currency_iso || 'USD'}</span>
```

**List-page aggregate totals** (EventsPage list, MembersPage): render each currency separately — default currency uses `format(amt)`, others show `amt + ISO`:

```tsx
Object.entries(giving_totals).map(([iso, amt]) =>
  iso === currency ? format(amt) : `${amt.toLocaleString(...)} ${iso}`
).join(' · ')
```

**Dashboard financial section**: filter records to the church's default currency for the main KPI totals, track whether foreign-currency records exist as a simple boolean (don't compute a full foreign-totals object unless you need it):

```ts
const inCurrency = givingRecords.filter(r => (r.currency_iso || 'USD') === currency)
const totalGiving = inCurrency.reduce((s, r) => s + r.amount, 0)
const hasForeign = givingRecords.some(r => (r.currency_iso || 'USD') !== currency)
```

**KPI reconciliation**: when multiple currencies exist, show the converted grand total in the KPI card (not the default-currency-only total) to avoid two competing numbers:

```tsx
<p className="mt-1 text-xl font-bold text-ink">
  {currencyBreakdown?.hasMultiple ? format(currencyBreakdown.grandTotal) : format(financialMetrics.totalGiving)}
</p>
<p className="text-xs text-muted mt-1">
  {givingRecords.length} records{currencyBreakdown?.hasMultiple ? ' (all currencies converted)' : financialMetrics.hasForeign ? ' (default currency only)' : ''}
</p>
```

**Dashboard currency breakdown card** (the conversion use case): group ALL records by `currency_iso`, convert each group to the default currency, show grand total. Only render when multiple currencies exist:

```ts
const currencyBreakdown = useMemo(() => {
  const byIso = givingRecords.reduce<Record<string, number>>((acc, r) => {
    const iso = r.currency_iso || 'USD'
    acc[iso] = (acc[iso] || 0) + r.amount
    return acc
  }, {})
  const rows = Object.entries(byIso).map(([iso, raw]) => ({
    iso: iso as Currency,
    raw,
    converted: convert(raw, iso as Currency, currency),
  }))
  const grandTotal = rows.reduce((s, r) => s + r.converted, 0)
  return { rows, grandTotal, hasMultiple: rows.length > 1 }
}, [givingRecords, convert, currency])
```

Breakdown card UI — show each currency's raw total (via `Intl.NumberFormat` in its own ISO) → converted value (via `format()`), plus grand total:

```tsx
{currencyBreakdown.hasMultiple && (
  <div className="...">
    <h4 className="text-xs font-medium text-muted">Giving by currency</h4>
    <p>Grand total: <span className="font-bold">{format(currencyBreakdown.grandTotal)}</span></p>
    {currencyBreakdown.rows.map(r => (
      <div key={r.iso} className="flex items-center justify-between text-sm">
        <span className="text-muted">{r.iso}</span>
        <span className="font-medium text-ink">
          {new Intl.NumberFormat(undefined, { style: 'currency', currency: r.iso, ... }).format(r.raw)}
        </span>
        <span className="text-muted" aria-hidden="true">→</span>
        <span className="font-medium text-ink">{format(r.converted)}</span>
      </div>
    ))}
  </div>
)}
```

### 6. Add per-form currency selector

Add a `<select>` to entry forms using the exported `CURRENCY_OPTIONS`. Add form defaults to `useCurrency().currency` (the church setting). Edit form defaults to `record.currency_iso`. Include `formCurrency` in the dirty-check state. Use `px-3 py-2 text-sm` minimum for the select (matches the design system's form control spec and meets 44px touch targets).

For the total preview in the add form, use `Intl.NumberFormat` with the selected currency (not the global symbol):

```ts
new Intl.NumberFormat(undefined, { style: 'currency', currency: formCurrency, minimumFractionDigits: 2 }).format(totalPreview)
```

## Why two display modes (not zero, not one)

Individual records have a `currency_iso` — they know what they are. Converting them would silently corrupt the displayed value (a ₱500 record shown as "$8.55" is wrong in both magnitude and currency). They display raw.

Aggregate dashboard totals need a single number for decision-making — "how much total giving did we receive?" Summing across currencies without converting produces a meaningless number (100 USD + 500 PHP ≠ "600"). Converting to the church's default currency gives a real comparable total. The dashboard breakdown card makes the conversion transparent: each currency's raw total is shown alongside its converted value.

## Audit gotchas

- **`text-[10px]` for footnote copy** — below the design system's minimum type scale (12px). Older adults (the church portal's stated audience) can't read it. Use `text-xs`.
- **`Intl.NumberFormat` inside `.map()`** — constructed per-row per-render. Extract to a cached formatter or a module-level `Map<Currency, Intl.NumberFormat>`.
- **Currency `<select>` touch targets** — `px-2 py-1 text-xs` produces ~28px height, below the 44px WCAG minimum. Use `px-3 py-2 text-sm` to match the form control convention.
- **Two competing totals** — KPI card shows default-currency-only total; breakdown card shows converted grand total. Users may not understand why they differ. Add a clarifier label or show only one total.
- **`→` arrow not `aria-hidden`** — screen readers announce "rightwards arrow." Add `aria-hidden="true"`.
- **No heading on breakdown card** — screen reader users can't navigate to it. Use `<h4>` (fits the heading hierarchy: h1 Dashboard, h2 Disclosure, h3 ChartCard, h4 breakdown).

## Files touched (reference)

| Layer | File | Change |
|-------|------|--------|
| Frontend core | `lib/ui.tsx` | Simplify `format()` (no conversion), add minimal `convert()` + rate fetch, export `CURRENCY_OPTIONS`, add `useCurrency` to `MemberDetailModal` |
| Frontend types | `lib/api.ts` | `giving_total` → `giving_totals: Record<string, number>`, `total_amount` → `totals_by_currency`, add `giving_totals` + `currency_iso` to `EventDetail` |
| Backend | `DashboardController.php` | `sum('amount')` → `groupBy('currency_iso')` |
| Backend | `EventController.php` | Filter `withSum` to default currency, add `currency_iso` to records, `total_giving` → `giving_totals` grouped |
| Backend | `MemberController.php` | `sum('amount')` → `groupBy('currency_iso')` as `totals_by_currency` |
| Frontend pages | `Dashboard.tsx` | Filter to default currency for KPI totals, currency breakdown card with conversion, `convert()` for grand total |
| Frontend pages | `EventsPage.tsx` | Raw amount + ISO badge for records, per-currency totals |
| Frontend pages | `GivingPage.tsx` | Currency `<select>` in add + edit forms, `Intl.NumberFormat` preview |

## Verification

- `npm run build` — TypeScript type-check + Vite build must pass (confirms API type changes are consistent).
- Grep for `fromBase|toBase|syncRates|lastSynced|\.syncing` — should return zero results (old rate system deleted). `.rates` and `convert` are OK — they're the new minimal system.
- Grep for `giving_total[^s]|total_amount` — should return zero (old field names gone).
- Grep for `sum('amount')` in controllers — every result should be inside a `groupBy('currency_iso')` or a currency filter.
- Grep for `text-\[10px\]` — should be zero (use `text-xs` minimum).
