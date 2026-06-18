---
name: accessibility-audit-fixes
description: Common accessibility fixes from audit: prefers-reduced-motion CSS, role=alert on errors  accessible <button> for onClick divs  44px mobile touch targets  aria-label on dialogs
 flex-wrap filter bars  on-demand eager loading
source: auto-skill
extracted_at: '2026-06-18T04:15:00.000Z'
---

# Accessibility Audit Fixes

Common patterns found during audits and how to fix them.

## 1. prefers-reduced-motion CSS

Add to `index.css` (after dark mode blocks):

```css
@media (prefers-reduced-motion: reduce) {
  *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

This kills `animate-pulse` skeleton loading and all CSS `transition` classes. 
Per DESIGN.md: "Reduced motion: prefers-reduced-motion: reduce → instant transitions"

## 2. role="alert" on error messages

Screen readers announce live-region content. Error banners and inline field errors must `role="alert"`:

```tsx
// Login error
<p role="alert" className="rounded-lg bg-error-light px-3 py-2 text-sm text-error-text">{error}</p>

// Already used in ErrorBanner and FieldError — extend to login page
```

The `ErrorBanner` and `FieldError` components already use `role="alert"`. The login page error `<p>` should also use it.

## 3. Non-interactive div with onClick → accessible <button>

Replace `cursor-pointer` divs with a proper `<button>` element:

```tsx
// BEFORE: inaccessible div with onClick
<div className="cursor-pointer" onClick={toggleExpand}>
  <ChevronDown /> {label}
</div>

// AFTER: accessible button
<button 
  className="inline-flex items-center gap-2 text-left w-full" 
  onClick={toggleExpand}
  aria-expanded={isExpanded}
>
  {isExpanded ? <ChevronUp /> : <ChevronDown />} 
  {label}
</button>
```

Also add `aria-expanded` to communicate state to screen readers.

## 4. 44px mobile touch targets

Action buttons (Edit/Delete) on mobile cards lists must meet 44px minimum touch target height:

```tsx
// Mobile card buttons — increase height to 44px
<button className="inline-flex items-center gap-1 rounded px-2 py-3 text-xs ... min-h-[44px]">
```

Keep `min-h-[28px]` on desktop table rows where pointer is precise, but use `min-h-[44px]` on mobile cards where finger taps are imprecise.

## 5. aria-label on <dialog> elements

```tsx
<dialog aria-label={message} onClose={onCancel} ...>
```

Screen readers need to identify what dialog they're in.

## 6. Flex-wrap on search/filter bar

GroupsPage search input was a standalone element, not inside a `flex-wrap` container:

```tsx
// BEFORE: bare search input
<div className="min-w-[10rem] flex-1 relative">
  <Search className="absolute ..." />
  <input ... />
</div>

// AFTER: inside flex-wrap container (consistent with MembersPage pattern)
<div className="flex flex-wrap gap-2">
  <div className="min-w-[10rem] flex-1 relative">
    <Search className="absolute ..." />
    <input ... />
  </div>
</div>
```

## 7. Remove eager-load from index endpoint (on-demand instead)

MemberController `index` was loading `growthLogs.changedBy` for every member in the list. Growth logs are only needed when editing a member. The frontend should fetch full member detail (with growth_logs) on demand via `fetchMember()` when entering edit mode:

```tsx
// Frontend: fetch full member when entering edit mode
async function startEditing(m: Member) {
  const full = await fetchMember(token, m.id)
  setEditing(full)
  setShowForm(true)
}
```

Backend: remove `growthLogs.changedBy` from index eager-load, keep it only on `show()` endpoint.

## 8. Keep edit panel open after update

After an `updateMember` call, keep the edit panel open with the returned fresh data instead of closing:

```tsx
if (editing) {
  const updated = await updateMember(token, editing.id, payload)
  setEditing(updated)   // keep panel open with fresh data including new growth_logs
} else {
  await createMember(token, payload)
  setShowForm(false)
  setEditing(null)
}
```

## Pattern Summary

| Pattern | Fix | Where it appears |
|---------|-----|-------------------|
| No reduced-motion | Add `@media (prefers-reduced-motion)` to index.css | Skeleton `animate-pulse`, nav `transition` |
| Login error no `role="alert"` | Add `role="alert"` to error `<p>` | App.tsx login form |
| div onClick not accessible | Replace with `<button>` + `aria-expanded` | GroupsPage group expand toggle |
| Touch targets < 44px | Use `min-h-[44px]` on mobile action buttons | MembersPage, GroupsPage mobile cards |
| `<dialog>` no aria-label | Add `aria-label={message}` | ui.tsx ConfirmDialog |
| Search bar not flex-wrapped | Wrap in `flex flex-wrap gap-2` container | GroupsPage search |
| Eager-load growth logs on index | Remove, fetch on demand via `fetchMember()` | MemberController + MembersPage |
| Edit panel closes after update | Keep open with `setEditing(updated)` | MembersPage handleSave |
