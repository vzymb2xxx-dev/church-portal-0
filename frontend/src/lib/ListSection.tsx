import { useState, useMemo } from 'react'
import { Search, ChevronLeft, ChevronRight, Pencil, Trash2, Filter } from 'lucide-react'
import { Table, TableHead, SortHeader, Skeleton } from './ui'

export interface ListColumn<T> {
  key: string
  label: string
  sortable?: boolean
  render: (item: T) => React.ReactNode
  sortValue?: (item: T) => string | number
  className?: string
  hideOnMobile?: boolean
}

export interface CategoryFilter {
  label: string
  value: string
}

interface ListSectionProps<T> {
  title: string
  subtitle?: string
  data: T[]
  columns: ListColumn<T>[]
  getRowId: (item: T) => string | number
  categories?: CategoryFilter[]
  categoryAccessor?: (item: T) => string
  categoryLabel?: string
  pageSize?: number
  onEdit?: (item: T) => void
  onDelete?: (item: T) => void
  onRowSelect?: (item: T) => void
  loading?: boolean
  comingSoon?: boolean
  emptyMessage?: string
  searchPlaceholder?: string
  searchAccessor?: (item: T) => string
}

export function ListSection<T>({
  title, subtitle, data, columns, getRowId,
  categories, categoryAccessor, categoryLabel = 'All Categories',
  pageSize = 10, onEdit, onDelete, onRowSelect,
  loading, comingSoon, emptyMessage = 'No records found.',
  searchPlaceholder = 'Search…', searchAccessor,
}: ListSectionProps<T>) {
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('all')
  const [sortKey, setSortKey] = useState('')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(0)
  const [prevFilters, setPrevFilters] = useState({ search: '', activeCategory: 'all' })
  if (prevFilters.search !== search || prevFilters.activeCategory !== activeCategory) {
    setPrevFilters({ search, activeCategory })
    setPage(0)
  }

  const filtered = useMemo(() => {
    let r = data
    if (search && searchAccessor) {
      const q = search.toLowerCase()
      r = r.filter(item => searchAccessor(item).toLowerCase().includes(q))
    }
    if (activeCategory !== 'all' && categoryAccessor) {
      r = r.filter(item => categoryAccessor(item) === activeCategory)
    }
    if (sortKey) {
      const col = columns.find(c => c.key === sortKey)
      if (col?.sortValue) {
        r = [...r].sort((a, b) => {
          const av = col.sortValue!(a)
          const bv = col.sortValue!(b)
          const cmp = av < bv ? -1 : av > bv ? 1 : 0
          return sortDir === 'asc' ? cmp : -cmp
        })
      }
    }
    return r
  }, [data, search, activeCategory, sortKey, sortDir, columns, searchAccessor, categoryAccessor])

  const totalPages = Math.ceil(filtered.length / pageSize)
  const paginated = filtered.slice(page * pageSize, (page + 1) * pageSize)
  const hasActions = onEdit || onDelete

  function handleSort(key: string) {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  const showToolbar = searchAccessor || categories

  return (
    <section className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-ink">{title}</h3>
            {comingSoon && (
              <span className="rounded-full bg-surface-hover px-2 py-0.5 text-[10px] font-medium text-muted">Coming Soon</span>
            )}
          </div>
          {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
        </div>
        <span className="shrink-0 text-xs text-muted">{filtered.length} record{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Toolbar */}
      {showToolbar && (
        <div className="flex flex-wrap items-center gap-2">
          {searchAccessor && (
            <div className="relative flex-1 min-w-[12rem]">
              <Search size={14} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full rounded-lg border border-input-border bg-bg py-2 pl-9 pr-3 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
              />
            </div>
          )}
          {categories && (
            <div className="relative">
              <Filter size={14} strokeWidth={1.5} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <select
                value={activeCategory}
                onChange={e => setActiveCategory(e.target.value)}
                className="appearance-none rounded-lg border border-input-border bg-bg py-2 pl-9 pr-8 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
              >
                <option value="all">{categoryLabel}</option>
                {categories.map(c => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-surface-border bg-bg px-6 py-10 text-center shadow-card">
          <p className="text-sm text-muted">{emptyMessage}</p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <Table>
            <TableHead>
              <tr>
                {columns.map(col => col.sortable ? (
                  <SortHeader
                    key={col.key}
                    label={col.label}
                    sortBy={col.key}
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={handleSort}
                  />
                ) : (
                  <th key={col.key} scope="col" className={`px-4 py-3 text-left font-medium text-muted ${col.className ?? ''}`}>
                    {col.label}
                  </th>
                ))}
                {hasActions && <th scope="col" className="px-4 py-3 text-right font-medium text-muted">Actions</th>}
              </tr>
            </TableHead>
            <tbody className="divide-y divide-surface-divider">
              {paginated.map(item => (
                <tr
                  key={getRowId(item)}
                  onClick={() => onRowSelect?.(item)}
                  className={`transition-colors hover:bg-surface-hover ${onRowSelect ? 'cursor-pointer' : ''}`}
                >
                  {columns.map(col => (
                    <td key={col.key} className={`px-4 py-3 text-sm text-ink min-w-0 ${col.className ?? ''}`}>
                      <div className="truncate">{col.render(item)}</div>
                    </td>
                  ))}
                  {hasActions && (
                    <td className="px-4 py-3 text-right" onClick={e => e.stopPropagation()}>
                      <div className="flex justify-end gap-1">
                        {onEdit && (
                          <button
                            onClick={() => onEdit(item)}
                            title="Edit"
                            aria-label="Edit"
                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
                          >
                            <Pencil size={14} strokeWidth={1.5} />
                          </button>
                        )}
                        {onDelete && (
                          <button
                            onClick={() => onDelete(item)}
                            title="Delete"
                            aria-label="Delete"
                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
                          >
                            <Trash2 size={14} strokeWidth={1.5} />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </Table>

          {/* Mobile Cards */}
          <div className="sm:hidden space-y-2">
            {paginated.map(item => (
              <div
                key={getRowId(item)}
                onClick={() => onRowSelect?.(item)}
                className={`rounded-xl border border-surface-border bg-bg p-4 shadow-card ${onRowSelect ? 'cursor-pointer active:bg-surface-hover' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    {columns.filter(c => !c.hideOnMobile).map((col, i) => (
                      <div key={col.key} className={i === 0 ? '' : 'flex items-baseline gap-2'}>
                        {i === 0 ? (
                          <div className="text-sm font-medium text-ink">{col.render(item)}</div>
                        ) : (
                          <>
                            <span className="text-xs text-muted shrink-0">{col.label}:</span>
                            <span className="text-xs text-ink">{col.render(item)}</span>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                  {hasActions && (
                    <div className="flex shrink-0 gap-1" onClick={e => e.stopPropagation()}>
                      {onEdit && (
                        <button
                          onClick={() => onEdit(item)}
                          title="Edit"
                          aria-label="Edit"
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-primary"
                        >
                          <Pencil size={14} strokeWidth={1.5} />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          onClick={() => onDelete(item)}
                          title="Delete"
                          aria-label="Delete"
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-error"
                        >
                          <Trash2 size={14} strokeWidth={1.5} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-1">
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                className="inline-flex items-center gap-1 rounded-lg border border-input-border px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={14} strokeWidth={1.5} /> Prev
              </button>
              <span className="text-xs text-muted">Page {page + 1} of {totalPages}</span>
              <button
                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="inline-flex items-center gap-1 rounded-lg border border-input-border px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next <ChevronRight size={14} strokeWidth={1.5} />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}
