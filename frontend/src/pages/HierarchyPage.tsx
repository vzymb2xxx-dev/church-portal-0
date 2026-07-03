import { useState, useEffect, useCallback } from 'react'
import { useOutletContext } from 'react-router-dom'
import { fetchMemberTree, fetchMember, STATUSES, GROWTH_STAGES, type TreeNode, type Member } from '../lib/api'
import { ErrorBanner, MemberDetailModal } from '../lib/ui'
import { ChevronRight, ChevronDown, GitBranch, Search, Expand, Shrink } from 'lucide-react'

function countDescendants(node: TreeNode): number {
  return node.children.reduce((sum, c) => sum + 1 + countDescendants(c), 0)
}

function nodeMatches(node: TreeNode, query: string): boolean {
  if (!query) return true
  if (node.name.toLowerCase().includes(query.toLowerCase())) return true
  return node.children.some(c => nodeMatches(c, query))
}

function TreeNodeRow({
  node,
  depth,
  collapsed,
  onToggle,
  onOpen,
  query,
}: {
  node: TreeNode
  depth: number
  collapsed: Set<number>
  onToggle: (id: number) => void
  onOpen: (id: number) => void
  query: string
}) {
  const hasChildren = node.children.length > 0
  const isCollapsed = collapsed.has(node.id)
  const childCount = hasChildren ? countDescendants(node) : 0

  const borderCol =
    node.growth_stage === 'new' ? 'border-l-growth-1' :
    node.growth_stage === 'connected' ? 'border-l-growth-2' :
    node.growth_stage === 'growing' ? 'border-l-growth-3' :
    node.growth_stage === 'serving' ? 'border-l-growth-4' :
    'border-l-growth-5'

  return (
    <li>
      <div
        className={`group flex items-center gap-1.5 rounded-lg border-l-4 ${borderCol} bg-surface/40 hover:bg-surface-hover/80 px-3 py-2 cursor-pointer transition-all my-1 border border-surface-border/40 shadow-sm [--tree-depth-step:10px] sm:[--tree-depth-step:20px]`}
        style={{ marginLeft: `calc(${depth} * var(--tree-depth-step))` }}
        onClick={() => onOpen(node.id)}
        role="treeitem"
        aria-expanded={hasChildren ? !isCollapsed : undefined}
        aria-label={`${node.name} — ${STATUSES[node.status].label}, ${GROWTH_STAGES[node.growth_stage].label}${childCount ? `, ${childCount} mentored` : ''}`}
      >
        {hasChildren ? (
          <button
            onClick={(e) => { e.stopPropagation(); onToggle(node.id) }}
            className="shrink-0 rounded p-0.5 text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
            aria-label={isCollapsed ? 'Expand' : 'Collapse'}
          >
            {isCollapsed ? <ChevronRight size={16} strokeWidth={1.5} /> : <ChevronDown size={16} strokeWidth={1.5} />}
          </button>
        ) : (
          <span className="w-[21px] shrink-0" />
        )}
        <span className="text-sm font-medium text-ink truncate min-w-0 flex-1 sm:flex-initial">{node.name}</span>
        <span className={`hidden sm:inline-block rounded-full px-2 py-0.5 text-[11px] font-medium shrink-0 ${STATUSES[node.status].bg} ${STATUSES[node.status].text}`}>
          {STATUSES[node.status].label}
        </span>
        <span className="rounded-full px-2 py-0.5 text-[11px] font-medium shrink-0 bg-surface-hover text-muted sm:bg-transparent sm:p-0">
          <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${GROWTH_STAGES[node.growth_stage].bg} ${GROWTH_STAGES[node.growth_stage].text}`}>
            {GROWTH_STAGES[node.growth_stage].label}
          </span>
        </span>
        {node.group && (
          <span className="hidden md:inline-block text-[11px] text-muted shrink-0">{node.group.name}</span>
        )}
        {childCount > 0 && (
          <span className="text-[11px] text-muted shrink-0 ml-auto font-semibold">{childCount} mentored</span>
        )}
      </div>
      {hasChildren && !isCollapsed && (
        <ul role="group" className="border-l border-surface-divider ml-4">
          {node.children
            .filter(c => nodeMatches(c, query))
            .map(child => (
              <TreeNodeRow
                key={child.id}
                node={child}
                depth={depth + 1}
                collapsed={collapsed}
                onToggle={onToggle}
                onOpen={onOpen}
                query={query}
              />
            ))}
        </ul>
      )}
    </li>
  )
}

export function HierarchyPage() {
  const { token } = useOutletContext<{ token: string }>()
  const [tree, setTree] = useState<TreeNode[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set())
  const [search, setSearch] = useState('')
  const [viewing, setViewing] = useState<Member | null>(null)
  const [showDetail, setShowDetail] = useState(false)
  const [loadingId, setLoadingId] = useState<number | null>(null)

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    fetchMemberTree(token)
      .then(setTree)
      .catch(() => setError('Failed to load hierarchy.'))
      .finally(() => setLoading(false))
  }, [token])

  useEffect(() => { load() }, [load])

  const toggle = (id: number) => {
    setCollapsed(prev => {
      const next = new Set(prev)
      if (next.has(id)) { next.delete(id) } else { next.add(id) }
      return next
    })
  }

  const expandAll = () => setCollapsed(new Set())

  const collapseAll = () => {
    const all = new Set<number>()
    const walk = (nodes: TreeNode[]) => {
      for (const n of nodes) {
        if (n.children.length > 0) all.add(n.id)
        walk(n.children)
      }
    }
    walk(tree)
    setCollapsed(all)
  }

  const openMember = (id: number) => {
    setLoadingId(id)
    fetchMember(token, id)
      .then(m => { setViewing(m); setShowDetail(true) })
      .catch(() => {})
      .finally(() => setLoadingId(null))
  }

  const filtered = tree.filter(n => nodeMatches(n, search))
  const totalNodes = tree.reduce((sum, n) => sum + 1 + countDescendants(n), 0)

  return (
    <div className="space-y-4">
      {showDetail && viewing && (
        <MemberDetailModal
          member={viewing}
          onClose={() => { setViewing(null); setShowDetail(false) }}
          onEdit={() => { setViewing(null); setShowDetail(false) }}
        />
      )}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-ink">Discipleship Tree</h1>
        <div className="flex items-center gap-1">
          <button onClick={expandAll} title="Expand all" aria-label="Expand all" className="rounded-lg p-2 text-muted hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
            <Expand size={18} strokeWidth={1.5} />
          </button>
          <button onClick={collapseAll} title="Collapse all" aria-label="Collapse all" className="rounded-lg p-2 text-muted hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring">
            <Shrink size={18} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name…"
            className="w-full rounded-lg border border-input-border bg-bg pl-9 pr-3 py-2 text-sm text-ink outline-none focus:border-primary focus:ring-2 focus:ring-input-focus-ring"
          />
        </div>
        <span className="text-xs text-muted">{totalNodes} members</span>
      </div>

      {error && <ErrorBanner message={error} onDismiss={load} />}

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-10 rounded-lg bg-surface animate-pulse" style={{ marginLeft: `${i * 20}px` }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-surface-border bg-bg p-8 text-center">
          <GitBranch size={32} strokeWidth={1.5} className="mx-auto text-muted" />
          <h2 className="mt-3 text-sm font-semibold text-ink">
            {search ? 'No members match your search.' : 'No hierarchy yet'}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {search ? 'Try a different name.' : 'Assign a Leader to members in their profile to build the discipleship tree.'}
          </p>
        </div>
      ) : (
        <>
          {tree.length > 0 && tree.every(n => n.children.length === 0) && !search && (
            <div className="rounded-lg border border-surface-border bg-surface px-4 py-3 text-sm text-muted">
              Members are shown here as a flat list because no leader–disciple relationships have been set. Open a member's profile and assign them a <strong className="font-medium text-ink">Leader</strong> to build the tree.
            </div>
          )}
            <ul role="tree" className="space-y-0.5">
            {filtered.map(node => (
              <TreeNodeRow
                key={node.id}
                node={node}
                depth={0}
                collapsed={collapsed}
                onToggle={toggle}
                onOpen={openMember}
                query={search}
              />
            ))}
          </ul>
        </>
      )}

      {loadingId && (
        <div className="fixed bottom-4 right-4 rounded-lg bg-bg border border-surface-border px-3 py-2 text-xs text-muted shadow-card">
          Loading member…
        </div>
      )}
    </div>
  )
}
