---
name: tree-visualization-endpoint
description: Add a collapsible tree visualization page for a self-referential hierarchy (leader_id) — single-query O(n) tree build in PHP via groupBy hash map, recursive React tree component with expand/collapse + search.
source: auto-skill
extracted_at: '2026-06-27T09:16:22.843Z'
---

# Tree visualization for self-referential hierarchy

When a model already has a self-referential `leader_id` (or `parent_id`) FK (see `self-referential-hierarchy` skill), this adds a **visual tree page** — a collapsible nested tree showing the full downline/discipleship hierarchy. Complements the data-layer skill; build only when the user asks for the tree view.

## When to use

- User asks for a "tree view", "org chart", "hierarchy visualization", "discipleship tree"
- The model already has `leader_id` / `parent_id` self-referential FK
- You need to show the full nested hierarchy, not just a flat list with a "Leader" column

## Backend: single-query O(n) tree endpoint

### 1. Tree method on the controller

One query loads all records, then a hash map (`groupBy('leader_id')`) builds the nested tree. **No recursive DB calls.**

```php
public function tree(): JsonResponse
{
    $members = Member::with('group:id,name')
        ->get(['id', 'name', 'status', 'growth_stage', 'leader_id', 'group_id']);

    $byLeader = $members->groupBy('leader_id');

    $build = function (Member $m) use (&$build, $byLeader): array {
        return [
            'id' => $m->id,
            'name' => $m->name,
            'status' => $m->status,
            'growth_stage' => $m->growth_stage,
            'group' => $m->group?->only(['id', 'name']),
            'children' => ($byLeader[$m->id] ?? collect())->map($build)->values(),
        ];
    };

    // Roots = records where leader_id is null
    return response()->json(($byLeader[null] ?? collect())->map($build)->values());
}
```

### ⚠️ PHP gotcha: arrow functions can't self-reference

`fn (Member $m) => [... $children => ($byLeader[$m->id] ?? collect())->map($build) ...]` **will not work** — PHP arrow functions (`fn()`) cannot reference themselves for recursion. You MUST use a named closure (`function () use (&$build, ...)`) with `&$build` passed by reference.

### 2. Route ordering — tree BEFORE the resource wildcard

```php
Route::get('/members/tree', [MemberController::class, 'tree']);  // MUST be before apiResource
Route::apiResource('members', MemberController::class);          // {member} wildcard would catch "tree" as an ID
```

If `GET /members/tree` is registered after `apiResource('members')`, Laravel's `{member}` route-model-binding wildcard catches "tree" as an ID → 404 or model-not-found.

## Frontend

### 3. Types + API function

```ts
export interface TreeNode {
  id: number
  name: string
  status: Member['status']
  growth_stage: Member['growth_stage']
  group: Pick<Group, 'id' | 'name'> | null
  children: TreeNode[]
}

export async function fetchMemberTree(token: string): Promise<TreeNode[]> {
  return request<TreeNode[]>('/api/members/tree', { headers: headers(token) })
}
```

### 4. Recursive tree component

Key pieces of the React tree page (`HierarchyPage.tsx`):

- **Recursive `TreeNodeRow`** renders itself for each child. Uses `depth` prop for indentation (`paddingLeft: depth * 20 + 8`).
- **Collapsed state**: `Set<number>` of node IDs that are collapsed. Toggle adds/removes from the set.
- **Expand all**: clear the set. **Collapse all**: walk the tree, add every node-with-children to the set.
- **Search filter**: recursive `nodeMatches(node, query)` that checks name OR any descendant matches — prunes non-matching subtrees.
- **Click node**: fetch full member detail via `fetchMember(token, id)`, open in existing `MemberDetailModal`.
- **Downline count**: `countDescendants(node)` recursive helper for the "N downline" badge.
- **ARIA**: `role="tree"`, `role="treeitem"`, `aria-expanded`, `role="group"` on child `<ul>`.

```tsx
function countDescendants(node: TreeNode): number {
  return node.children.reduce((sum, c) => sum + 1 + countDescendants(c), 0)
}

function nodeMatches(node: TreeNode, query: string): boolean {
  if (!query) return true
  if (node.name.toLowerCase().includes(query.toLowerCase())) return true
  return node.children.some(c => nodeMatches(c, query))
}
```

### 5. Nav + route

Add a nav item (e.g. `GitBranch` icon, label "Tree") and a `<Route path="/hierarchy" element={<HierarchyPage />} />` in `App.tsx`.

## Verification

```bash
# Backend: verify tree builds correctly
docker compose exec backend php artisan tinker --execute="$members = App\Models\Member::get(['id','leader_id']); $byLeader = $members->groupBy('leader_id'); echo 'Roots: ' . ($byLeader[null] ?? collect())->count() . PHP_EOL; echo 'Total: ' . $members->count() . PHP_EOL;"

# Frontend: type-check + build
cd frontend && npm run build
```

## Ponytail notes

- Single query + hash map = O(n) tree build. Don't use recursive DB queries (N+1 nightmare).
- Only load minimal columns (`id, name, status, growth_stage, leader_id, group_id`) — the tree payload should be light.
- The tree page reuses the existing `MemberDetailModal` for click-to-view — no new detail component needed.
- `STATUSES` and `GROWTH_STAGES` constants live in `lib/api.ts`, not `lib/ui.tsx` — `ui.tsx` imports them but doesn't re-export. Import from `api.ts` directly or TS will error.
