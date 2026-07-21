# Design Document

## Overview

The Support Ticket Management System is a single deployable full-stack web application implemented as a simple three-tier architecture: a React 18 (Vite) single-page application talks to a Node.js/Express REST API, which reads and writes a PostgreSQL database. Users are pre-seeded in the database; there is no login, registration, session management, or role-based access control. Every request carries the identity of the acting user through a single HTTP header (`X-User-Id`), and any user may view all tickets and perform any ticket operation.

The heart of the system is the **ticket lifecycle state machine**. Tickets are created in the `Open` state and move through a controlled set of transitions to a terminal `Closed` or `Cancelled` state. Transition legality, closed-ticket read-only enforcement, field validation, and referential integrity (assignee exists, ticket exists for a comment) are all enforced on the backend so that the database never holds an invalid record.

This design deliberately keeps the structure small and concrete. It uses a straightforward layering of routes → controllers → services → data access with plain SQL through the `pg` (node-postgres) driver. The following patterns are intentionally **excluded** per project constraints: microservices, repository pattern, dependency injection frameworks, CQRS, event sourcing, message queues, caching, monitoring/observability tooling, dedicated security architecture, authentication design, and scalability planning.

### Requirements Addressed

This design covers all eight functional requirements: ticket creation (R1), viewing/listing with filter and keyword search (R2), assignment (R3), status lifecycle management (R4), editing (R5), comment creation (R6), comment viewing (R7), and data persistence and integrity (R8).

## Architecture

The system is a classic 3-tier application. The React SPA is served as static assets and communicates with the Express API over JSON/HTTP. The API is the only component that talks to PostgreSQL.

```mermaid
flowchart LR
    subgraph Browser
        SPA["React 18 SPA (Vite)\nRedux Toolkit store\ncreateAsyncThunk + Axios"]
    end
    subgraph Server["Node.js / Express REST API"]
        RT["Routes"] --> CT["Controllers"]
        CT --> SVC["Services\n(business logic +\nstate machine +\nvalidation)"]
        SVC --> DA["Data Access\n(plain SQL via pg)"]
    end
    DB[("PostgreSQL\ntickets, comments,\nusers (seeded)")]

    SPA -- "JSON / HTTP\nX-User-Id header" --> RT
    DA -- "SQL" --> DB
```

Request path in one line: **UI action → dispatch async thunk (createAsyncThunk) → Axios HTTP + `X-User-Id` → Express route → controller → service (validation + state machine) → data access → PostgreSQL → JSON response → thunk fulfilled → slice reducer updates store → UI re-render.**

Key architectural decisions and rationale:

- **Single Express app, layered by module, no repository/DI.** A simple routes → controllers → services → data-access split gives clear separation of concerns without indirection. Services hold all business logic (state machine, validation orchestration); data-access modules hold SQL. This satisfies the "keep it simple" constraint while still being testable (services can be unit-tested against a test database or with the state machine tested in isolation).
- **Plain SQL via `pg`.** No ORM. Queries are explicit and easy to reason about for a two-table domain.
- **Current user via `X-User-Id` header.** With authentication out of scope, the acting user must still be known (needed for `createdBy` on tickets and comments). A single header carries this, resolved by a lightweight middleware into `req.userId`.
- **Validation and state-machine checks live on the backend** so the database is the source of truth and never stores invalid records (R8, Core Acceptance Criteria). The frontend mirrors a subset of validation for UX only.

## Frontend Architecture

The frontend is a React 18 application built with Vite and using Redux Toolkit for state management. Asynchronous data fetching uses **`createAsyncThunk`** thunks that call the REST API through a shared **Axios** instance. Each thunk dispatches `pending`/`fulfilled`/`rejected` actions, which the owning slice handles in `extraReducers` to track `status`/`loading` and `error` alongside its entities — a straightforward, explicit approach with no extra data-access abstraction.

### State Management

The Redux store (`configureStore`) is composed of feature slices:

- **`ticketSlice`** — holds ticket entities plus `status`/`loading` and `error` fields. Its `extraReducers` handle the pending/fulfilled/rejected states of the ticket thunks (`fetchTickets`, `fetchTicketById`, `createTicket`, `updateTicket`, `assignTicket`, `transitionStatus`).
- **`commentSlice`** — holds comment entities (per ticket) plus `status`/`loading` and `error`. Its `extraReducers` handle `fetchComments` and `addComment`.
- **`userSlice`** — holds the seeded users list (for the assignee dropdown) plus `status`/`loading` and `error`, populated by `fetchUsers`.
- **`uiSlice`** — client-only UI state: active status/priority filter values, keyword search term, and detail-view selection. This state drives list querying and is not persisted server-side.

Components read state with `useSelector` (via selectors) and trigger work with `useDispatch`, dispatching the thunks above or plain `uiSlice` actions.

A shared Axios instance is configured once with the API base URL and a request **interceptor** that injects the `X-User-Id` header on every request from a configurable current-user value (e.g., an env var or a simple user-picker in the header bar for development). All thunks call the API through this instance.

```mermaid
flowchart TD
    UI["React Components"] -->|dispatch filter/search| uiSlice["uiSlice (filters, search, selection)"]
    UI -->|dispatch thunks: fetchTickets, createTicket, ...| Thunks["createAsyncThunk thunks"]
    uiSlice -->|filter/search args via useSelector| Thunks
    Thunks -->|Axios request + X-User-Id interceptor| API["Express REST API"]
    Thunks -->|pending/fulfilled/rejected| Slices["ticketSlice / commentSlice / userSlice\n(entities + status/error)"]
    Slices -->|useSelector| UI
```

### Pages, Components, and Routing

Routing uses `react-router`:

| Route | Page | Purpose |
| --- | --- | --- |
| `/` or `/tickets` | `TicketListPage` | List all tickets with status/priority filters and keyword search (R2.1, R2.3, R2.4) |
| `/tickets/new` | `CreateTicketPage` | Form to create a ticket (R1) |
| `/tickets/:id` | `TicketDetailPage` | Ticket attributes, edit fields, assign, status transition controls, and comment thread (R2.2, R3, R4, R5, R6, R7) |

Component breakdown:

- `TicketList` / `TicketListItem` — renders tickets; row click navigates to detail.
- `TicketFilters` — status and priority dropdowns plus a keyword search input; writes to `uiSlice`.
- `TicketForm` — shared create/edit form with client-side validation (non-empty title/description, priority in the allowed set).
- `TicketDetail` — shows ticket fields and metadata.
- `AssigneeSelect` — dropdown of seeded users for assignment/reassignment (R3).
- `StatusTransitionControl` — shows only the transitions legal from the current status (derived from the same allowed-transitions map the backend uses), disabled entirely when the ticket is `Closed` or `Cancelled` (R4).
- `CommentList` / `CommentForm` — displays comments ordered by `createdAt` ascending (R7) and posts new comments; the form is hidden/disabled when the ticket is `Closed` (R6.6).

### Client-Side Validation (UX only)

The forms validate non-empty title/description/message and enforce the priority enum before sending a request, giving fast feedback. This is strictly a UX aid — the backend re-validates everything and remains authoritative.

## Backend Architecture

The backend is a single Express application organized as simple modules. There is no repository pattern and no dependency-injection framework. Layers call the next layer directly by importing its functions.

```mermaid
flowchart TD
    REQ["HTTP Request\n(+ X-User-Id)"] --> MW["Middleware\ncurrentUser + JSON body parse"]
    MW --> RT["Routes\n(ticketRoutes, commentRoutes)"]
    RT --> CT["Controllers\nparse req, shape res"]
    CT --> SVC["Services\nticketService, commentService\n(validation + state machine)"]
    SVC --> DA["Data Access\nticketData, commentData, userData\n(plain SQL via pg pool)"]
    DA --> DB[("PostgreSQL")]
    CT --> EH["Error Handling Middleware\nmaps errors -> JSON + status"]
```

Layer responsibilities:

- **Middleware** — `currentUser` reads `X-User-Id` and sets `req.userId` (rejects with 400 if absent/malformed); JSON body parsing; the error-handling middleware is registered last.
- **Routes** — map HTTP method + path to a controller function.
- **Controllers** — translate HTTP request into service arguments, then translate service results/errors into HTTP responses. No business logic here.
- **Services** — the business core: orchestrate validation (via the validation module), apply the state-machine transition rules, enforce closed-ticket read-only rules, and call data access. Services throw typed application errors (e.g., `ValidationError`, `NotFoundError`, `ConflictError`) that the error middleware maps to status codes.
- **Data Access** — functions that run parameterized SQL through a shared `pg` connection pool. No SQL lives outside this layer.
- **Shared modules** — `stateMachine.js` (allowed-transitions map + `canTransition`/`assertTransition`), `validation.js` (field and enum checks), and `errors.js` (error classes).

The `pg` pool is created once at startup and shared. Parameterized queries (`$1, $2, ...`) are used everywhere to avoid SQL injection.

## Components and Interfaces

This section summarizes the key module interfaces on both tiers. Signatures are illustrative (JavaScript).

### Backend service interfaces

```js
// ticketService.js
create({ title, description, priority, assignedTo }, actingUserId) -> Ticket        // R1
list({ status, priority, q }) -> Ticket[]                                            // R2.1, R2.3, R2.4
getById(id) -> Ticket & { comments: Comment[] }   // throws NotFoundError            // R2.2, R2.5
update(id, { title, description, priority }) -> Ticket   // throws Conflict if Closed // R5, R4.8
assign(id, assignedTo) -> Ticket    // throws Validation if user missing / Conflict if Closed // R3
transitionStatus(id, nextStatus) -> Ticket  // throws Conflict on illegal transition // R4

// commentService.js
create(ticketId, { message }, actingUserId) -> Comment   // 404 if ticket missing, 409 if Closed // R6, R8.4
listForTicket(ticketId) -> Comment[]   // ordered by createdAt ascending             // R7
```

### Shared module interfaces

```js
// stateMachine.js
canTransition(from, to) -> boolean
assertTransition(from, to) -> void        // throws ConflictError
assertNotClosed(ticket) -> void           // throws ConflictError when status === 'Closed'
ALLOWED_TRANSITIONS, TERMINAL_STATES

// validation.js
validateTicketCreate(input) -> void       // throws ValidationError
validateTicketUpdate(input) -> void       // throws ValidationError
validateComment(input) -> void            // throws ValidationError

// errors.js
class ValidationError  // -> HTTP 400
class NotFoundError    // -> HTTP 404
class ConflictError    // -> HTTP 409
```

### Data-access interfaces

```js
// ticketData.js
insert(fields) -> Ticket
query(filters) -> Ticket[]
findById(id) -> Ticket | null
update(id, fields) -> Ticket
// commentData.js
insert(fields) -> Comment
findByTicket(ticketId) -> Comment[]
// userData.js
exists(userId) -> boolean
list() -> User[]
```

### Frontend interfaces (async thunks + selectors)

Thunks are created with `createAsyncThunk` and call the API through the shared Axios instance. Components dispatch them via `useDispatch` and read the resulting slice state via `useSelector` (selectors).

```js
// api/client.js — shared Axios instance
// axios.create({ baseURL: '/api' }) with a request interceptor that sets X-User-Id

// features/tickets/ticketSlice.js thunks:
fetchTickets({ status, priority, q })   // GET /api/tickets
fetchTicketById(id)                     // GET /api/tickets/:id
createTicket({ title, description, priority, assignedTo? })  // POST /api/tickets
updateTicket({ id, changes })           // PATCH /api/tickets/:id
assignTicket({ id, assignedTo })        // PATCH /api/tickets/:id/assignee
transitionStatus({ id, status })        // PATCH /api/tickets/:id/status

// features/comments/commentSlice.js thunks:
fetchComments(ticketId)                 // GET /api/tickets/:id/comments
addComment({ ticketId, message })       // POST /api/tickets/:id/comments

// features/users/userSlice.js thunks:
fetchUsers()                            // GET /api/users

// Selectors expose entities plus loading/error, e.g.:
selectTickets(state), selectTicketById(state, id), selectTicketsLoading(state), selectTicketsError(state)
selectComments(state, ticketId), selectCommentsError(state)
selectUsers(state)
```

## Data Models

### Domain Entities

**Ticket**

| Attribute | Type | Notes |
| --- | --- | --- |
| id | integer (serial) | Primary key, unique (R8.1) |
| title | string (≤200) | Required, non-empty |
| description | string (≤5000) | Required, non-empty |
| priority | enum | One of `Low`, `Medium`, `High`, `Critical` |
| status | enum | One of `Open`, `In_Progress`, `Resolved`, `Closed`, `Cancelled`; created as `Open` |
| assignedTo | integer or null | FK → users.id; `null` = unassigned |
| createdBy | integer | FK → users.id; set from `X-User-Id` |
| createdAt | timestamptz | Set on create (UTC) |
| updatedAt | timestamptz | Set on create and every modification; `createdAt <= updatedAt` (R8.5) |

**Comment**

| Attribute | Type | Notes |
| --- | --- | --- |
| id | integer (serial) | Primary key, unique (R8.2) |
| ticketId | integer | FK → tickets.id, required (R8.3) |
| message | string (≤5000) | Required, non-empty |
| createdBy | integer | FK → users.id; set from `X-User-Id` |
| createdAt | timestamptz | Set on create (UTC) |

**User** (seeded — referenced only)

The `users` table is pre-seeded and not managed by this application (user CRUD is out of scope). It is referenced by foreign keys and by assignee/creator existence checks. Minimal shape: `id`, `display_name`, `email`.

### Database Schema (PostgreSQL DDL)

Enums are enforced with PostgreSQL native enum types for `priority` and `status`. Column names use `snake_case`; the API layer maps to `camelCase` in JSON.

```sql
-- Enum types
CREATE TYPE ticket_priority AS ENUM ('Low', 'Medium', 'High', 'Critical');
CREATE TYPE ticket_status   AS ENUM ('Open', 'In_Progress', 'Resolved', 'Closed', 'Cancelled');

-- Seeded users (managed outside this app; shown for FK reference)
CREATE TABLE IF NOT EXISTS users (
    id           SERIAL PRIMARY KEY,
    display_name TEXT NOT NULL,
    email        TEXT NOT NULL UNIQUE
);

-- Tickets
CREATE TABLE IF NOT EXISTS tickets (
    id          SERIAL PRIMARY KEY,
    title       VARCHAR(200) NOT NULL CHECK (length(btrim(title)) > 0),
    description VARCHAR(5000) NOT NULL CHECK (length(btrim(description)) > 0),
    priority    ticket_priority NOT NULL,
    status      ticket_status NOT NULL DEFAULT 'Open',
    assigned_to INTEGER NULL REFERENCES users(id),
    created_by  INTEGER NOT NULL REFERENCES users(id),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT tickets_time_order CHECK (created_at <= updated_at)  -- R8.5
);

-- Comments
CREATE TABLE IF NOT EXISTS comments (
    id         SERIAL PRIMARY KEY,
    ticket_id  INTEGER NOT NULL REFERENCES tickets(id),   -- R8.3
    message    VARCHAR(5000) NOT NULL CHECK (length(btrim(message)) > 0),
    created_by INTEGER NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for filter / search (R2.3, R2.4)
CREATE INDEX IF NOT EXISTS idx_tickets_status   ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_priority ON tickets(priority);
CREATE INDEX IF NOT EXISTS idx_comments_ticket  ON comments(ticket_id, created_at);

-- Case-insensitive keyword search over title/description (R2.4)
CREATE INDEX IF NOT EXISTS idx_tickets_title_trgm ON tickets USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_tickets_desc_trgm  ON tickets USING gin (description gin_trgm_ops);
-- (requires: CREATE EXTENSION IF NOT EXISTS pg_trgm;)
```

Notes:

- CHECK constraints on `btrim(...) > 0` enforce non-empty title/description/message at the database level as a backstop to service-layer validation.
- The `tickets_time_order` CHECK enforces R8.5 (`createdAt <= updatedAt`) durably.
- Native enum types make an out-of-set priority or status impossible to persist, backing the enum validation rules.
- The trigram GIN indexes support `ILIKE '%keyword%'` keyword search efficiently; if `pg_trgm` is unavailable, plain `ILIKE` still works correctly (just without index acceleration).

### Ticket Lifecycle State Machine

The lifecycle is the central domain rule. It is implemented as a single **allowed-transitions map** shared by validation logic (and mirrored on the frontend for showing legal controls).

```mermaid
stateDiagram-v2
    [*] --> Open
    Open --> In_Progress
    Open --> Cancelled
    In_Progress --> Resolved
    In_Progress --> Cancelled
    Resolved --> Closed
    Closed --> [*]
    Cancelled --> [*]
```

Exact allowed transitions (everything else is invalid, including `Resolved → In_Progress`):

| From | Allowed To |
| --- | --- |
| Open | In_Progress, Cancelled |
| In_Progress | Resolved, Cancelled |
| Resolved | Closed |
| Closed | (none — terminal, read-only) |
| Cancelled | (none — terminal) |

Transition-validation approach (the code the service uses):

```js
// stateMachine.js
const ALLOWED_TRANSITIONS = {
  Open:        ['In_Progress', 'Cancelled'],
  In_Progress: ['Resolved', 'Cancelled'],
  Resolved:    ['Closed'],
  Closed:      [],
  Cancelled:   [],
};

const TERMINAL_STATES = ['Closed', 'Cancelled'];

function canTransition(from, to) {
  return (ALLOWED_TRANSITIONS[from] || []).includes(to);
}

// Throws ConflictError (-> HTTP 409) when the transition is not permitted.
function assertTransition(from, to) {
  if (!canTransition(from, to)) {
    throw new ConflictError(`Invalid status transition: ${from} -> ${to}`);
  }
}

module.exports = { ALLOWED_TRANSITIONS, TERMINAL_STATES, canTransition, assertTransition };
```

A separate `assertNotClosed(ticket)` guard rejects any write (edit, assign, comment, transition) when `ticket.status === 'Closed'` with a "ticket is closed" message (R4.8, R6.6).

## API Design

All endpoints are JSON over HTTP. Every request must include the `X-User-Id` header identifying the acting seeded user; the `currentUser` middleware resolves it into `req.userId`. Request/response bodies use `camelCase`. There is no authentication and no role checks — any known user may call any endpoint.

Base path: `/api`.

| Method | Path | Description | Request body | Success response |
| --- | --- | --- | --- | --- |
| GET | `/api/tickets` | List all tickets; supports filter and keyword search via query params (`status`, `priority`, `q`) | — | `200` `[ Ticket, ... ]` |
| GET | `/api/tickets/:id` | Get a single ticket with its comments | — | `200` `{ ...Ticket, comments: [Comment, ...] }` |
| POST | `/api/tickets` | Create a ticket (status set to `Open`, `createdBy` from header) | `{ title, description, priority, assignedTo? }` | `201` `Ticket` |
| PATCH | `/api/tickets/:id` | Edit title/description/priority (rejected if `Closed`) | `{ title?, description?, priority? }` | `200` `Ticket` |
| PATCH | `/api/tickets/:id/assignee` | Assign or reassign to an existing user (rejected if `Closed`) | `{ assignedTo }` | `200` `Ticket` |
| PATCH | `/api/tickets/:id/status` | Transition status per lifecycle rules | `{ status }` | `200` `Ticket` |
| GET | `/api/tickets/:id/comments` | List a ticket's comments ordered by `createdAt` ascending | — | `200` `[ Comment, ... ]` |
| POST | `/api/tickets/:id/comments` | Add a comment (rejected if ticket `Closed` or does not exist) | `{ message }` | `201` `Comment` |
| GET | `/api/users` | List seeded users (for the assignee dropdown) | — | `200` `[ User, ... ]` |

Query parameters for `GET /api/tickets`:

- `status` — one of the status enum values; filters to matching tickets (R2.3).
- `priority` — one of the priority enum values; filters to matching tickets (R2.3).
- `q` — keyword; returns tickets whose `title` or `description` contains the keyword, case-insensitive (R2.4). Filters and keyword combine with AND.

Representative shapes:

```jsonc
// Ticket
{
  "id": 12,
  "title": "Login page returns 500",
  "description": "Steps to reproduce ...",
  "priority": "High",
  "status": "Open",
  "assignedTo": 3,          // or null when unassigned
  "createdBy": 1,
  "createdAt": "2025-01-15T09:30:00.000Z",
  "updatedAt": "2025-01-15T09:30:00.000Z"
}

// Comment
{
  "id": 44,
  "ticketId": 12,
  "message": "Investigating the auth service.",
  "createdBy": 3,
  "createdAt": "2025-01-15T10:00:00.000Z"
}

// Error (see Error Handling)
{ "error": { "code": "VALIDATION_ERROR", "message": "title is required" } }
```

How the current user is conveyed: the client sends `X-User-Id: <seeded user id>` on every request. The server uses it for `createdBy` on tickets (R1.3) and comments (R6.3). A missing or non-numeric header yields `400`.

## Folder Structure

A simple two-folder layout in one repository: `frontend/` for the React app and `backend/` for the Express API. No microservices, one deployable per side.

```
ai-support-ticket-management-system/
├── README.md
├── frontend/                      # React 18 + Vite SPA
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── app/
│       │   └── store.js            # configureStore: ticketSlice + commentSlice + userSlice + uiSlice
│       ├── api/
│       │   ├── client.js           # shared Axios instance + X-User-Id interceptor
│       │   └── endpoints.js        # API call functions used by thunks
│       ├── features/
│       │   ├── ui/uiSlice.js       # filters, search term, selection
│       │   ├── tickets/
│       │   │   ├── ticketSlice.js  # entities + status/error, createAsyncThunk thunks, extraReducers
│       │   │   ├── TicketListPage.jsx
│       │   │   ├── CreateTicketPage.jsx
│       │   │   ├── TicketDetailPage.jsx
│       │   │   ├── TicketForm.jsx
│       │   │   ├── TicketFilters.jsx
│       │   │   ├── AssigneeSelect.jsx
│       │   │   └── StatusTransitionControl.jsx
│       │   ├── comments/
│       │   │   ├── commentSlice.js # entities + status/error, fetchComments/addComment thunks
│       │   │   ├── CommentList.jsx
│       │   │   └── CommentForm.jsx
│       │   └── users/
│       │       └── userSlice.js    # seeded users list + status/error, fetchUsers thunk
│       └── lib/
│           └── stateMachine.js     # allowed-transitions map (mirror of backend)
│
└── backend/                       # Node.js + Express API
    ├── package.json
    └── src/
        ├── index.js                # app bootstrap, pool, middleware, error handler
        ├── db/
        │   ├── pool.js             # pg Pool
        │   ├── schema.sql          # DDL above
        │   └── seed.sql            # seeded users
        ├── middleware/
        │   ├── currentUser.js      # X-User-Id -> req.userId
        │   └── errorHandler.js     # maps errors -> JSON + status
        ├── routes/
        │   ├── ticketRoutes.js
        │   ├── commentRoutes.js
        │   └── userRoutes.js
        ├── controllers/
        │   ├── ticketController.js
        │   ├── commentController.js
        │   └── userController.js
        ├── services/
        │   ├── ticketService.js
        │   └── commentService.js
        ├── data/
        │   ├── ticketData.js       # plain SQL (pg)
        │   ├── commentData.js
        │   └── userData.js
        └── shared/
            ├── stateMachine.js     # allowed-transitions map + assertTransition
            ├── validation.js       # field + enum checks
            └── errors.js           # ValidationError, NotFoundError, ConflictError
        └── test/
            ├── stateMachine.test.js
            ├── validation.test.js
            └── lifecycle.integration.test.js
```

## Component Interaction

**Frontend → Redux → API:**

1. A component reads slice state with `useSelector` (e.g., `selectTickets`) and, on mount or when filters change, dispatches a fetch thunk (e.g., `fetchTickets(filterArgs)`) via `useDispatch`. Filter/search args come from `uiSlice` selectors.
2. User actions dispatch either a `uiSlice` action (change filter/search) or a data thunk (e.g., `createTicket(...)`).
3. The thunk calls the shared Axios instance, whose request interceptor attaches the `X-User-Id` header and performs the HTTP request.
4. On `fulfilled`, the owning slice's `extraReducers` update its state from the response — either merging the returned entity directly, or the component re-dispatches the relevant fetch thunk (e.g., `fetchTicketById(id)`, `fetchComments(ticketId)`) to refresh data. There is no cache-tag invalidation; the `pending`/`fulfilled`/`rejected` lifecycle drives the slice's `loading` and `error` fields, which components read with `useSelector` for inline UI feedback.

**Backend layer interaction:**

1. `currentUser` middleware sets `req.userId`; body parser populates `req.body`.
2. A route forwards to a controller.
3. The controller extracts params/body and calls a service function (e.g., `ticketService.transitionStatus(id, nextStatus)`).
4. The service validates input via `validation.js`, applies `stateMachine.assertTransition` / `assertNotClosed`, verifies referential existence (assignee/ticket) via data-access lookups, then calls data-access to persist. On any rule breach it throws a typed error.
5. Data-access runs parameterized SQL through the shared pool and returns rows mapped to `camelCase`.
6. The controller sends the JSON result; thrown errors propagate to the error-handling middleware, which produces the standard error response.

## Data Flow

Key flows described as request lifecycles.

**Create ticket (R1):**
`CreateTicketPage` submit → dispatch `createTicket({title, description, priority, assignedTo?})` → Axios `POST /api/tickets` with `X-User-Id` → `ticketController.create` → `ticketService.create`: validate non-empty title/description and priority enum; if `assignedTo` present, verify the user exists; set `status='Open'`, `createdBy=req.userId`, timestamps → `ticketData.insert` → row returned → `201 Ticket` → thunk `fulfilled`: `ticketSlice` adds the returned ticket to state (or the page re-dispatches `fetchTickets`) → list re-renders.

**List / search / filter (R2.1, R2.3, R2.4):**
`TicketFilters` writes `status`/`priority`/`q` to `uiSlice` → the list page (watching those selectors) re-dispatches `fetchTickets` with new args → Axios `GET /api/tickets?status=&priority=&q=` → `ticketController.list` → `ticketService.list` builds a parameterized `WHERE` (equality on status/priority, `ILIKE '%q%'` on title OR description) → `ticketData.query` → `200 [Ticket]` → thunk `fulfilled`: `ticketSlice` replaces its ticket list → list re-renders.

**Status transition (R4):**
`StatusTransitionControl` (only offers legal targets) → dispatch `transitionStatus({id, status})` → Axios `PATCH /api/tickets/:id/status` → `ticketController.transition` → `ticketService.transitionStatus`: load ticket (404 if missing); `assertNotClosed`; `assertTransition(current, next)` (409 if illegal, e.g., `Resolved → In_Progress`); update status + `updatedAt` → `200 Ticket` → thunk `fulfilled`: `ticketSlice` updates the ticket in state from the response (or the detail page re-dispatches `fetchTicketById(id)`).

**Add comment (R6, R7):**
`CommentForm` submit → dispatch `addComment({ticketId, message})` → Axios `POST /api/tickets/:id/comments` → `commentController.create` → `commentService.create`: verify ticket exists (404 if not, R8.4); `assertNotClosed` (409 if closed, R6.6); validate non-empty message; set `ticketId`, `createdBy=req.userId`, `createdAt` → `commentData.insert` → `201 Comment` → thunk `fulfilled`: `commentSlice` appends the new comment (or the page re-dispatches `fetchComments(ticketId)`) → `CommentList` re-renders, showing comments ordered by `createdAt` ascending.

## Validation

Validation is centralized in `backend/src/shared/validation.js` and invoked by services before any persistence. This keeps the database free of invalid records (Core Acceptance Criteria: "Backend validation prevents invalid records"). The frontend performs a subset for UX only and is never authoritative.

Backend validation rules (tied to requirements' Validation Rules):

| Rule | Enforced where | Requirement |
| --- | --- | --- |
| Title required and non-empty (trimmed) | `validation.validateTicketCreate/Update` + DB CHECK | R1.6, R5.2, VR1 |
| Description required and non-empty (trimmed) | `validation.validateTicketCreate` + DB CHECK | R1.7, VR2 |
| Priority in {Low, Medium, High, Critical} | `validation` + native enum type | R1.8, R5.3, VR3 |
| Status in {Open, In_Progress, Resolved, Closed, Cancelled} | `validation` + native enum type | VR4 |
| Comment message required and non-empty (trimmed) | `validation.validateComment` + DB CHECK | R6.5, VR5 |
| Comment `ticketId` references an existing ticket | `commentService` existence check + FK | R8.3, R8.4, VR6 |
| Assignee references an existing user | `ticketService` existence check + FK | R3.3, VR7 |
| Status transition follows the lifecycle | `stateMachine.assertTransition` | R4.6, R4.7, VR8 |
| Length limits: title ≤200, description ≤5000, message ≤5000 | `validation` + `VARCHAR(n)` | Assumptions |

Where validation lives: a validation module invoked by services (not per-controller ad hoc), so the same rules apply regardless of entry point. The `currentUser` middleware validates the `X-User-Id` header shape. Enum and non-empty constraints are additionally backstopped in the schema so integrity holds even if a code path is missed.

Client-side validation (UX): `TicketForm` disables submit and shows inline messages when title/description are empty or priority is unset; `CommentForm` disables submit on empty message; `StatusTransitionControl` only renders legal transition targets so illegal transitions are not offered.

## Error Handling

A single Express error-handling middleware (`errorHandler.js`, registered last) converts thrown application errors into a consistent JSON shape. Services throw typed errors from `shared/errors.js`; controllers do not build error responses directly.

Consistent error response shape:

```jsonc
{ "error": { "code": "VALIDATION_ERROR", "message": "priority must be one of Low, Medium, High, Critical" } }
```

Error-class → HTTP status mapping:

| Error class | HTTP status | When | Requirement |
| --- | --- | --- | --- |
| `ValidationError` | `400` | Missing/empty required field, invalid enum value, malformed `X-User-Id` | R1.6–1.8, R5.2–5.3, R6.5 |
| `NotFoundError` | `404` | Ticket or comment target does not exist; comment references non-existent ticket | R2.5, R8.4 |
| `ConflictError` | `409` | Invalid status transition, or any write to a `Closed` ticket (edit/assign/comment/transition) | R4.6, R4.7, R4.8, R6.6 |
| (uncaught) | `500` | Unexpected/unhandled server error | — |

Notes:

- The assignee-does-not-exist case (R3.3) is reported as `400 ValidationError` since it is invalid input identifying the bad assignee. The comment-references-missing-ticket case (R8.4) is `404 NotFoundError` since the referenced resource is absent. Both messages name the offending value/transition.
- Closed-ticket writes return `409` with a message stating the ticket is closed (R4.8, R6.6).

How errors surface in the UI: when a thunk is `rejected` (an Axios request fails), its slice's `extraReducers` store the error payload in the slice's `error` field. The thunk uses `rejectWithValue(err.response.data)` so the standard `{ error: { code, message } }` body is preserved. Components read this via `useSelector` (e.g., `selectTicketsError`) and display `error.error.message` inline (near the form field or as a toast). Illegal transitions and closed-ticket states are largely prevented in the UI (disabled controls), but any backend rejection is still surfaced to the user rather than silently dropped.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The ticket lifecycle state machine and the backend validation logic are pure, input-driven functions, which makes them ideal for property-based testing. The requirements explicitly call for state-machine integration tests, so the properties below concentrate there, with additional properties for the closed-ticket invariant, timestamp ordering, query semantics, validation, and persistence round-trips.

### Property 1: State machine is a total function over the allowed-transitions map

*For any* pair of statuses `(from, to)`, `assertTransition(from, to)` succeeds if and only if `to` is a member of `ALLOWED_TRANSITIONS[from]`; every other pair is rejected as an invalid transition. This covers all valid transitions (Open→In_Progress, In_Progress→Resolved, Resolved→Closed, Open→Cancelled, In_Progress→Cancelled), the explicitly invalid Resolved→In_Progress, and the terminality of Closed and Cancelled (their allowed sets are empty).

**Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7**

### Property 2: Closed tickets are read-only

*For any* ticket whose status is `Closed` and *any* write operation (edit title/description/priority, assign/reassign, add comment, or status transition), the operation is rejected with a message stating the ticket is closed, and no stored attribute changes.

**Validates: Requirements 4.8, 6.6**

### Property 3: Timestamp ordering invariant

*For any* ticket and *any* sequence of valid operations applied to it, `createdAt <= updatedAt` holds after every operation, and every mutating operation sets `updatedAt` to a value greater than or equal to its previous value.

**Validates: Requirements 1.4, 3.2, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 8.5**

### Property 4: Status/priority filtering returns exactly matching tickets

*For any* set of stored tickets and *any* combination of `status` and/or `priority` filter values, the list result contains every stored ticket that matches all applied filters and no ticket that does not.

**Validates: Requirements 2.3**

### Property 5: Keyword search returns exactly the tickets containing the keyword

*For any* set of stored tickets and *any* keyword, the list result contains exactly those tickets whose title or description contains the keyword (case-insensitive), and no others.

**Validates: Requirements 2.4**

### Property 6: Validation rejects invalid input and accepts valid input

*For any* create/update input in which a required field (title, description, comment message) is empty or whitespace-only, or in which priority is outside {Low, Medium, High, Critical}, validation rejects the input with a message identifying the offending field; and *for any* input in which all required fields are non-empty and enums are in-set, validation accepts it.

**Validates: Requirements 1.6, 1.7, 1.8, 5.2, 5.3, 6.5**

### Property 7: Create/read round-trip preserves data

*For any* valid ticket (or comment), creating it and then reading it back returns equivalent attribute values, with server-set fields populated as specified (ticket status `Open`, `createdBy` from the acting user, `assignedTo` null when omitted, comment `ticketId` and `createdAt` set).

**Validates: Requirements 1.1, 1.2, 1.3, 1.5, 2.1, 2.2, 6.1, 6.2, 6.3, 6.4, 7.1**

## Testing Strategy

The system uses a dual testing approach: property-based tests for universal logic (state machine, validation, query semantics) and example/integration tests for concrete scenarios, edge cases, and wiring.

### Property-Based Tests

- Library: **fast-check** with the backend test runner (Vitest or Jest). Do not hand-roll property testing.
- Each property above is implemented by a **single** property-based test running a **minimum of 100 iterations**.
- Each test is tagged with a comment referencing its design property, format:
  `// Feature: support-ticket-management-system, Property 1: State machine is a total function over the allowed-transitions map`
- The state-machine properties (1, 2) test pure functions directly. Properties 3–7 run against a real test PostgreSQL database (or a transactional test harness) so integration behavior is exercised — satisfying the requirement that **state-machine integration tests pass**.
- Generators: random statuses/priorities from the enum sets; blank/whitespace strings and out-of-set enum values for validation; random ticket collections and keywords for query properties; non-existent ids for referential edge cases.

### Unit / Example Tests

- Explicit example asserting `Resolved → In_Progress` returns `409` (Requirement 4.6 emphasis).
- Explicit examples for referential edge cases: assign to non-existent user → `400` (R3.3); comment on non-existent ticket → `404` (R8.4); request non-existent ticket → `404` (R2.5).
- Frontend component/example tests for `TicketForm`, `TicketFilters`, `StatusTransitionControl` (legal-targets-only rendering), and `CommentForm` (disabled when closed). UI rendering is verified with example/snapshot tests, not PBT.

### Integration Tests

- End-to-end lifecycle test driving a ticket Open → In_Progress → Resolved → Closed and asserting the closed ticket rejects all further writes.
- Cancellation paths: Open → Cancelled and In_Progress → Cancelled, then assert no transitions out of Cancelled.
- Persistence-after-restart smoke check: create records, restart the API process against the same database, confirm records remain (Requirement 8.6, Core Acceptance Criteria "Data remains available after restart").

## Requirements Traceability

| Requirement | Design element(s) |
| --- | --- |
| R1 Ticket creation | `POST /api/tickets`, `ticketService.create`, validation module, DDL defaults (status `Open`), Property 6, 7 |
| R2 Viewing/listing/filter/search | `GET /api/tickets`, `GET /api/tickets/:id`, query params + trigram indexes, Properties 4, 5, 7; 404 handling |
| R3 Assignment | `PATCH /api/tickets/:id/assignee`, assignee existence check, `updatedAt` update, Property 3 |
| R4 Status lifecycle | `stateMachine.js` allowed-transitions map, `PATCH /api/tickets/:id/status`, `assertNotClosed`, Properties 1, 2, 3 |
| R5 Editing | `PATCH /api/tickets/:id`, closed guard, validation, Properties 2, 3, 6 |
| R6 Comment creation | `POST /api/tickets/:id/comments`, ticket-exists + closed + message validation, Properties 2, 6, 7 |
| R7 Comment viewing | `GET /api/tickets/:id/comments` ordered by `createdAt` asc, index `idx_comments_ticket`, Property 7 |
| R8 Persistence/integrity | SERIAL PKs, FKs, `tickets_time_order` CHECK, durable PostgreSQL storage, Property 3, restart integration test |
| Validation Rules | `shared/validation.js` + DB CHECK/enum constraints, Property 6 |
| Error Handling | `errorHandler.js`, typed errors → 400/404/409/500, consistent JSON shape |
| Ticket Lifecycle | State machine diagram + allowed-transitions map, Property 1 |
```

## Notes on Excluded Concerns

Per project constraints, this design intentionally omits: microservices, repository pattern, dependency injection frameworks, CQRS, event sourcing, message queues, caching, monitoring/observability, dedicated security architecture, authentication design, and scalability planning. Authentication and user management are out of scope; the acting user is conveyed via the `X-User-Id` header against pre-seeded users, and there is no role-based access control.
