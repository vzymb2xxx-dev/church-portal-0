---
inclusion: always
---

# Icons & Visual Symbols

## Rule: No emojis in UI code

Do **not** use emoji characters (✅ ❌ 🔔 👤 etc.) anywhere in the frontend source:
- JSX/TSX markup
- String literals rendered to the DOM
- `aria-label` or `title` attributes
- Toast messages, error banners, or log output visible to users

## Rule: Use Lucide React for all icons

Lucide React is the project's sole icon library. Import icons from `lucide-react`.

```tsx
// ✓ correct
import { CheckCircle, AlertCircle, Bell, User } from 'lucide-react'
<CheckCircle size={18} strokeWidth={1.5} />

// ✗ wrong — emoji in markup
<span>✅ Saved</span>

// ✗ wrong — any other icon library
import { FaCheck } from 'react-icons/fa'
```

## Standard props

Always use consistent sizing and stroke weight to match the design system:

| Context | `size` | `strokeWidth` |
|---------|--------|---------------|
| Inline with text (default) | `18` | `1.5` |
| Nav / tabs | `18` | `1.5` |
| Large / hero | `24` | `1.5` |
| Compact / badge | `14` | `1.5` |

## Accessibility

- Icons that convey meaning (not purely decorative) need `aria-label` on the parent button or an adjacent visually-hidden label.
- Decorative icons get `aria-hidden="true"`.
