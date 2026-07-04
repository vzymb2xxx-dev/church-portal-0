---
inclusion: always
---

# Architecture Principles

These rules govern how the Church Portal is designed and extended.
They were derived from the project's domain-driven, modular approach.

---

## Core Rule

> Design around the church's business domain — not screens, menus, or database tables.

---

## Layering

```
UI (Navigation)
      ↓
Routes
      ↓
Features / Modules
      ↓
Services
      ↓
Repositories
      ↓
Database
```

- Navigation is **presentation**. Sidebar groups (Registry, Finance, etc.) are config — not database concepts. No `registry` table ever.
- Business rules live in **Services** (e.g. `AttendanceService.checkIn()`), not in the UI or DB triggers.
- The database stores **facts** ("what happened") — not computed views or aggregates.

---

## Domain Objects (think in these, not pages)

- Member, Household, Group
- Event, Attendance
- Ministry / Department
- Donation, Expense
- Prayer Request
- User / Role

---

## Module Boundaries

Each module owns its own tables and must not modify another module's tables directly.

```
member/
    routes · controller · service · repository · models · validation · ui
```

Cross-module access: read-only via service calls, never direct table joins from the wrong module.

---

## Data Rules

- **IDs over names** — always join on `member_id`, never `member_name`.
- **Normalize** — store `member_id`; derive everything else from Member.
- **Relationships over duplication** — one address on Household, not repeated on every record.

---

## Navigation

Navigation is **configuration**, not code.

```ts
// navigation.config.ts
{ title, icon, route, permission, group, order }
```

Sidebar hides items the current user lacks permission for — it does not gate the actual data.

---

## Permissions

Permissions are feature-scoped, not menu-scoped:

```
donation.view  donation.edit  expense.create
```

Never: "Can Open Finance Menu".

---

## UI Components

Prefer one generic `DataTable` (columns, filters, actions, permissions) over per-page tables.
Dashboards **aggregate** data from modules; they do not own tables.

---

## Design for Change

- Menus, icons, and routes will change. The database schema should not change with them.
- Adding a new feature should require a **new module**, not rewrites of existing ones.
- If adding a feature touches 10+ unrelated files, the coupling is too tight.

---

## Scale Assumptions

Design as if the system will eventually support:

- 20,000 members, 50 ministries, multiple campuses
- Mobile app, public portal, API integrations, AI assistant

New capabilities → new modules. Not rewrites.
