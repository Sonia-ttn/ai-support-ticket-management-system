# Test Strategy

## Test Scope

All business logic, state management, API boundaries, and UI interactions are tested. Tests run via Vitest in both `backend/` and `frontend/`.

## Unit Tests

### Backend Unit Tests
- **State machine** (`stateMachine.test.js`) — exhaustive transition validation: every valid pair succeeds, every invalid pair throws ConflictError, terminal states reject all transitions
- **Validation** (`validation.test.js`) — validateTicketCreate, validateTicketUpdate, validateComment: empty fields, whitespace-only, out-of-set enums, length limits, valid inputs pass
- **Typed errors** (`errors.test.js`) — ValidationError, NotFoundError, ConflictError carry correct code and message

### Frontend Unit Tests
- **ticketSlice** — reducers for pending/fulfilled/rejected, clearCurrent, clearError; selectors return correct state shape
- **commentSlice** — reducers for fetchComments/addComment lifecycle; selectors
- **userSlice** — fetchUsers lifecycle; selectUsers, selectUserDisplayName
- **uiSlice** — setStatusFilter, setPriorityFilter, setSearchTerm; selectFilters, selectSearchTerm
- **stateMachine (lib)** — legalTargets returns correct next states for each status
- **API client/endpoints** — Axios instance configuration, interceptor injects X-User-Id

## Component Tests (Testing Library)

- **TicketForm** — submit disabled on empty fields, inline validation messages, valid input enables submit
- **StatusTransitionControl** — renders only legal buttons per status, disabled for Closed/Cancelled, shows "No further transitions" for terminal states
- **CommentForm** — submit disabled on empty message, disabled when ticket is Closed, calls onSubmit with trimmed message
- **CommentList** — renders comments in order, displays author names
- **TicketFilters** — dropdowns and search input dispatch uiSlice actions
- **AssigneeSelect** — renders user options, calls onChange with selected user ID
- **TicketList / TicketListItem** — renders ticket rows with correct fields

## API / Integration Tests (supertest)

- **Middleware tests** — currentUser rejects missing/non-numeric X-User-Id; errorHandler maps error types to correct HTTP status codes
- **Ticket endpoints** — POST /api/tickets (201, 400), GET /api/tickets (200, filtering, search), GET /api/tickets/:id (200, 404), PATCH /api/tickets/:id (200, 409 closed), PATCH /api/tickets/:id/assignee (200, 400, 409), PATCH /api/tickets/:id/status (200, 409 invalid transition)
- **Comment endpoints** — POST /api/tickets/:id/comments (201, 400, 404, 409 closed), GET /api/tickets/:id/comments (200)
- **User endpoints** — GET /api/users (200)

## Edge Case Tests

- Transitioning a Closed ticket → 409
- Transitioning Resolved → In_Progress → 409
- Editing a Closed ticket → 409
- Commenting on a Closed ticket → 409
- Assigning to non-existent user → 400
- Comment on non-existent ticket → 404
- Empty/whitespace title, description, message → 400

## Page Integration Tests (Frontend)

- **TicketListPage** — fetches and renders tickets, filters trigger refetch, navigation to detail/create
- **CreateTicketPage** — form submission dispatches createTicket, handles success redirect and error display
- **TicketDetailPage** — loads ticket + comments, edit/assign/transition/comment flows, clearCurrent on mount
- **AppRouting** — route paths render correct pages

## Tests Not Covered

- **E2E browser tests** (Playwright/Cypress) — not implemented; all UI testing is component/integration level via Testing Library + jsdom
- **Performance/load tests** — out of scope for this project
- **Accessibility audits** — no automated a11y testing configured
- **Visual regression tests** — no screenshot comparison
