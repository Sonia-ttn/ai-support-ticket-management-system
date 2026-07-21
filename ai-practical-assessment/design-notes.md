# Design Notes

## Architecture

Three-tier architecture:

```
React 18 SPA (Vite) → Express REST API → PostgreSQL
```

- **Frontend**: Single-page app served as static assets, communicates via JSON/HTTP
- **Backend**: Single Express process, layered modules, no microservices
- **Database**: PostgreSQL with native enums, CHECK constraints, and trigram indexes

The acting user is identified via the `X-User-Id` request header (no auth).

## Frontend Design

### State Management: Redux Toolkit + createAsyncThunk + Axios

- **ticketSlice** — ticket entities + loading/error, handles 6 async thunks (fetch, create, update, assign, transition, fetchById)
- **commentSlice** — comment entities per ticket + loading/error, handles fetchComments and addComment
- **userSlice** — seeded users list for assignee dropdown, handles fetchUsers
- **uiSlice** — client-only state: status filter, priority filter, search term

Each thunk uses `createAsyncThunk` with `rejectWithValue(err.response.data)` for structured error propagation. Slices handle `pending/fulfilled/rejected` in `extraReducers`.

### API Layer

Shared Axios instance (`/api` base URL) with a request interceptor that injects `X-User-Id` on every request. Endpoint functions wrap HTTP calls and are consumed by thunks.

### Component Structure

- `TicketForm` — shared create/edit form with client-side validation (UX only)
- `TicketFilters` — status/priority dropdowns + keyword input → dispatches to uiSlice
- `TicketList` / `TicketListItem` — renders ticket rows, click navigates to detail
- `AssigneeSelect` — dropdown populated from userSlice
- `StatusTransitionControl` — renders only legal transitions from the mirrored state machine
- `CommentList` / `CommentForm` — ordered comment display + submission (disabled when Closed)

## Backend Design

```
Routes → Controllers → Services → Data Access
```

- **Routes** — map HTTP method+path to controller functions
- **Controllers** — translate req/res, no business logic
- **Services** — orchestrate validation, state machine checks, existence verification, then call data access; throw typed errors on rule violations
- **Data Access** — parameterized SQL via pg pool, camelCase row mapping

### Shared Modules

- `stateMachine.js` — ALLOWED_TRANSITIONS map, canTransition, assertTransition, assertNotClosed
- `validation.js` — validateTicketCreate, validateTicketUpdate, validateComment
- `errors.js` — ValidationError (400), NotFoundError (404), ConflictError (409)

## Database Design

### Tables (3)

| Table | Purpose |
|-------|---------|
| `users` | Pre-seeded user accounts (5 records) |
| `tickets` | Support requests with lifecycle state |
| `comments` | Messages attached to tickets |

### Enums (2)

- `ticket_priority`: Low, Medium, High, Critical
- `ticket_status`: Open, In_Progress, Resolved, Closed, Cancelled

### CHECK Constraints

- `btrim(title) > 0`, `btrim(description) > 0`, `btrim(message) > 0` — non-empty backstop
- `tickets_time_order`: `created_at <= updated_at`

### Indexes (5)

- `idx_tickets_status` — equality filter on status
- `idx_tickets_priority` — equality filter on priority
- `idx_comments_ticket` — comment retrieval by ticket + created_at
- `idx_tickets_title_trgm` — trigram GIN for ILIKE keyword search on title
- `idx_tickets_desc_trgm` — trigram GIN for ILIKE keyword search on description

## Validation Strategy

Centralized in `backend/src/shared/validation.js`. Services call validation before any persistence. The database CHECK constraints and native enums act as a second line of defense. Frontend forms validate for UX only — backend is always authoritative.

## Error Handling Strategy

1. Services throw typed errors (`ValidationError`, `NotFoundError`, `ConflictError`)
2. Errors propagate to the `errorHandler` middleware (registered last)
3. Middleware maps error type → HTTP status code and emits consistent JSON:
   ```json
   { "error": { "code": "VALIDATION_ERROR", "message": "title is required" } }
   ```
4. Unhandled errors → 500 with `INTERNAL_ERROR` code, no internal details leaked
5. Frontend thunks use `rejectWithValue` to surface error messages inline in the UI

## Testing Strategy

See `test-strategy.md` for full details.
