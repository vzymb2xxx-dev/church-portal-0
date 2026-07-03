import { useCallback, useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  canManageSetup,
  canManageUsers,
  createUser,
  deleteUser,
  fetchUsers,
  resetChurch,
  updateUser,
  type AppSettings,
  type Role,
  type User,
  type UserPayload,
} from '../lib/api'
import {
  AccentPicker,
  ConfirmDialog,
  ErrorBanner,
  FieldError,
  FormModal,
  MemberTableSkeleton,
  parseValidationErrors,
  Table,
  TableHead,
  ThemeModeSelector,
  useAccent,
  useConfirm,
  useTheme,
  useToast,
  useUndoToast,
  CurrencySelector,
} from '../lib/ui'
import { DatabaseBackup, Loader2, Pencil, Plus, Search, ShieldCheck, Trash2, UserCheck, X } from 'lucide-react'

const ROLES: { value: Role; label: string }[] = [
  { value: 'super_admin', label: 'Super Admin' },
  { value: 'head_pastor', label: 'Head Pastor' },
  { value: 'finance_staff', label: 'Finance Staff' },
  { value: 'leader', label: 'Leader' },
  { value: 'member', label: 'Member' },
]

const roleLabel = (role: Role) => ROLES.find(r => r.value === role)?.label ?? role.replace('_', ' ')

function UserForm({ account, onSave, onCancel, saving, onDirtyChange }: {
  account?: User | null
  onSave: (payload: UserPayload) => Promise<void>
  onCancel: () => void
  saving: boolean
  onDirtyChange?: (dirty: boolean) => void
}) {
  const [form, setForm] = useState<UserPayload>({
    name: account?.name ?? '',
    email: account?.email ?? '',
    password: '',
    role: account?.role ?? 'member',
    is_active: account?.is_active ?? true,
  })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const initialRef = useRef(JSON.stringify(form))

  useEffect(() => {
    onDirtyChange?.(JSON.stringify(form) !== initialRef.current)
  }, [form, onDirtyChange])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFieldErrors({})
    const payload: UserPayload = {
      name: form.name,
      email: form.email,
      role: form.role,
      is_active: form.is_active,
    }
    if (form.password) payload.password = form.password

    try {
      await onSave(payload)
    } catch (err) {
      setFieldErrors(parseValidationErrors(err))
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {fieldErrors._form && (
        <div role="alert" className="rounded-lg bg-error-light px-3 py-2 text-sm text-error-text">{fieldErrors._form}</div>
      )}

      <div>
        <label htmlFor="user-name" className="mb-1 block text-sm font-medium text-ink">Name</label>
        <input id="user-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${fieldErrors.name ? 'border-error' : 'border-input-border'}`} required />
        <FieldError message={fieldErrors.name} />
      </div>

      <div>
        <label htmlFor="user-email" className="mb-1 block text-sm font-medium text-ink">Email</label>
        <input id="user-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${fieldErrors.email ? 'border-error' : 'border-input-border'}`} required />
        <FieldError message={fieldErrors.email} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="user-role" className="mb-1 block text-sm font-medium text-ink">Role</label>
          <select id="user-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })} className="w-full rounded-lg border border-input-border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring">
            {ROLES.map(role => <option key={role.value} value={role.value}>{role.label}</option>)}
          </select>
          <FieldError message={fieldErrors.role} />
        </div>
        <div>
          <label htmlFor="user-password" className="mb-1 block text-sm font-medium text-ink">{account ? 'New Password' : 'Password'}</label>
          <input id="user-password" type="password" value={form.password ?? ''} onChange={(e) => setForm({ ...form, password: e.target.value })} minLength={8} className={`w-full rounded-lg border bg-bg px-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring ${fieldErrors.password ? 'border-error' : 'border-input-border'}`} required={!account} placeholder={account ? 'Leave blank to keep current' : ''} />
          <FieldError message={fieldErrors.password} />
        </div>
      </div>

      <label className="flex items-center gap-2 rounded-lg border border-surface-border bg-surface px-3 py-2 text-sm text-ink">
        <input type="checkbox" checked={form.is_active ?? true} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="h-4 w-4 rounded border-input-border text-primary focus:ring-input-focus-ring" />
        Active account
      </label>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">Cancel</button>
        <button type="submit" disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-60">{saving ? 'Saving...' : account ? 'Update User' : 'Add User'}</button>
      </div>
    </form>
  )
}

function UserDetailModal({ account, onClose, onEdit }: { account: User; onClose: () => void; onEdit: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  function handleClose() {
    dialogRef.current?.close()
    onClose()
  }

  function handleEdit() {
    dialogRef.current?.close()
    onEdit()
  }

  return (
    <dialog ref={dialogRef} onClose={handleClose} aria-label={`${account.name} account details`} className="m-auto w-full max-w-[480px] rounded-xl border border-surface-border bg-bg p-0 shadow-card backdrop:bg-ink/30">
      <div className="px-6 py-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">{account.name}</h2>
            <p className="mt-0.5 text-sm text-muted">{account.email}</p>
          </div>
          <button onClick={handleClose} className="rounded-lg p-1.5 text-muted hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring" aria-label="Close">
            <X size={20} strokeWidth={1.5} />
          </button>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-surface-border bg-surface p-3">
            <p className="text-xs text-muted">Role</p>
            <p className="mt-1 text-sm font-medium text-ink">{roleLabel(account.role)}</p>
          </div>
          <div className="rounded-lg border border-surface-border bg-surface p-3">
            <p className="text-xs text-muted">Status</p>
            <p className="mt-1 text-sm font-medium text-ink">{account.is_active ? 'Active' : 'Inactive'}</p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-surface-divider pt-4">
          <button onClick={handleClose} className="rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Close</button>
          <button onClick={handleEdit} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
            <Pencil size={14} strokeWidth={1.5} />Edit User
          </button>
        </div>
      </div>
    </dialog>
  )
}

function UserManagement({ token, currentUser }: { token: string; currentUser: User }) {
  const [users, setUsers] = useState<User[]>([])
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const [detailUser, setDetailUser] = useState<User | null>(null)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formDirty, setFormDirty] = useState(false)
  const { confirm, dialog } = useConfirm()
  const { toast, toastElements } = useToast()
  const { showUndo, undoToastElement } = useUndoToast()

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    fetchUsers(token)
      .then(r => setUsers(r.data))
      .catch((err) => { setError(err instanceof Error ? err.message : 'Failed to load users'); setUsers([]) })
      .finally(() => setLoading(false))
  }, [token])

  useEffect(() => {
    void Promise.resolve().then(load)
  }, [load])

  const filteredUsers = users.filter(account => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return account.name.toLowerCase().includes(q)
      || account.email.toLowerCase().includes(q)
      || roleLabel(account.role).toLowerCase().includes(q)
  })

  async function handleSave(payload: UserPayload) {
    setSaving(true)
    try {
      if (editing) {
        await updateUser(token, editing.id, payload)
        toast('User updated')
      } else {
        await createUser(token, payload)
        toast('User created')
      }
      setShowForm(false)
      setEditing(null)
      setFormDirty(false)
      load()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    if (id === currentUser.id) {
      setError('You cannot delete your own account.')
      return
    }
    const account = users.find(u => u.id === id)
    const name = account?.name ?? 'this user'
    const ok = await confirm(`Delete ${name}? This removes their sign-in access.`)
    if (!ok) return

    setUsers(prev => prev.filter(u => u.id !== id))
    showUndo(
      `${name} deleted`,
      () => { setUsers(prev => account ? [...prev, account] : prev) },
      async () => {
        try {
          await deleteUser(token, id)
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Failed to delete user.')
          load()
        }
      }
    )
  }

  function openEdit(account: User) {
    setEditing(account)
    setShowForm(true)
  }

  return (
    <section className="border-t border-surface-divider pt-8">
      {dialog}
      {toastElements}
      {undoToastElement}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">Users</h2>
          <p className="mt-1 text-xs text-muted">Manage staff and ministry access.</p>
        </div>
        <button onClick={() => { setEditing(null); setShowForm(true) }} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-bg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
          <Plus size={16} strokeWidth={1.5} />Add User
        </button>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      <div className="relative mb-3">
        <label htmlFor="users-search" className="sr-only">Search users</label>
        <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input id="users-search" type="search" placeholder="Search name, email, role..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full rounded-lg border border-input-border bg-bg py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring" />
      </div>

      {showForm && (
        <FormModal title={editing ? 'Edit User' : 'New User'} onClose={() => { setShowForm(false); setEditing(null); setFormDirty(false) }} dirty={formDirty}>
          <UserForm account={editing} onSave={handleSave} onCancel={() => { setShowForm(false); setEditing(null); setFormDirty(false) }} saving={saving} onDirtyChange={setFormDirty} />
        </FormModal>
      )}

      {detailUser && (
        <UserDetailModal account={detailUser} onClose={() => setDetailUser(null)} onEdit={() => openEdit(detailUser)} />
      )}

      {loading ? (
        <div className="overflow-x-auto rounded-xl border border-surface-border bg-bg shadow-card"><MemberTableSkeleton /></div>
      ) : filteredUsers.length === 0 ? (
        <div className="rounded-xl border border-surface-border bg-bg p-8 text-center shadow-card">
          <h3 className="text-sm font-semibold text-ink">No users match your search</h3>
          <button onClick={() => setSearch('')} className="mt-4 rounded-lg border border-surface-border px-4 py-2 text-sm text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">Clear search</button>
        </div>
      ) : (
        <>
          <div className="space-y-3 sm:hidden">
            {filteredUsers.map(account => (
              <div key={account.id} onClick={() => setDetailUser(account)} className="group cursor-pointer rounded-xl border border-surface-border bg-bg p-4 shadow-card transition-colors hover:bg-surface-hover">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink transition-colors group-hover:text-primary">{account.name}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">{account.email}</p>
                  </div>
                  <div className="flex shrink-0 gap-1" onClick={(evt) => evt.stopPropagation()}>
                    <button onClick={() => openEdit(account)} className="inline-flex min-h-[44px] items-center gap-1 rounded px-3 py-2 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Pencil size={14} strokeWidth={1.5} />Edit</button>
                    <button onClick={() => handleDelete(account.id)} disabled={account.id === currentUser.id} className="inline-flex min-h-[44px] items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-40"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-2 text-xs text-muted">
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-0.5 font-medium text-ink"><UserCheck size={12} strokeWidth={1.5} />{roleLabel(account.role)}</span>
                  <span>{account.is_active ? 'Active' : 'Inactive'}</span>
                </div>
              </div>
            ))}
          </div>

          <Table>
            <TableHead>
              <tr>
                <th scope="col" className="px-4 py-3 text-left font-medium text-muted">Name</th>
                <th scope="col" className="px-4 py-3 text-left font-medium text-muted">Email</th>
                <th scope="col" className="px-4 py-3 text-left font-medium text-muted">Role</th>
                <th scope="col" className="px-4 py-3 text-left font-medium text-muted">Status</th>
                <th scope="col" className="px-4 py-3 text-right font-medium text-muted">Actions</th>
              </tr>
            </TableHead>
            <tbody className="divide-y divide-surface-divider">
              {filteredUsers.map(account => (
                <tr key={account.id} onClick={() => setDetailUser(account)} className="group cursor-pointer transition-colors hover:bg-surface-hover">
                  <td className="max-w-[220px] px-4 py-3">
                    <span className="block truncate text-sm font-medium text-ink transition-colors group-hover:text-primary">{account.name}</span>
                  </td>
                  <td className="max-w-[260px] px-4 py-3 text-muted"><span className="block truncate">{account.email}</span></td>
                  <td className="px-4 py-3 text-muted">{roleLabel(account.role)}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${account.is_active ? 'bg-success-light text-success-text' : 'bg-surface text-muted'}`}>{account.is_active ? 'Active' : 'Inactive'}</span>
                  </td>
                  <td className="space-x-2 px-4 py-3 text-right" onClick={(evt) => evt.stopPropagation()}>
                    <button onClick={() => openEdit(account)} className="inline-flex min-h-[44px] items-center gap-1 rounded px-3 py-2 text-xs font-medium text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"><Pencil size={14} strokeWidth={1.5} />Edit</button>
                    <button onClick={() => handleDelete(account.id)} disabled={account.id === currentUser.id} className="inline-flex min-h-[44px] items-center gap-1 rounded px-3 py-2 text-xs font-medium text-error-text hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-40"><Trash2 size={14} strokeWidth={1.5} />Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </>
      )}
    </section>
  )
}

export function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const { accent, setAccent, accents } = useAccent()
  const { token, user, settings, setSettings } = useOutletContext<{
    token: string
    user: User
    settings: AppSettings
    setSettings: (s: AppSettings) => void
  }>()

  const [showConfirm, setShowConfirm] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [error, setError] = useState('')

  async function handleResetChurch() {
    setShowConfirm(false)
    setResetting(true)
    setError('')
    try {
      const res = await resetChurch(token)
      setSettings(res.settings)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset church data')
      setResetting(false)
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-ink">Settings</h1>
        {resetting && (
          <span className="flex items-center gap-1 text-xs text-muted">
            <Loader2 className="animate-spin" size={14} />
            Resetting church space...
          </span>
        )}
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      <section>
        <h2 className="mb-3 text-sm font-semibold text-ink">Appearance</h2>
        <ThemeModeSelector theme={theme} setTheme={setTheme} />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-ink">Accent color</h2>
        <AccentPicker accent={accent} setAccent={setAccent} accents={accents} />
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-ink">Currency symbol</h2>
        <CurrencySelector />
      </section>

      {canManageUsers(user) && <UserManagement token={token} currentUser={user} />}

      <section className="border-t border-surface-divider pt-8">
        <h2 className="mb-3 text-sm font-semibold text-ink">Trust & Backup</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-surface-border bg-bg p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink"><ShieldCheck size={16} strokeWidth={1.5} />Data privacy</div>
            <p className="text-xs leading-5 text-muted">Giving records are visible only to Super Admin, Head Pastor, and Finance Staff. Leaders can work with ministry records without seeing financial details.</p>
          </div>
          <div className="rounded-xl border border-surface-border bg-bg p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink"><DatabaseBackup size={16} strokeWidth={1.5} />Backup habit</div>
            <p className="text-xs leading-5 text-muted">Before weekly use, back up the database from the local church server. CSV exports can be added next for spreadsheet handoff.</p>
          </div>
        </div>
        {settings.demo_data_loaded === 'true' && (
          <p className="mt-3 rounded-lg bg-warning-light px-3 py-2 text-xs font-medium text-warning-text">Demo data is loaded. Reset before entering real church records.</p>
        )}
      </section>

      {canManageSetup(user) && (
        <section className="border-t border-surface-divider pt-8">
          <h2 className="mb-2 text-sm font-semibold text-error-text">Danger Zone</h2>
          <p className="mb-4 max-w-xl text-xs text-muted">
            Want to start fresh or configure a new church? This will delete all households, members, groups, events, giving records, and growth logs. User accounts are preserved, and the system will enter Setup Mode.
          </p>
          <button
            type="button"
            onClick={() => setShowConfirm(true)}
            disabled={resetting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-error-light bg-error-light px-4 py-2 text-sm font-medium text-error-text transition hover:bg-error-hover hover:text-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error disabled:opacity-60"
          >
            <Trash2 size={16} />
            Reset & Create New Church
          </button>
        </section>
      )}

      {showConfirm && (
        <ConfirmDialog
          message="Are you absolutely sure you want to delete all members, groups, events, and transactional records to set up a new church? This action is permanent and cannot be undone."
          onConfirm={handleResetChurch}
          onCancel={() => setShowConfirm(false)}
        />
      )}
    </div>
  )
}
