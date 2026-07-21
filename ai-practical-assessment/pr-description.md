# Pull Request Description

## Summary

Full-stack Support Ticket Management System implementing ticket CRUD, lifecycle state machine, comments, search/filter, and assignment. Built with React 18 + Vite + Redux Toolkit (frontend) and Node.js + Express + PostgreSQL via pg (backend). No authentication — users are pre-seeded and identified via X-User-Id header.

## Features Implemented

1. **Ticket Creation** — form with title, description, priority, optional assignee; status defaults to Open
2. **Ticket Listing** — view all tickets with status/priority filter and keyword search (ILIKE)
3. **Ticket Detail** — full ticket view with edit mode, comments, and status controls
4. **Ticket Editing** — update title, description, priority (rejected if ticket is Closed)
5. **Ticket Assignment** — assign/reassign to seeded users via dropdown
6. **Status Transitions** — controlled state machine: Open → In_Progress → Resolved → Closed, with Cancelled as alternative terminal
7. **Comments** — add and view comments per ticket (rejected if Closed)
8. **Search** — case-insensitive keyword search over title and description
9. **Filtering** — status and priority filters combinable with AND
10. **State Machine Enforcement** — invalid transitions rejected with 409; terminal states are read-only

## Technical Changes

### Frontend
- React 18 SPA with Vite build tooling
- Redux Toolkit store with 4 feature slices (tickets, comments, users, ui)
- createAsyncThunk for all API calls with pending/fulfilled/rejected handling
- Shared Axios instance with X-User-Id interceptor
- React Router with 3 routes (list, create, detail)
- Client-side validation (UX only — backend is authoritative)

### Backend
- Express REST API with layered architecture
- Routes → Controllers → Services → Data Access (plain SQL via pg)
- Shared modules: stateMachine.js, validation.js, errors.js
- currentUser middleware (X-User-Id → req.userId)
- errorHandler middleware (typed errors → HTTP status + JSON)
- Parameterized queries throughout (no SQL injection)

### Database
- 3 tables: users, tickets, comments
- 2 native enum types: ticket_priority, ticket_status
- 5 indexes: status, priority, comments(ticket_id, created_at), trigram GIN on title and description
- CHECK constraints: non-empty fields, timestamp ordering
- Foreign keys: tickets.assigned_to → users, tickets.created_by → users, comments.ticket_id → tickets, comments.created_by → users

## Testing Done

- **260 tests passing** (107 backend + 153 frontend)
- Unit tests: state machine, validation, typed errors, Redux slices, API client
- Component tests: TicketForm, StatusTransitionControl, CommentForm, TicketFilters, AssigneeSelect, CommentList
- Integration tests: supertest for all API endpoints, page-level React tests
- Edge cases: closed-ticket writes, invalid transitions, missing resources, validation errors

## AI Usage Summary

- **Tool**: Kiro
- **Phases**: Requirements analysis, architecture design, task planning, code generation, test generation, debugging, code review
- **Key contribution**: Spec-driven workflow (requirements → design → tasks), boilerplate generation, test authoring
- **Bugs found by AI review**: 4 (all fixed — stale state, duplicate submissions, stale errors, numeric IDs in UI)

## Known Limitations

- No authentication or authorization — any user can perform any operation
- No search input debounce — every keystroke triggers an API call
- Cancelled tickets are terminal but not guarded by `assertNotClosed` (only Closed tickets trigger the read-only guard)
- SQL ILIKE wildcards (%, _) not escaped in search input
- No E2E browser tests

## Future Improvements

- Add search debounce (300ms)
- Extend `assertNotClosed` to `assertNotTerminal` covering both Closed and Cancelled
- Add Playwright E2E tests for critical user flows
- Add optimistic UI updates for status transitions
- Escape ILIKE wildcard characters in search input
