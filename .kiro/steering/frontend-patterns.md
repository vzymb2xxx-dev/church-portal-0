---
inclusion: always
---

# Frontend Patterns (React + TypeScript)

## Page skeleton

Every page follows this structure — no exceptions:

```tsx
export function WidgetsPage() {
  const { token, user } = useOutletContext<{ token: string; user: User }>()
  const isGuest = user.role === 'guest'

  const [items, setItems] = useState<Widget[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { toast, toastElements } = useToast()
  const { confirm, dialog } = useConfirm()

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    fetchWidgets(token)
      .then(r => setItems(r.data))
      .catch(err => setError(err instanceof Error ? err.message : 'Failed to load'))
      .finally(() => setLoading(false))
  }, [token])

  useEffect(() => { load() }, [load])

  return (
    <div>
      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}
      {loading ? <Skeleton className="h-40" /> : /* content */}
      {toastElements}
      {dialog}
    </div>
  )
}
```

## Auth context

Pages get `token` and `user` from `useOutletContext` — never from props or a separate auth store.

```tsx
const { token, user, members } = useOutletContext<{
  token: string
  user: User
  members: Member[]   // only if the page needs the members list
}>()
```

`members` is pre-fetched at the Shell level and passed down — don't re-fetch it inside a page.

## API calls

All API calls go through `frontend/src/lib/api.ts`. Never use `fetch` directly in a page file.

- Add new typed wrappers to `api.ts` when adding a new endpoint.
- Every wrapper accepts `token` as the first argument.
- Paginated endpoints return `PaginatedResponse<T>` — access `.data` for the array and `.meta` for pagination info.

## Search with debounce

```tsx
const [search, setSearch] = useState('')
const [debouncedSearch, setDebouncedSearch] = useState('')

useEffect(() => {
  const timer = setTimeout(() => setDebouncedSearch(search), 300)
  return () => clearTimeout(timer)
}, [search])
```

Pass `debouncedSearch` to the API call, not `search`.

## Loading & error states

- Use `<Skeleton>` / `<MemberTableSkeleton>` / `<GroupCardSkeleton>` from `lib/ui.tsx` during loading — no spinners, no "Loading..." text.
- Use `<ErrorBanner>` from `lib/ui.tsx` for fetch errors — always provide `onDismiss`.
- Use `<EmptyState>` for zero-result states.

## Forms & modals

- Wrap all create/edit forms in `<FormModal>` from `lib/ui.tsx`.
- Pass `dirty` prop to `FormModal` so the unsaved-changes guard works.
- Validation errors from the API: call `parseValidationErrors(err)` from `lib/ui.tsx`, then display with `<FieldError>`.
- `saving` boolean disables the submit button during the API call.

```tsx
const [saving, setSaving] = useState(false)
const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

async function handleSave(payload: WidgetPayload) {
  setSaving(true)
  setFieldErrors({})
  try {
    await createWidget(token, payload)
    toast('Widget created')
    setShowForm(false)
    load()
  } catch (err) {
    setFieldErrors(parseValidationErrors(err))
  } finally {
    setSaving(false)
  }
}
```

## Delete with undo

Use `useUndoToast` for destructive actions — optimistically remove the item, let the user undo within the delay window, then commit the delete:

```tsx
const { showUndo, undoToastElement } = useUndoToast()

async function handleDelete(id: number) {
  if (isGuest) return
  const item = items.find(i => i.id === id)
  const ok = await confirm(`Delete ${item?.name ?? 'this item'}?`)
  if (!ok) return

  setItems(prev => prev.filter(i => i.id !== id))
  showUndo(
    `${item?.name} deleted`,
    () => setItems(prev => item ? [...prev, item] : prev),
    async () => { try { await deleteWidget(token, id) } catch { load() } }
  )
}
```

## Tables

Use the table primitives from `lib/ui.tsx`: `<TableHead>`, `<TableRow>`, `<TableCell>`, `<TableEmpty>`, `<SortHeader>`.

Never build a raw `<table>` with inline styles in a page file.

## Currency formatting

Use `formatCurrency(amount, iso)` from `lib/ui.tsx`. Never format currency manually.

## Adding a new page checklist

1. Create `frontend/src/pages/WidgetsPage.tsx` following the skeleton above
2. Add typed API wrappers to `lib/api.ts`
3. Add the route to `App.tsx` (or the relevant router config)
4. Add the nav entry to `lib/nav.ts`
5. No new dependencies — use existing `lib/ui.tsx` components
