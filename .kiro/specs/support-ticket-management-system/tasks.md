# Implementation Plan: Support Ticket Management System

## Overview

This plan builds the system bottom-up in two folders: `backend/` (Node.js + Express, plain SQL via `pg`, PostgreSQL) and `frontend/` (React 18 + Vite + Redux Toolkit with `createAsyncThunk` + Axios). We start with project scaffolding and the database schema, then the backend shared modules (errors, state machine, validation), data-access, services, middleware, and routes/controllers. Next we scaffold the frontend store, Axios client, slices, and components, then wire the end-to-end data flows. Property-based tests (fast-check, min 100 iterations) validate the 7 correctness properties, with example, edge-case, and integration tests covering the state-machine and lifecycle requirements.

Constraints honored throughout: users are pre-seeded, current user is conveyed via the `X-User-Id` header, no auth/login/session, no user CRUD, no RBAC, and none of the forbidden patterns (microservices, repository pattern, DI frameworks, CQRS, event sourcing, message queues, caching, monitoring, dedicated security/auth architecture, scalability planning).

## Tasks

- [ ] 1. Scaffold backend and frontend project structure
  - [-] 1.1 Scaffold the backend Express project
    - Create `backend/package.json` with dependencies `express`, `pg`, and dev deps for the test runner (Vitest) + `fast-check`; add `start` and `test` scripts (test uses single-run, e.g. `vitest run`)
    - Create `backend/src/index.js` app bootstrap: create Express app, register JSON body parser, mount routes under `/api` (placeholder for now), register error-handling middleware last, start server on a configurable port
    - Create `backend/src/db/pool.js` exporting a shared `pg` `Pool` configured from environment variables (no secrets committed; use env only)
    - _Requirements: R8.6_

  - [-] 1.2 Scaffold the frontend Vite + React project
    - Create `frontend/package.json` with `react`, `react-dom`, `react-router`, `@reduxjs/toolkit`, `react-redux`, `axios`, and dev deps `vite`, `@vitejs/plugin-react`, plus test runner (Vitest) + `@testing-library/react`
    - Create `frontend/vite.config.js` (react plugin, dev proxy of `/api` to the backend) and `frontend/index.html`
    - Create `frontend/src/main.jsx` mounting `<App/>` inside the Redux `<Provider>` and a router, and a minimal `frontend/src/App.jsx` shell
    - _Requirements: R2.1_

- [ ] 2. Create the PostgreSQL schema and seed script
  - [~] 2.1 Author the database DDL
    - Create `backend/src/db/schema.sql`: `CREATE EXTENSION IF NOT EXISTS pg_trgm`; enum types `ticket_priority` and `ticket_status`; `tickets` and `comments` tables with `NOT NULL`, `CHECK (length(btrim(...)) > 0)`, `VARCHAR` length limits, FKs to `users`, default `status = 'Open'`, and the `tickets_time_order` CHECK (`created_at <= updated_at`); indexes on status, priority, `comments(ticket_id, created_at)`, and trigram GIN indexes on `title`/`description`
    - Create the `users` table DDL (referenced by FKs; managed outside the app)
    - _Requirements: R8.1, R8.2, R8.3, R8.5, R2.3, R2.4, VR1, VR2, VR5_

  - [~] 2.2 Author the user seed script and a schema-apply helper
    - Create `backend/src/db/seed.sql` inserting a few seeded users (display_name, email); no secrets
    - Create a small Node script (e.g. `backend/src/db/setup.js`) that applies `schema.sql` then `seed.sql` against the configured database, reused by the test harness
    - _Requirements: Assumptions.1, R3.1_

- [ ] 3. Implement backend shared modules
  - [~] 3.1 Implement typed error classes
    - Create `backend/src/shared/errors.js` exporting `ValidationError` (→400), `NotFoundError` (→404), `ConflictError` (→409), each carrying a `code` and `message`
    - _Requirements: R1.6, R1.7, R1.8, R2.5, R3.3, R4.6, R4.7, R4.8, R6.5, R6.6, R8.4_

  - [~] 3.2 Implement the ticket lifecycle state machine
    - Create `backend/src/shared/stateMachine.js`: `ALLOWED_TRANSITIONS` map (Open→[In_Progress,Cancelled], In_Progress→[Resolved,Cancelled], Resolved→[Closed], Closed→[], Cancelled→[]), `TERMINAL_STATES`, `canTransition(from,to)`, `assertTransition(from,to)` (throws `ConflictError`), `assertNotClosed(ticket)` (throws `ConflictError` when status is `Closed`)
    - _Requirements: R4.1, R4.2, R4.3, R4.4, R4.5, R4.6, R4.7, R4.8, VR8_

  - [ ]* 3.3 Write property test for the state machine transition function
    - `// Feature: support-ticket-management-system, Property 1: State machine is a total function over the allowed-transitions map`
    - **Property 1**: for any `(from, to)` over the status enum, `assertTransition` succeeds iff `to ∈ ALLOWED_TRANSITIONS[from]`; min 100 iterations; pure-function test (no DB)
    - **Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7**

  - [~] 3.4 Implement validation module
    - Create `backend/src/shared/validation.js`: `validateTicketCreate` (non-empty trimmed title/description, priority in-set, length limits), `validateTicketUpdate` (title non-empty if present, priority in-set if present), `validateComment` (non-empty trimmed message, length limit); each throws `ValidationError` naming the offending field
    - _Requirements: R1.6, R1.7, R1.8, R5.2, R5.3, R6.5, VR1, VR2, VR3, VR5_

  - [ ]* 3.5 Write property test for validation
    - `// Feature: support-ticket-management-system, Property 6: Validation rejects invalid input and accepts valid input`
    - **Property 6**: for any input with empty/whitespace required field or out-of-set priority, validation rejects naming the field; for any input with all fields non-empty and enums in-set, validation accepts; min 100 iterations; pure-function test
    - **Validates: Requirements 1.6, 1.7, 1.8, 5.2, 5.3, 6.5**

- [ ] 4. Implement backend data-access layer (plain SQL via pg)
  - [~] 4.1 Implement userData
    - Create `backend/src/data/userData.js`: `exists(userId)` and `list()` using parameterized SQL; map rows to camelCase (`id`, `displayName`, `email`)
    - _Requirements: R3.3, VR7_

  - [~] 4.2 Implement ticketData
    - Create `backend/src/data/ticketData.js`: `insert(fields)`, `query(filters)` (parameterized WHERE for status/priority equality and `ILIKE '%q%'` over title OR description, combined with AND), `findById(id)`, `update(id, fields)` (sets `updated_at = now()`); all parameterized ($1,$2,...); map rows to camelCase
    - _Requirements: R1.1, R2.1, R2.3, R2.4, R3.1, R3.2, R4.1, R4.2, R4.3, R4.4, R4.5, R5.1, R8.1, R8.5_

  - [~] 4.3 Implement commentData
    - Create `backend/src/data/commentData.js`: `insert(fields)` and `findByTicket(ticketId)` ordered by `created_at` ascending; parameterized SQL; map rows to camelCase
    - _Requirements: R6.1, R6.2, R6.3, R6.4, R7.1, R8.2, R8.3_

- [ ] 5. Implement backend services (business logic + state machine + validation)
  - [~] 5.1 Implement ticketService create, list, and getById
    - Create `backend/src/services/ticketService.js` with `create({title,description,priority,assignedTo}, actingUserId)` (validate, verify assignee exists if present → `ValidationError` if not, set status `Open`, `createdBy`, timestamps), `list({status,priority,q})`, `getById(id)` (throws `NotFoundError`; includes comments via `commentData.findByTicket`)
    - _Requirements: R1.1, R1.2, R1.3, R1.4, R1.5, R2.1, R2.2, R2.5, R3.3_

  - [ ]* 5.2 Write property test for create/read round-trip
    - `// Feature: support-ticket-management-system, Property 7: Create/read round-trip preserves data`
    - **Property 7**: for any valid ticket/comment, create then read returns equivalent attributes with server-set fields correct (status `Open`, `createdBy` from actor, `assignedTo` null when omitted, comment `ticketId`/`createdAt` set); min 100 iterations; runs against a test PostgreSQL database
    - **Validates: Requirements 1.1, 1.2, 1.3, 1.5, 2.1, 2.2, 6.1, 6.2, 6.3, 6.4, 7.1**

  - [ ]* 5.3 Write property test for status/priority filtering
    - `// Feature: support-ticket-management-system, Property 4: Status/priority filtering returns exactly matching tickets`
    - **Property 4**: for any stored ticket set and any status/priority filter combination, `list` returns exactly the matching tickets; min 100 iterations; runs against a test PostgreSQL database
    - **Validates: Requirements 2.3**

  - [ ]* 5.4 Write property test for keyword search
    - `// Feature: support-ticket-management-system, Property 5: Keyword search returns exactly the tickets containing the keyword`
    - **Property 5**: for any stored ticket set and any keyword, `list({q})` returns exactly the tickets whose title or description contains the keyword (case-insensitive); min 100 iterations; runs against a test PostgreSQL database
    - **Validates: Requirements 2.4**

  - [~] 5.5 Implement ticketService update, assign, and transitionStatus
    - Add `update(id, {title,description,priority})` (load or 404, `assertNotClosed`, validate, persist + `updatedAt`), `assign(id, assignedTo)` (load or 404, `assertNotClosed`, verify user exists → `ValidationError`, persist + `updatedAt`), `transitionStatus(id, nextStatus)` (load or 404, `assertNotClosed`, `assertTransition`, persist status + `updatedAt`)
    - _Requirements: R3.1, R3.2, R3.3, R3.4, R4.1, R4.2, R4.3, R4.4, R4.5, R4.6, R4.7, R4.8, R5.1, R5.2, R5.3_

  - [ ]* 5.6 Write property test for the closed-ticket read-only invariant
    - `// Feature: support-ticket-management-system, Property 2: Closed tickets are read-only`
    - **Property 2**: for any `Closed` ticket and any write op (edit/assign/comment/transition), the op is rejected with a "ticket is closed" message and no attribute changes; min 100 iterations; pure-function level via `assertNotClosed` plus a DB-backed check
    - **Validates: Requirements 4.8, 6.6**

  - [ ]* 5.7 Write property test for the timestamp ordering invariant
    - `// Feature: support-ticket-management-system, Property 3: Timestamp ordering invariant`
    - **Property 3**: for any ticket and any sequence of valid operations, `createdAt <= updatedAt` holds after each op and `updatedAt` is monotonically non-decreasing; min 100 iterations; runs against a test PostgreSQL database
    - **Validates: Requirements 1.4, 3.2, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 8.5**

  - [~] 5.8 Implement commentService
    - Create `backend/src/services/commentService.js`: `create(ticketId, {message}, actingUserId)` (verify ticket exists → `NotFoundError` R8.4, `assertNotClosed` → `ConflictError` R6.6, validate message, set `ticketId`/`createdBy`/`createdAt`) and `listForTicket(ticketId)` (ordered ascending)
    - _Requirements: R6.1, R6.2, R6.3, R6.4, R6.5, R6.6, R7.1, R8.3, R8.4_

  - [ ]* 5.9 Write example/edge-case tests for referential and transition errors
    - `Resolved → In_Progress` transition returns 409 (R4.6); assign to non-existent user returns 400 (R3.3); comment on non-existent ticket returns 404 (R8.4); request non-existent ticket returns 404 (R2.5)
    - Runs against a test PostgreSQL database
    - _Requirements: R2.5, R3.3, R4.6, R8.4_

- [~] 6. Checkpoint - backend logic and tests
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Implement backend middleware, controllers, and routes
  - [~] 7.1 Implement currentUser and errorHandler middleware
    - Create `backend/src/middleware/currentUser.js`: read `X-User-Id`, set `req.userId`, reject with 400 (`ValidationError`) when absent or non-numeric
    - Create `backend/src/middleware/errorHandler.js`: map `ValidationError`→400, `NotFoundError`→404, `ConflictError`→409, unhandled→500, emitting `{ error: { code, message } }`
    - _Requirements: R1.3, R6.3, R1.6, R1.7, R1.8, R2.5, R3.3, R4.6, R4.7, R4.8, R6.5, R6.6, R8.4_

  - [~] 7.2 Implement ticket controller and routes
    - Create `backend/src/controllers/ticketController.js` (create, list, getById, update, assign, transition) translating req → service args → JSON responses (201 on create, 200 otherwise)
    - Create `backend/src/routes/ticketRoutes.js` wiring `POST /tickets`, `GET /tickets`, `GET /tickets/:id`, `PATCH /tickets/:id`, `PATCH /tickets/:id/assignee`, `PATCH /tickets/:id/status`
    - _Requirements: R1.1, R2.1, R2.2, R2.3, R2.4, R2.5, R3.1, R3.3, R3.4, R4.1, R4.2, R4.3, R4.4, R4.5, R4.6, R4.7, R4.8, R5.1_

  - [~] 7.3 Implement comment and user controllers and routes
    - Create `backend/src/controllers/commentController.js` (create → 201, list → 200) and `backend/src/routes/commentRoutes.js` (`POST /tickets/:id/comments`, `GET /tickets/:id/comments`)
    - Create `backend/src/controllers/userController.js` (list → 200) and `backend/src/routes/userRoutes.js` (`GET /users`)
    - _Requirements: R6.1, R6.5, R6.6, R7.1, R3.1, R8.4_

  - [~] 7.4 Wire middleware and routes into the app bootstrap
    - Update `backend/src/index.js` to register `currentUser`, mount ticket/comment/user routes under `/api`, and register `errorHandler` last
    - _Requirements: R1.3, R6.3_

  - [ ]* 7.5 Write integration test for the full lifecycle and closed-ticket rejection
    - Drive a ticket Open → In_Progress → Resolved → Closed via the HTTP layer, then assert the closed ticket rejects edit/assign/comment/further transition; runs against a test PostgreSQL database
    - _Requirements: R4.1, R4.2, R4.3, R4.8, R6.6_

  - [ ]* 7.6 Write integration tests for cancellation paths and persistence-after-restart
    - Open → Cancelled and In_Progress → Cancelled, then assert no transitions out of Cancelled are permitted; create records, reinitialize the API against the same database, and confirm records remain
    - _Requirements: R4.4, R4.5, R4.7, R8.6_

- [~] 8. Checkpoint - backend API end-to-end
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 9. Scaffold frontend store, Axios client, and API layer
  - [~] 9.1 Configure the Redux store
    - Create `frontend/src/app/store.js` using `configureStore` composing `ticketSlice`, `commentSlice`, `userSlice`, `uiSlice` (slices added in later tasks; start with placeholders)
    - _Requirements: R2.1_

  - [~] 9.2 Create the shared Axios instance and endpoint functions
    - Create `frontend/src/api/client.js`: `axios.create({ baseURL: '/api' })` with a request interceptor injecting the `X-User-Id` header from a configurable current-user value
    - Create `frontend/src/api/endpoints.js`: functions for `getTickets`, `getTicketById`, `createTicket`, `updateTicket`, `assignTicket`, `transitionStatus`, `getComments`, `addComment`, `getUsers`
    - _Requirements: R1.3, R6.3, R2.1, R2.2, R3.1, R4.1, R6.1, R7.1_

  - [~] 9.3 Mirror the state machine on the frontend
    - Create `frontend/src/lib/stateMachine.js` exporting the same `ALLOWED_TRANSITIONS` map and a `legalTargets(status)` helper used by `StatusTransitionControl`
    - _Requirements: R4.1, R4.2, R4.3, R4.4, R4.5_

- [ ] 10. Implement frontend feature slices with createAsyncThunk + extraReducers
  - [~] 10.1 Implement uiSlice
    - Create `frontend/src/features/ui/uiSlice.js`: state for status filter, priority filter, keyword search term, and selection; reducers to set each; selectors
    - _Requirements: R2.3, R2.4_

  - [~] 10.2 Implement userSlice
    - Create `frontend/src/features/users/userSlice.js`: `fetchUsers` thunk, entities + status/error, `extraReducers`, `selectUsers`
    - _Requirements: R3.1_

  - [~] 10.3 Implement ticketSlice
    - Create `frontend/src/features/tickets/ticketSlice.js`: thunks `fetchTickets`, `fetchTicketById`, `createTicket`, `updateTicket`, `assignTicket`, `transitionStatus` (each `rejectWithValue(err.response.data)`); entities + status/loading + error; `extraReducers` for pending/fulfilled/rejected; selectors `selectTickets`, `selectTicketById`, `selectTicketsLoading`, `selectTicketsError`
    - _Requirements: R1.1, R2.1, R2.2, R2.3, R2.4, R3.1, R3.4, R4.1, R4.2, R4.3, R4.4, R4.5, R5.1_

  - [~] 10.4 Implement commentSlice
    - Create `frontend/src/features/comments/commentSlice.js`: thunks `fetchComments`, `addComment`; entities per ticket + status/error; `extraReducers`; selectors `selectComments`, `selectCommentsError`
    - _Requirements: R6.1, R7.1_

  - [~] 10.5 Register slices in the store
    - Update `frontend/src/app/store.js` to wire the four real slice reducers
    - _Requirements: R2.1_

- [ ] 11. Implement frontend pages and components
  - [~] 11.1 Implement TicketForm with client-side validation
    - Create `frontend/src/features/tickets/TicketForm.jsx`: shared create/edit form; disables submit and shows inline messages on empty title/description and unset priority (UX only)
    - _Requirements: R1.6, R1.7, R1.8, R5.2, R5.3_

  - [ ]* 11.2 Write component tests for TicketForm
    - Assert submit disabled and messages shown on empty title/description and invalid priority; valid input enables submit
    - _Requirements: R1.6, R1.7, R1.8, R5.2, R5.3_

  - [~] 11.3 Implement TicketFilters
    - Create `frontend/src/features/tickets/TicketFilters.jsx`: status and priority dropdowns plus keyword input writing to `uiSlice`
    - _Requirements: R2.3, R2.4_

  - [ ]* 11.4 Write component tests for TicketFilters
    - Assert changing status/priority/keyword dispatches the corresponding `uiSlice` actions
    - _Requirements: R2.3, R2.4_

  - [~] 11.5 Implement TicketList and TicketListItem
    - Create `frontend/src/features/tickets/TicketList.jsx` and `TicketListItem.jsx`: render tickets; row click navigates to `/tickets/:id`
    - _Requirements: R2.1_

  - [~] 11.6 Implement AssigneeSelect
    - Create `frontend/src/features/tickets/AssigneeSelect.jsx`: dropdown of seeded users (from `userSlice`) for assignment/reassignment
    - _Requirements: R3.1, R3.4_

  - [~] 11.7 Implement StatusTransitionControl
    - Create `frontend/src/features/tickets/StatusTransitionControl.jsx`: render only legal targets from the mirrored state machine; disabled entirely when status is `Closed` or `Cancelled`
    - _Requirements: R4.1, R4.2, R4.3, R4.4, R4.5, R4.8_

  - [ ]* 11.8 Write component tests for StatusTransitionControl
    - Assert only legal targets render per current status and control is disabled when `Closed`/`Cancelled`
    - _Requirements: R4.1, R4.2, R4.3, R4.4, R4.5, R4.8_

  - [~] 11.9 Implement TicketDetail, CommentList, and CommentForm
    - Create `frontend/src/features/tickets/TicketDetail.jsx` (fields + metadata), `frontend/src/features/comments/CommentList.jsx` (ordered by `createdAt` ascending), `frontend/src/features/comments/CommentForm.jsx` (disabled/hidden when the ticket is `Closed`; disables submit on empty message)
    - _Requirements: R2.2, R6.5, R6.6, R7.1_

  - [ ]* 11.10 Write component tests for CommentForm
    - Assert submit disabled on empty message and the form is disabled when the ticket is `Closed`
    - _Requirements: R6.5, R6.6_

  - [~] 11.11 Implement the three pages
    - Create `frontend/src/features/tickets/TicketListPage.jsx` (composes TicketFilters + TicketList), `CreateTicketPage.jsx` (composes TicketForm), `TicketDetailPage.jsx` (composes TicketDetail + AssigneeSelect + StatusTransitionControl + CommentList + CommentForm)
    - _Requirements: R1.1, R2.1, R2.2, R2.3, R2.4, R3.1, R4.1, R5.1, R6.1, R7.1_

- [ ] 12. Wire routing and end-to-end data flows
  - [~] 12.1 Configure routing in App
    - Update `frontend/src/App.jsx` with `react-router` routes `/` and `/tickets` → TicketListPage, `/tickets/new` → CreateTicketPage, `/tickets/:id` → TicketDetailPage; add navigation
    - _Requirements: R2.1, R2.2_

  - [~] 12.2 Wire the list/search/filter and create flows
    - TicketListPage dispatches `fetchTickets` on mount and when `uiSlice` filters/search change; CreateTicketPage dispatches `createTicket` and navigates to the new ticket; surface `error` via selectors
    - _Requirements: R1.1, R2.1, R2.3, R2.4_

  - [~] 12.3 Wire the detail, transition, assignment, and comment flows
    - TicketDetailPage dispatches `fetchTicketById` and `fetchComments` on mount; wire `transitionStatus`, `assignTicket`, `updateTicket`, and `addComment` to refresh the ticket/comments and surface backend errors inline
    - _Requirements: R2.2, R3.1, R3.4, R4.1, R4.2, R4.3, R4.4, R4.5, R5.1, R6.1, R7.1_

- [~] 13. Final checkpoint - full stack
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional test sub-tasks and can be skipped for a faster MVP; core implementation tasks are never optional.
- Each task references specific requirements (e.g., R4.6) and property-based test tasks reference their design property for traceability.
- Property-based tests use fast-check at a minimum of 100 iterations and are tagged with the exact comment format `// Feature: support-ticket-management-system, Property N: <name>`.
- State-machine properties (1, 2) test pure functions directly; Properties 3–7 run against a test PostgreSQL database (or a transactional test harness) to exercise integration behavior, satisfying "state-machine integration tests pass".
- Checkpoints ensure incremental validation before moving to the next layer.
- No secrets are committed; database configuration comes from environment variables.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["2.1", "3.1", "9.2", "9.3", "10.1"] },
    { "id": 2, "tasks": ["2.2", "3.2", "3.4", "9.1", "10.2", "10.4"] },
    { "id": 3, "tasks": ["3.3", "3.5", "4.1", "4.2", "4.3", "10.3"] },
    { "id": 4, "tasks": ["5.1", "5.8", "10.5", "11.1", "11.3", "11.5", "11.6", "11.7", "11.9"] },
    { "id": 5, "tasks": ["5.2", "5.3", "5.4", "5.5", "11.2", "11.4", "11.8", "11.10", "11.11"] },
    { "id": 6, "tasks": ["5.6", "5.7", "5.9", "7.1", "12.1"] },
    { "id": 7, "tasks": ["7.2", "7.3", "12.2", "12.3"] },
    { "id": 8, "tasks": ["7.4"] },
    { "id": 9, "tasks": ["7.5", "7.6"] }
  ]
}
```
