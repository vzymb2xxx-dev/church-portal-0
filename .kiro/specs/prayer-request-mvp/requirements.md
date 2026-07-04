# Requirements Document

## Introduction

This spec covers the MVP Prayer Request feature for the Church Portal. It replaces and consolidates two existing pages (`PrayerRequestsPage.tsx` and `GuestPrayerPage.tsx`) into a single, unified `PrayerRequestsPage` that serves both members and leaders with role-appropriate UI and permissions.

The MVP scope is deliberately minimal: no comments, no prayer counts, no notifications, no assignments, no urgency levels, no follow-up tracking, and no attachments. Those are v2+ concerns.

**Tech context:** Laravel 13 + Sanctum backend, React 19 + TypeScript + Tailwind v4 frontend. The `prayer_requests` table already exists. Backend and frontend already have prayer request CRUD infrastructure that must be refactored to align with this MVP scope.

---

## Glossary

- **Prayer_Request_System**: The unified prayer request feature described in this spec (backend + frontend).
- **PrayerRequest**: A single prayer request record in the `prayer_requests` table.
- **Member**: Any authenticated user who is not a Leader. Can create, edit, and delete their own requests; can view requests visible to church members.
- **Leader**: An authenticated user with any of the roles: `super_admin`, `head_pastor`, `lead_pastor`, `life_group_leader`. Has full CRUD on all visible requests.
- **Owner**: The authenticated user whose `id` matches a PrayerRequest's `created_by` field.
- **Status**: One of four values: `active`, `answered`, `closed`, `archived`.
- **Visibility**: One of two values: `church_members` (visible to all Members and Leaders), `leaders_only` (visible only to Leaders).
- **Category**: One of six hardcoded values: `health`, `family`, `financial`, `spiritual`, `work`, `other`.
- **Anonymous**: A boolean flag on a PrayerRequest. When true, the submitter's name is hidden from the list and detail views for Members; Leaders can always see the creator.
- **API**: The Laravel backend REST API, protected via Sanctum Bearer token.
- **PrayerRequestsPage**: The single React page that handles the full prayer request UI (list, create, edit, detail).

---

## Requirements

### Requirement 1: Prayer Request List

**User Story:** As a Member or Leader, I want to view all prayer requests I am permitted to see, so that I can stay informed about the congregation's needs.

#### Acceptance Criteria

1. WHEN an authenticated user visits the prayer requests page, THE Prayer_Request_System SHALL display a paginated list of PrayerRequests the user is permitted to see, ordered by most recent first.
2. WHEN the authenticated user is a Member, THE Prayer_Request_System SHALL exclude PrayerRequests with `visibility = leaders_only` from the list.
3. WHEN the authenticated user is a Leader, THE Prayer_Request_System SHALL include PrayerRequests with any visibility value in the list.
4. WHEN a PrayerRequest has `anonymous = true` and the requesting user is a Member, THE Prayer_Request_System SHALL display "Anonymous" in place of the submitter's name.
5. WHEN a PrayerRequest has `anonymous = true` and the requesting user is a Leader, THE Prayer_Request_System SHALL display the actual submitter's name.
6. THE Prayer_Request_System SHALL display the following columns for each row: Title, Category, Status, Submitted By (or "Anonymous"), Date Submitted, and an Actions column.
7. WHEN the list is loading, THE Prayer_Request_System SHALL display a skeleton loading state in place of the table.
8. WHEN no PrayerRequests exist and no filters are active, THE Prayer_Request_System SHALL display an empty state with a prompt to create the first request.
9. WHEN no PrayerRequests match active search or filter criteria, THE Prayer_Request_System SHALL display a "no results" message with a clear-filters action.
10. WHEN the authenticated user is a Member, THE Prayer_Request_System SHALL render Edit and Delete buttons for all visible PrayerRequests, but SHALL disable those buttons for PrayerRequests the Member does not own.

---

### Requirement 2: Search and Filter

**User Story:** As a Member or Leader, I want to search and filter the prayer request list, so that I can quickly find specific requests.

#### Acceptance Criteria

1. WHEN a user types in the search field, THE Prayer_Request_System SHALL filter the list to PrayerRequests whose title or description contains the search text, with a debounce of at most 300 ms before the query fires.
2. WHEN a user selects a status from the status filter, THE Prayer_Request_System SHALL filter the list to PrayerRequests matching that status.
3. WHEN search or filter values change, THE Prayer_Request_System SHALL reset to the first page of results.
4. WHEN a user clears all active filters, THE Prayer_Request_System SHALL restore the full unfiltered list.

---

### Requirement 3: Pagination

**User Story:** As a user with many prayer requests, I want pagination controls, so that I am not overwhelmed by a long list.

#### Acceptance Criteria

1. THE API SHALL return PrayerRequests in pages of 20 records by default.
2. WHEN the total number of PrayerRequests exceeds one page, THE Prayer_Request_System SHALL display pagination controls (previous / next / page indicator) only when the user needs to navigate away from their current page.
3. WHEN no PrayerRequests exist, THE Prayer_Request_System SHALL hide pagination controls entirely.
4. WHEN the user navigates to a page, THE Prayer_Request_System SHALL fetch and display the correct page of results.

---

### Requirement 4: Create Prayer Request

**User Story:** As an authenticated user, I want to submit a prayer request, so that I can ask the church to pray for a specific need.

#### Acceptance Criteria

1. WHEN an authenticated user submits the create form with valid data, THE Prayer_Request_System SHALL create a new PrayerRequest with `created_by` set to the current user's id and `status` defaulting to `active`.
2. THE create form SHALL include the following required fields: Title (text, max 255 chars), Prayer Request body (textarea), Category (select), and Visibility (select).
3. THE create form SHALL include an Anonymous checkbox (optional, default unchecked).
4. WHEN a user submits the form with any required field empty, THE Prayer_Request_System SHALL display a field-level validation error and prevent submission.
5. WHEN a user submits the form with a Title exceeding 255 characters, THE Prayer_Request_System SHALL display a validation error and prevent submission.
6. WHEN the create request succeeds, THE Prayer_Request_System SHALL atomically close the form modal, refresh the list, and display a success toast; all three actions SHALL complete together or none shall appear.
7. IF the API returns a validation error, THEN THE Prayer_Request_System SHALL display the field-level errors returned by the server.

---

### Requirement 5: Edit Prayer Request

**User Story:** As an Owner or Leader, I want to edit a prayer request, so that I can update its content or status.

#### Acceptance Criteria

1. WHEN an Owner or Leader submits the edit form with valid data, THE Prayer_Request_System SHALL update the PrayerRequest record.
2. WHEN an authenticated user is neither the Owner nor a Leader, THE Prayer_Request_System SHALL not display an Edit action for that PrayerRequest; unauthenticated users SHALL never see the Edit action regardless of potential role.
3. THE edit form SHALL pre-populate all fields with the current PrayerRequest values.
4. THE edit form SHALL allow changing Title, Prayer Request body, Category, Visibility, Anonymous flag, and Status.
5. WHEN the update request succeeds, THE Prayer_Request_System SHALL close the form modal, refresh the list, and display a success toast.
6. IF the API returns a 403 for an edit attempt, THEN THE Prayer_Request_System SHALL display an access-denied error message.

---

### Requirement 6: Delete Prayer Request

**User Story:** As an Owner or Leader, I want to delete a prayer request, so that I can remove requests that are no longer relevant.

#### Acceptance Criteria

1. WHEN an Owner or Leader triggers a delete action, THE Prayer_Request_System SHALL display a confirmation prompt before deleting.
2. WHEN the user confirms deletion, THE Prayer_Request_System SHALL optimistically remove the PrayerRequest from the list and display an undo toast for a brief window.
3. WHEN the undo window expires without the user clicking Undo, THE Prayer_Request_System SHALL send the delete request to the API.
4. WHEN the user explicitly clicks Undo within the window, THE Prayer_Request_System SHALL restore the PrayerRequest in the list and cancel the API delete call.
5. WHEN an authenticated user is neither the Owner nor a Leader, THE Prayer_Request_System SHALL not display a Delete action for that PrayerRequest.
6. IF the API returns a 403 for a delete attempt, THEN THE Prayer_Request_System SHALL display an access-denied error message and reload the list.

---

### Requirement 7: Prayer Request Detail

**User Story:** As a Member or Leader, I want to view the full details of a prayer request, so that I can read the complete text and understand its context.

#### Acceptance Criteria

1. WHEN a user clicks on a prayer request row, THE Prayer_Request_System SHALL open a detail modal showing: Title, Prayer Request body, Category, Submitted By (respecting anonymous rules), Status, and Date Submitted.
2. WHEN the viewing user is an Owner or Leader, THE Prayer_Request_System SHALL display Edit and Delete buttons in the detail modal.
3. WHEN the viewing user is a Leader, THE Prayer_Request_System SHALL display a Close button in the detail modal that sets the PrayerRequest status to `closed`.
4. WHEN the viewing user is a Member who does not own the request, THE Prayer_Request_System SHALL display the detail modal in read-only mode with no action buttons; no Edit, Delete, or Close buttons SHALL be rendered for non-owner Members.

---

### Requirement 8: Status Management

**User Story:** As a Leader, I want to manage the status of prayer requests, so that I can track their progression from active to resolution.

#### Acceptance Criteria

1. THE Prayer_Request_System SHALL support exactly four status values: `active`, `answered`, `closed`, `archived`.
2. WHEN an Owner submits the edit form, THE Prayer_Request_System SHALL allow setting status to any of the four values.
3. WHEN a Leader submits the edit form, THE Prayer_Request_System SHALL allow setting status to any of the four values.
4. WHEN a PrayerRequest is created, THE Prayer_Request_System SHALL default its status to `active`.

---

### Requirement 9: Visibility and Access Control

**User Story:** As a Leader, I want to control who can see each prayer request, so that sensitive requests remain private to leadership.

#### Acceptance Criteria

1. THE Prayer_Request_System SHALL support exactly two visibility values: `church_members` and `leaders_only`.
2. WHEN a PrayerRequest has `visibility = leaders_only`, THE API SHALL return it only to Leaders.
3. WHEN a PrayerRequest has `visibility = church_members`, THE API SHALL return it to all authenticated users; requests with other visibility values are governed by their own separate rules.
4. WHEN a user submits the create or edit form, THE Prayer_Request_System SHALL require a visibility selection.
5. WHEN a Member attempts to submit a PrayerRequest with `visibility = leaders_only` via the API, THE API SHALL reject the request with a 422 validation error.

---

### Requirement 10: Backend API

**User Story:** As the system, I want a well-defined API that enforces business rules server-side, so that the frontend cannot bypass permissions or data rules.

#### Acceptance Criteria

1. THE API SHALL provide endpoints: `GET /api/prayer-requests`, `POST /api/prayer-requests`, `PUT /api/prayer-requests/{id}`, `DELETE /api/prayer-requests/{id}`, all protected by `auth:sanctum` middleware.
2. WHEN the API receives a `GET /api/prayer-requests` request, THE API SHALL apply visibility filtering based on the authenticated user's role before returning results.
3. WHEN the API receives a `POST /api/prayer-requests` request, THE API SHALL validate required fields: `title`, `description`, `category`, `visibility`, and `anonymous`.
4. WHEN the API receives a `PUT /api/prayer-requests/{id}` request from a user who is neither the Owner nor a Leader, THE API SHALL return a 403 response.
5. WHEN the API receives a `DELETE /api/prayer-requests/{id}` request from a user who is neither the Owner nor a Leader, THE API SHALL return a 403 response.
6. THE API SHALL return paginated responses with `data`, `meta.current_page`, `meta.last_page`, and `meta.total` fields.
7. WHEN the API receives a request with invalid field values, THE API SHALL return a 422 response with field-level error messages; the API SHALL NOT return error messages when all submitted field values are valid.

---

### Requirement 11: Dashboard Card

**User Story:** As a Leader, I want to see a summary of active prayer requests on the dashboard, so that I can quickly gauge the congregation's prayer needs at a glance.

#### Acceptance Criteria

1. THE Prayer_Request_System SHALL display a KPI card on the Dashboard labelled "Prayer Requests" showing the count of PrayerRequests with `status = active`.
2. WHEN the Dashboard loads, THE Prayer_Request_System SHALL include the active prayer request count in the dashboard stats API response.
3. WHERE the dashboard implementation supports optional secondary stats, THE Prayer_Request_System SHALL optionally display counts for `answered` and `closed` status alongside the primary `active` count.

---

### Requirement 12: Schema Alignment

**User Story:** As a developer, I want the database schema and backend model to match the MVP field set, so that out-of-scope fields do not clutter the system.

#### Acceptance Criteria

1. THE Prayer_Request_System SHALL use the existing `prayer_requests` table columns: `id`, `title`, `description`, `category`, `visibility`, `status`, `created_by`, `anonymous`, `created_at`, `updated_at`.
2. THE Prayer_Request_System SHALL NOT use or expose the following legacy fields in the MVP API: `member_id`, `assigned_to`, `priority`, `is_confidential`, `is_answered`, `answered_at`, `answer_notes`.
3. WHEN the backend model or migration is updated, THE Prayer_Request_System SHALL enforce that the boolean field is named `anonymous` before the migration is allowed to complete; a migration SHALL fail if the field is named differently.
4. THE API category enum SHALL accept exactly: `health`, `family`, `financial`, `spiritual`, `work`, `other`.
5. THE API status enum SHALL accept exactly: `active`, `answered`, `closed`, `archived`.
6. THE API visibility enum SHALL accept exactly: `church_members`, `leaders_only`.
