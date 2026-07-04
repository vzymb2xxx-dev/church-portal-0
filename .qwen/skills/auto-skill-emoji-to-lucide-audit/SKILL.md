---
name: emoji-to-lucide-audit
description: Audit the frontend source for emoji characters in JSX, strings, and data objects, then replace every instance with the appropriate Lucide React icon following the project icon rules (size=18, strokeWidth=1.5).
source: auto-skill
extracted_at: '2026-07-04T00:00:00.000Z'
---

# Emoji → Lucide Audit & Replace

Project rule: **no emoji characters anywhere in frontend source**. Lucide React is the sole icon library.
Reference: `.kiro/steering/icons.md`

---

## Step 1 — Scan for emoji

Search the entire `frontend/src` tree for Unicode emoji ranges:

```
pattern: [\u{1F300}-\u{1FAFF}]|[\u{2600}-\u{27BF}]|[\u{2300}-\u{23FF}]
```

Also search for the `⚠` warning sign and `✕` cross (common single-char emoji/symbols):

```
pattern: ⚠|✕
```

---

## Step 2 — Known inventory (as of 2026-07-04)

### `frontend/src/App.tsx` — route card `emoji` prop

Lines 108–111 define a `PUBLIC_LINKS` array where each entry has an `emoji` key used in a route card UI.

| Emoji | Route | Lucide replacement |
|-------|-------|--------------------|
| 📖 | `/about/constitution` | `BookOpen` |
| 🙏 | `/guest-prayer` | `HandHeart` (or `Heart` if HandHeart unavailable) |
| 🎁 | `/donate` | `Gift` |
| 🤝 | `/ministries` | `Users` |

**Fix pattern**: rename the `emoji` prop to `icon` and change its type from `string` to `LucideIcon`. Update the render site to `<Icon size={18} strokeWidth={1.5} />` instead of a raw emoji character.

```tsx
// BEFORE
{ to: '/donate', emoji: '🎁', label: 'Donate / Give', sub: '...' },

// AFTER — import Gift from 'lucide-react'
{ to: '/donate', icon: Gift, label: 'Donate / Give', sub: '...' },

// BEFORE — render site
<span>{link.emoji}</span>

// AFTER — render site
<link.icon size={18} strokeWidth={1.5} aria-hidden="true" />
```

---

### `frontend/src/lib/tour.tsx` — `✕` close symbol

Line 279 uses `✕` (U+2715) as a close button label.

**Fix**: Replace with `<X size={18} strokeWidth={1.5} />` from `lucide-react`. Ensure the button has `aria-label="Close"` since the icon becomes decorative.

```tsx
// BEFORE
<button ...>✕</button>

// AFTER
import { X } from 'lucide-react'
<button aria-label="Close" ...>
  <X size={18} strokeWidth={1.5} aria-hidden="true" />
</button>
```

---

### `frontend/src/pages/AnalyticsPage.tsx` — 🎉 celebration emoji in paragraph

Line 136: `All active members have attended recently. 🎉`

This is a success state message. The emoji adds no semantic meaning — remove it outright. If a visual flourish is desired, a `CheckCircle` icon beside the text is appropriate.

```tsx
// BEFORE
<p className="text-xs text-success-text">All active members have attended recently. 🎉</p>

// AFTER — option A: plain text (simplest)
<p className="text-xs text-success-text">All active members have attended recently.</p>

// AFTER — option B: icon (if visual affordance is wanted)
import { CheckCircle } from 'lucide-react'
<p className="inline-flex items-center gap-1 text-xs text-success-text">
  <CheckCircle size={14} strokeWidth={1.5} aria-hidden="true" />
  All active members have attended recently.
</p>
```

Prefer option A unless the design explicitly calls for an icon here.

---

### `frontend/src/pages/GivingPage.tsx` — ⚠ warning symbol (two instances)

Lines 809 and 873 use `⚠` before a rejection reason string.

**Fix**: Replace with `<AlertTriangle>` from `lucide-react`. The containing `<p>` already has `text-error-text` styling — the icon inherits the color.

```tsx
// BEFORE (line 809 — mobile card)
<p className="mt-1 text-xs text-error-text">⚠ {r.rejection_reason}</p>

// AFTER
import { AlertTriangle } from 'lucide-react'
<p className="mt-1 inline-flex items-center gap-1 text-xs text-error-text">
  <AlertTriangle size={14} strokeWidth={1.5} aria-hidden="true" />
  {r.rejection_reason}
</p>

// BEFORE (line 873 — desktop table)
<p className="mt-1 max-w-[200px] truncate text-xs text-error-text" title={r.rejection_reason}>⚠ {r.rejection_reason}</p>

// AFTER
<p className="mt-1 inline-flex max-w-[200px] items-center gap-1 truncate text-xs text-error-text" title={r.rejection_reason}>
  <AlertTriangle size={14} strokeWidth={1.5} aria-hidden="true" />
  {r.rejection_reason}
</p>
```

Use `size={14}` (compact/badge context per icon standard props).

---

### `frontend/src/pages/GuestPrayerPage.tsx` — prayer category `emoji` prop

Lines 8–14 define `PRAYER_CATEGORIES` with an `emoji` field rendered as a label prefix.

| Emoji | Category | Lucide replacement |
|-------|----------|--------------------|
| 🙏 | Healing | `HeartPulse` |
| 🏠 | Family | `Home` |
| 💼 | Employment | `Briefcase` |
| 💛 | Financial | `DollarSign` |
| ✝️ | Salvation | `Cross` (or `Star` if Cross unavailable) |
| 💬 | Counseling | `MessageCircle` |
| 🌿 | Other | `Leaf` |

Same pattern as `App.tsx`: rename `emoji` → `icon`, type as `LucideIcon`, render with `<Cat.icon size={18} strokeWidth={1.5} />`.

```tsx
// BEFORE
import type { LucideIcon } from 'lucide-react'  // add this import

const PRAYER_CATEGORIES = [
  { value: 'healing', label: 'Healing', emoji: '🙏' },
  ...
]

// AFTER
import { HeartPulse, Home, Briefcase, DollarSign, Cross, MessageCircle, Leaf } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

const PRAYER_CATEGORIES: { value: string; label: string; icon: LucideIcon }[] = [
  { value: 'healing',    label: 'Healing',    icon: HeartPulse    },
  { value: 'family',     label: 'Family',     icon: Home          },
  { value: 'employment', label: 'Employment', icon: Briefcase     },
  { value: 'financial',  label: 'Financial',  icon: DollarSign    },
  { value: 'salvation',  label: 'Salvation',  icon: Cross         },
  { value: 'counseling', label: 'Counseling', icon: MessageCircle },
  { value: 'other',      label: 'Other',      icon: Leaf          },
]

// render site — replace {cat.emoji} with:
<cat.icon size={18} strokeWidth={1.5} aria-hidden="true" />
```

---

## Step 3 — Verify icon names exist in installed Lucide version

Before committing, confirm each icon name is available:

```bash
cd frontend
node -e "const l = require('lucide-react'); ['BookOpen','Gift','Users','X','CheckCircle','AlertTriangle','HeartPulse','Home','Briefcase','DollarSign','Cross','MessageCircle','Leaf'].forEach(n => console.log(n, n in l ? '✓' : '✗ MISSING'))"
```

If any icon is marked MISSING, use the closest available alternative:
- `HandHeart` → `Heart`
- `Cross` → `Star` or remove icon entirely (label alone is sufficient)
- `HeartPulse` → `Activity`

---

## Step 4 — Re-scan to confirm zero emoji remain

After all replacements, re-run the scan from Step 1. Expected result: 0 matches.

---

## Accessibility reminders

- Icons that replace meaningful emoji (`⚠`, `✕`) must have `aria-label` on their parent button, or an adjacent visually-hidden `<span>` if not in a button.
- Icons used purely as visual decoration alongside text (`AlertTriangle` before rejection reason) get `aria-hidden="true"` — the text already conveys the meaning.
- Do not put `aria-label` on the `<svg>` itself; put it on the interactive element wrapping it.

---

## Pattern summary

| Location | Emoji | Fix |
|----------|-------|-----|
| `App.tsx` PUBLIC_LINKS | 📖 🙏 🎁 🤝 | Rename `emoji` prop → `icon: LucideIcon`; use `BookOpen`, `Heart`, `Gift`, `Users` |
| `lib/tour.tsx` close button | ✕ | Replace with `<X size={18} strokeWidth={1.5} aria-hidden="true" />`, add `aria-label="Close"` to button |
| `pages/AnalyticsPage.tsx` success msg | 🎉 | Remove outright (plain text is fine) |
| `pages/GivingPage.tsx` rejection reason (×2) | ⚠ | Replace with `<AlertTriangle size={14} strokeWidth={1.5} aria-hidden="true" />` |
| `pages/GuestPrayerPage.tsx` PRAYER_CATEGORIES | 🙏 🏠 💼 💛 ✝️ 💬 🌿 | Rename `emoji` → `icon: LucideIcon`; map to Lucide equivalents (see table above) |
