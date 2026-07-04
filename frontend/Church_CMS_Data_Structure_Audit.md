# Church CMS Data Structure & Architecture Audit

## Overall Assessment

**Score:** 9.5/10

Your architecture direction is strong. The biggest recommendation is to
keep navigation, business domains, and database schema separate.

## Key Findings

### ✅ Separate Concerns

-   UI/navigation must not dictate database design.
-   Organize code into Presentation → Application → Domain → Persistence
    layers.

### ✅ Domain-Driven Design

Model the church's business: - Members - Households - Ministries -
Events - Attendance - Prayer Requests - Donations - Users / Roles

### ✅ Feature-First Modules

Each module owns its models, services, routes, validation, and UI.

### ✅ Navigation is Configuration

Sidebar groups (e.g. Registry, Finance, Worship) are presentation only.
They should not appear as database tables.

### ✅ Normalize Data

Use foreign keys (`member_id`, `event_id`) instead of duplicated names
or addresses.

### ✅ Permissions

Permission should protect business actions (`member.view`,
`donation.edit`) rather than menu items.

### ✅ Dashboard

Dashboards aggregate data from modules instead of storing totals.

## Recommended Rules

1.  Design around business domains, not screens.
2.  Keep modules independent.
3.  Business logic belongs in services.
4.  Database stores facts, not reports.
5.  Build reusable UI components.
6.  Use IDs instead of names for relationships.
7.  Design for change---menus can change without schema changes.
8.  Plan for APIs, PWAs, and future integrations.

## Ideal Layering

``` text
UI
↓
Routes
↓
Feature Modules
↓
Services
↓
Repositories
↓
Database
```

## Conclusion

Your Church CMS should be modular, feature-first, and API-ready. Treat
navigation as a configurable UI layer while keeping the database
centered on church business entities.
