---
name: mysql-index-name-too-long
description: Fix Laravel migration "SQLSTATE[42000]: 1059 Identifier name is too long" caused by auto-generated composite index names exceeding MySQL's 64-char identifier limit.
source: auto-skill
extracted_at: '2026-07-02T09:54:27.349Z'
---

## Problem

A Laravel migration calling `$table->index(['col_a', 'col_b', 'col_c', ...])` fails with:

```
SQLSTATE[42000]: Syntax error or access violation: 1059 Identifier name
'members_group_id_leader_id_household_id_status_growth_stage_index' is too long
```

MySQL enforces a **64-character limit** on all identifier names (indexes, tables, columns). Laravel auto-generates index names by concatenating `{table}_{col1}_{col2}_..._{colN}_index`. With 4+ columns or long column names, this easily exceeds 64 chars.

## Fix

Pass an explicit short name as the **second argument** to `$table->index()`:

```php
// Before — auto-generated name exceeds 64 chars
$t->index(['group_id', 'leader_id', 'household_id', 'status', 'growth_stage']);

// After — explicit short name
$t->index(['group_id', 'leader_id', 'household_id', 'status', 'growth_stage'], 'members_filter_idx');
```

Must also update `down()` to drop by the same name (string, not array):

```php
// down() — drop by explicit name
$t->dropIndex('members_filter_idx');
```

## Naming convention

Use `{table_short}_{purpose}_idx` pattern, keeping total under 64 chars. Examples:
- `members_filter_idx` (members table, filter columns)
- `giving_filter_idx` (giving_records table, filter columns)
- `notifications_user_read_idx` (notifications table, user_id + read_at)

## When it triggers

- Composite indexes on 4+ columns
- Tables with long names (e.g., `service_assignments`)
- Columns with long names (e.g., `growth_stage`, `household_id`)
- Single-column indexes usually don't hit the limit unless both table and column names are long

## Quick check

Count chars in `{table}_{col1}_{col2}_..._{colN}_index`. If ≥ 64, add an explicit name.
