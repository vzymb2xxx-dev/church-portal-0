---
name: leader-hierarchy
description: Member → Leader (upline) hierarchy with leader_id self-referential FK, disciples HasMany, SearchableSelect in forms, detail modal display
type: project
---

Member hierarchy (leader_id / upline / disciples) is built. Backend: `leader_id` nullable column on `members` table (self-referential FK to members.id, nullOnDelete), `leader(): BelongsTo` + `disciples(): HasMany` on Member model, controller validates `leader_id` (nullable, exists:members,id, not-self on update), eager-loads `leader` + `disciples` in index/show/update responses. Frontend: SearchableSelect for "Leader (Upline)" in MemberForm (filters out current member to prevent self-reference), Leader column on desktop table, `↑ leader_name` on mobile cards, Leader name + Disciples count in MemberDetailModal.
**Why:** This is the core G12 differentiator — "who is discipling who?" — Phase 2 from plan.md. Enables future tree/org visualization.
**How to apply:** The data layer is ready for tree views. When building hierarchy visualization, use `leader` and `disciples` relationships already eager-loaded. No need to add new API endpoints — the member index already returns `leader` and the show endpoint returns `disciples`.
