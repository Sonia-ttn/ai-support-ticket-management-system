# Implementation Prompts

## Prompt 1: Backend Scaffolding

**Prompt:**
> Scaffold the backend Express project. Create package.json with express, pg, dotenv dependencies and vitest + supertest + fast-check as dev deps. Create src/index.js with app bootstrap (JSON body parser, route mounting under /api, error handler last). Create src/db/pool.js with a pg Pool from DATABASE_URL env var.

**AI Response Summary:**
Generated package.json with exact dependencies, index.js with Express app setup (body parser, health check route, placeholder for route mounting, error handler registration, port from env), and pool.js loading dotenv and creating a Pool from `process.env.DATABASE_URL`.

**What Was Accepted/Changed:**
- Accepted with minor modification: moved dotenv loading to top of pool.js, setup.js, and index.js (AI initially only had it in index.js which didn't help the setup script)

---

## Prompt 2: Shared Modules (Errors, State Machine, Validation)

**Prompt:**
> Implement the three shared modules. errors.js: ValidationError (400), NotFoundError (404), ConflictError (409) classes extending Error. stateMachine.js: ALLOWED_TRANSITIONS map, TERMINAL_STATES, canTransition, assertTransition, assertNotClosed. validation.js: validateTicketCreate, validateTicketUpdate, validateComment — each throws ValidationError naming the offending field.

**AI Response Summary:**
Generated all three modules matching the design spec exactly. Error classes carry `code` and `statusCode`. State machine uses the map + array includes pattern. Validation trims inputs and checks non-empty, enum membership, and length limits.

**What Was Accepted/Changed:**
- Accepted as-is — these are pure functions with clear logic, easy to verify

---

## Prompt 3: Service Layer

**Prompt:**
> Implement ticketService.js with create, list, getById, update, assign, and transitionStatus. Each method should: validate input (via validation.js), check existence (via data access), enforce state machine rules (assertNotClosed, assertTransition), then persist via the data access layer. Throw typed errors for all failure cases.

**AI Response Summary:**
Generated ticketService.js with all 6 methods. create() validates then checks assignee existence. list() passes filter params to ticketData.query(). getById() throws NotFoundError if null. update() loads ticket, asserts not closed, validates, persists. assign() checks user existence. transitionStatus() loads, asserts not closed, asserts transition valid, persists.

**What Was Accepted/Changed:**
- Accepted the overall structure
- Added: getById also fetches and includes comments (AI initially returned ticket only)

---

## Prompt 4: Frontend Slices

**Prompt:**
> Implement ticketSlice.js with createAsyncThunk thunks for fetchTickets, fetchTicketById, createTicket, updateTicket, assignTicket, transitionStatus. Use extraReducers for pending/fulfilled/rejected. Include selectors. Use rejectWithValue for error propagation.

**AI Response Summary:**
Generated ticketSlice with initial state (items array, current ticket, loading boolean, error), 6 thunks calling endpoint functions with rejectWithValue in catch blocks, extraReducers handling all 18 action types (6 thunks × 3 states), and selectors for items, current, loading, error.

**What Was Accepted/Changed:**
- Accepted the structure
- Later added `clearCurrent` and `clearError` reducers (post-review fix — not in initial generation)

---

## Prompt 5: React Components

**Prompt:**
> Implement StatusTransitionControl.jsx. It receives the current ticket status and an onTransition callback. It should use the frontend stateMachine's legalTargets(status) to determine which buttons to show. For terminal states (Closed, Cancelled), show "No further transitions" text with no buttons.

**AI Response Summary:**
Generated a functional component that calls `legalTargets(ticket.status)`, maps results to buttons with onClick dispatching the transition, and renders a disabled message for empty targets. Button labels are human-readable (e.g., "Start Progress" for In_Progress).

**What Was Accepted/Changed:**
- Accepted with modification: added explicit disabled state on buttons during transition (loading prop)
