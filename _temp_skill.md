Skill: Production-Ready Responsive Data Table (Mobile First)

Build a reusable enterprise-grade responsive data table component following modern UX principles.

Core Principles
Mobile-first
Accessible (WCAG AA)
Keyboard navigable
Touch friendly
Fast with large datasets
Component reusable
State driven
Framework agnostic (or follow project framework)
Responsive Behavior
Desktop (>1024px)

Traditional data table.

------------------------------------------------------------
Name      Email       Role      Status     Actions
------------------------------------------------------------
John      ...         Admin     Active     Edit Delete
Jane      ...         Member    Active     Edit Delete

Supports

sticky header
column sorting
resizing (optional)
horizontal scroll if needed
Tablet

Reduce padding.

Hide less important columns if configured.

Allow horizontal scroll only when necessary.

Mobile (<768px)

DO NOT use horizontal scrolling by default.

Transform every row into an individual card.

Example

-------------------------
John Doe

Email
john@email.com

Role
Administrator

Status
Active

[Edit] [Delete]

-------------------------

Each card should

elevation/shadow
rounded corners
spacing
touch friendly buttons

Card click opens detail view.

Display Mode Toggle

Allow switching between

☑ Table View

☑ Card View

Even on desktop.

[List Icon] Table

[Grid Icon] Cards

Remember preference.

Smart Navigation Mode

Provide a toggle.

Navigation Mode

● Pagination

○ Infinite Scroll
Pagination Mode

Traditional.

Supports

first
previous
next
last

Page size selector

10
25
50
100

Show

Showing 21–40 of 582
Smart Scroll Mode

Infinite scrolling.

Automatically loads next page.

Preserve scroll position.

Do not re-render previous rows.

Support virtualization.

Search

Global search above table.

Debounce

300–500ms

Filters

Optional filter bar.

Examples

Status

Department

Role

Date

Can collapse on mobile.

Sorting

Tap column header.

Cycle

Ascending

↓

Descending

↓

None

Column Visibility

Desktop users may choose columns.

Example

☑ Email

☑ Phone

☑ Address

☑ Status

Stored locally.

Row Interaction

Entire row/card is clickable.

Clicking opens

Detail Modal

NOT edit.

+---------------------+
 John Doe

 Email

 Phone

 Department

 Notes

[Close]
Action Column

Always positioned last.

Contains

Edit

Delete

More (...)

Actions MUST NOT trigger row click.

Use event stop propagation.

Read-only Mode

Component accepts

readOnly=true

Behavior

Hide

Edit
Delete
Add

Disable destructive actions.

Everything becomes view only.

Add Button

Above table.

+ Add Member

Hidden in read-only mode.

Empty State

Never show blank tables.

Instead

📄

No Members Yet

Create your first member.

[Add Member]

Read-only version

No records found.
Loading State

Skeleton rows.

Desktop

█████████████

█████████████

Mobile

Skeleton cards.

Error State
Something went wrong.

Retry
Detail Modal

Opens from row click.

Should contain

Sections

General

Address

Activity

Metadata

Buttons

Close

Edit (unless read-only)

Delete Flow

Never delete immediately.

Confirmation dialog.

Delete John Doe?

This cannot be undone.

Cancel

Delete
Selection

Optional.

Desktop

Checkboxes.

Mobile

Long press or checkbox.

Supports

Select All

Bulk Delete

Bulk Export

State Management

Persist

Current page

Sort

Filters

Search

Display mode

Navigation mode

Page size

Selected rows

Expanded rows

Prefer URL query parameters for sharable views and local storage for user preferences.

Example

?page=2

&sort=name

&order=asc

&view=cards

&mode=scroll

&filter=active
Performance

Support

10,000+

records.

Use

Virtual scrolling

Memoization

Lazy rendering

Debounced search

Server-side pagination support

Accessibility

Keyboard support

Tab

Arrow keys

Enter

Escape

Screen reader labels.

Focus indicators.

ARIA attributes.

Touch Support

Minimum touch target

44x44px

Swipe gestures optional.

Visual Density

Provide

Comfortable

Compact

Spacious

Display options.

Export

Optional.

CSV

Excel

PDF

Print

Import

Optional.

Drag & Drop

CSV

Excel

Permissions

Support permission-based UI.

Example

canView

canEdit

canDelete

canCreate

Hide unavailable actions instead of disabling them where appropriate.

API Interface

The component should be controlled through props/configuration rather than hardcoded logic.

Example capabilities:

items
columns
loading
readOnly
displayMode
navigationMode
page
pageSize
sort
filters
search
permissions
onRowClick
onEdit
onDelete
onCreate
onSearch
onFilterChange
onPageChange