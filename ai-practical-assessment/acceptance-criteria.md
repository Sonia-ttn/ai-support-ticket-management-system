# Acceptance Criteria

## Core

- [x] A user can create a ticket via the UI with title, description, and priority.
- [x] A user can view all tickets from the database on the ticket list page.
- [x] A user can open a ticket detail view showing all ticket fields and comments.
- [x] A user can update ticket fields (title, description, priority) and reassign the ticket to a different user.
- [x] A user can add comments to a ticket.
- [x] Status changes only through valid transitions; invalid ones are rejected by the backend with a 409 error.
- [x] Keyword search and status filter work on the ticket list page.
- [x] Data remains available after a server restart (PostgreSQL persistence).
- [x] Backend validation prevents invalid records (empty title, empty description, invalid priority, invalid status transitions).
- [x] No secrets committed to the repository (credentials are stored in `.env` which is git-ignored).
- [x] State-machine integration tests pass (valid transitions succeed, invalid transitions are rejected).

---

## Validation

- [x] Title is required — submitting without a title returns a 400 error naming the missing field.
- [x] Description is required — submitting without a description returns a 400 error naming the missing field.
- [x] Priority must be one of `Low`, `Medium`, `High`, `Critical` — any other value returns a 400 error.
- [x] Comment message is required — submitting an empty comment returns a 400 error.
- [x] Assignee must reference an existing seeded user — assigning to a non-existent user ID returns a 400 error.
- [x] Status must be one of `Open`, `In_Progress`, `Resolved`, `Closed`, `Cancelled` — invalid values are rejected.
- [x] Ticket title is limited to 200 characters; description and comment message to 5000 characters.
- [x] Frontend forms disable the submit button and show inline error messages when required fields are empty or invalid (UX validation — backend remains authoritative).

---

## Status State Machine

- [x] `Open → In_Progress` — valid transition, succeeds with 200.
- [x] `In_Progress → Resolved` — valid transition, succeeds with 200.
- [x] `Resolved → Closed` — valid transition, succeeds with 200.
- [x] `Open → Cancelled` — valid transition, succeeds with 200.
- [x] `In_Progress → Cancelled` — valid transition, succeeds with 200.
- [x] `Resolved → In_Progress` — **invalid** transition, rejected with 409 `CONFLICT`.
- [x] Any transition out of `Closed` or `Cancelled` — **invalid**, rejected with 409.
- [x] Editing, reassigning, or commenting on a `Closed` ticket is rejected with 409.
- [x] The frontend `StatusTransitionControl` component only renders buttons for legal next statuses; it shows "No further transitions" for terminal statuses.

---

## Error Handling

- [x] Missing required fields return `400` with `{ error: { code: "VALIDATION_ERROR", message: "<field> is required" } }`.
- [x] Requests for non-existent tickets or comments return `404` with `{ error: { code: "NOT_FOUND", message: "..." } }`.
- [x] Invalid status transitions return `409` with `{ error: { code: "CONFLICT", message: "Invalid status transition: X -> Y" } }`.
- [x] Writes to a closed ticket return `409` with `{ error: { code: "CONFLICT", message: "Ticket is closed and cannot be modified" } }`.
- [x] Missing or non-numeric `X-User-Id` header returns `400` with a validation error.
- [x] Unhandled server errors return `500` with `{ error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred." } }` — no internal details are leaked.
- [x] The frontend displays error messages inline when API requests fail (e.g., server error banner on the create form, alert on the detail page).

---

## Testing

- [x] Backend unit tests: state machine (`stateMachine.test.js`), validation (`validation.test.js`), typed errors (`errors.test.js`).
- [x] Backend service tests: ticket service (create, list, getById, update, assign, transitionStatus) and comment service with mocked data-access layer.
- [x] Backend API integration tests (supertest): middleware (`currentUser`, `errorHandler`), all ticket and comment endpoints, filter/search query params, 400/404/409/500 status code paths.
- [x] Frontend unit tests: all Redux slices (`ticketSlice`, `commentSlice`, `userSlice`, `uiSlice`), state machine mirror, API client/endpoints.
- [x] Frontend component tests: `TicketForm`, `TicketFilters`, `TicketList`, `TicketDetail`, `AssigneeSelect`, `StatusTransitionControl`, `CommentForm`, `CommentList`.
- [x] Frontend integration tests: `TicketListPage`, `CreateTicketPage`, `TicketDetailPage`, `AppRouting`.

---

## Documentation

- [x] `README.md` contains full local setup instructions (prerequisites, PostgreSQL setup, environment variables, database initialisation, backend start, frontend start, running tests).
- [x] `api-contract.md` documents all API endpoints with request/response shapes and error responses.
- [x] `data-model.md` documents the database schema and entity relationships.
- [x] `design-notes.md` covers architecture, frontend design, backend design, database design, validation strategy, and error handling strategy.
- [x] `test-strategy.md` defines test scope, test tiers, and what is not covered.
- [x] `test-results.md` records actual test run output.
- [x] `debugging-notes.md` documents issues encountered and how they were investigated and resolved.
- [x] `code-review-notes.md` and `review-fixes.md` record the AI-assisted code review and changes made.
- [x] `reflection.md` covers what was built, how AI was used, what AI got wrong, and what would be improved.
- [x] `pr-description.md` summarises all changes, testing done, and known limitations.
- [x] `tool-workflow.md` documents how Kiro was used throughout the development lifecycle.
- [x] Prompt history is recorded under `ai-prompts/` grouped by activity (planning, design, implementation, testing, debugging, code-review, documentation).
- [x] Kiro spec artifacts are in `tool-specific/kiro-specs/` (`requirements.md`, `design.md`, `tasks.md`).
