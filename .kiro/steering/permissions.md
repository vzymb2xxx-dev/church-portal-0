---
inclusion: always
---

# Roles & Permissions

## Roles (single `role` column on `users` table)

| Role | Access level |
|---|---|
| `super_admin` | Full access to everything |
| `head_pastor` | Full access except user management edge cases |
| `finance_staff` | Read/write finance; read-only members |
| `leader` | Read/write members and groups; no finance |
| `guest` | Read-only; cannot create/edit/delete anything |

`User::hasAnyRole(array $roles): bool` — always use this, never compare `$user->role` directly.

## Finance-gated access

Finance data (giving records, fund transactions, budgets, finance reports) is restricted to:
```
['super_admin', 'head_pastor', 'finance_staff']
```
Reuse this exact array — do not invent a `finance` role.

## Backend — Policy vs middleware

- Use **Policies** for model-level operations (viewAny, create, update, delete) via `$this->authorize(...)`.
- Use **`role:` middleware** on route groups for route-level access: `->middleware('role:super_admin,head_pastor')`.
- Never duplicate the same role check in both a policy and a middleware on the same action.

## Frontend — permission helpers in `lib/api.ts`

```ts
canViewGiving(user)    // true for super_admin, head_pastor, finance_staff
canManageSetup(user)   // true for super_admin, head_pastor
canManageUsers(user)   // true for super_admin
```

Use these functions — do not re-implement role string comparisons in page files.

For guest checks: `const isGuest = user.role === 'guest'` (this is the one direct comparison that is acceptable).

## Accessing user context in pages

```tsx
const { token, user } = useOutletContext<{ token: string; user: User }>()
const canEdit = !isGuest && canManageSetup(user)
```

Never make permission decisions based on the API response shape alone (e.g. "if giving_summary is present, show finance tab") — always check the role explicitly.
