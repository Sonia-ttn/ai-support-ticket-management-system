# Design Prompts

## Prompt 1: Architecture Decision

**Prompt:**
> Generate a design document for the Support Ticket Management System. Constraints: 3-tier architecture, single Express app with layered modules (routes → controllers → services → data access), plain SQL via pg (no ORM), Redux Toolkit with createAsyncThunk on the frontend. Explicitly exclude: microservices, repository pattern, DI frameworks, CQRS, event sourcing, message queues, caching.

**AI Response Summary:**
Generated a comprehensive design document with architecture diagrams (Mermaid), frontend state management design (4 slices with createAsyncThunk + extraReducers), backend layer responsibilities, data models, API endpoint table, folder structure, and component interaction flows.

**What Was Accepted/Changed:**
- Accepted the overall architecture and layer design
- Accepted the 4-slice Redux structure (tickets, comments, users, ui)
- Accepted the shared Axios instance with X-User-Id interceptor approach
- Modified: removed a suggested "cache invalidation" mechanism — we just re-fetch on success

---

## Prompt 2: State Machine Design

**Prompt:**
> Design the ticket lifecycle state machine. Requirements: Open → In_Progress → Resolved → Closed, with Cancelled reachable from Open and In_Progress only. Resolved → In_Progress is explicitly invalid. Closed and Cancelled are terminal. How should this be implemented?

**AI Response Summary:**
Proposed a single `ALLOWED_TRANSITIONS` map as the source of truth, with `canTransition(from, to)` and `assertTransition(from, to)` functions. Recommended the same map be mirrored on the frontend for `StatusTransitionControl` to show only legal buttons. Added `assertNotClosed(ticket)` as a separate guard for write operations.

**What Was Accepted/Changed:**
- Accepted fully — the map-based approach is simple, testable, and keeps the logic in one place
- The frontend mirror in `lib/stateMachine.js` with a `legalTargets(status)` helper was implemented exactly as suggested

---

## Prompt 3: Error Handling Design

**Prompt:**
> Design the error handling strategy. I want typed errors mapped to HTTP status codes with a consistent JSON response shape.

**AI Response Summary:**
Proposed three error classes (ValidationError → 400, NotFoundError → 404, ConflictError → 409) with `code` and `message` properties. An `errorHandler` middleware registered last catches these and maps them. Unknown errors → 500 with generic message. Response shape: `{ error: { code, message } }`.

**What Was Accepted/Changed:**
- Accepted fully — clean separation between business errors and HTTP concerns
- The `INTERNAL_ERROR` code for 500s ensures no stack traces leak to clients

---

## Prompt 4: Database Design

**Prompt:**
> Design the PostgreSQL schema. Use native enum types, CHECK constraints for non-empty fields, and appropriate indexes for the filter and search queries.

**AI Response Summary:**
Generated complete DDL with: `ticket_priority` and `ticket_status` enum types, `tickets` and `comments` tables with FKs, `CHECK (length(btrim(field)) > 0)` constraints, a `tickets_time_order` CHECK for timestamp ordering, B-tree indexes on status/priority, composite index on comments(ticket_id, created_at), and trigram GIN indexes for ILIKE search with pg_trgm extension.

**What Was Accepted/Changed:**
- Accepted fully — the CHECK constraints as a "database backstop" to service-layer validation was a good defense-in-depth choice
- The trigram GIN indexes were a valuable suggestion I wouldn't have added unprompted
