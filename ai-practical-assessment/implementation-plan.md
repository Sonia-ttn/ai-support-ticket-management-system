# Implementation Plan

## Overview

Bottom-up implementation across two folders: `backend/` (Node.js + Express, plain SQL via pg) and `frontend/` (React 18 + Vite + Redux Toolkit). Each layer is built and tested before the next layer depends on it.

## Task Breakdown

| Phase | Tasks |
|-------|-------|
| 1. Scaffolding | Backend Express project + frontend Vite/React project |
| 2. Database | Schema DDL (tables, enums, constraints, indexes) + seed script + setup helper |
| 3. Shared modules | Typed errors (ValidationError, NotFoundError, ConflictError), state machine, validation |
| 4. Data access | userData, ticketData, commentData — plain parameterized SQL via pg |
| 5. Services | ticketService (create, list, getById, update, assign, transitionStatus) + commentService |
| 6. Middleware/Routes | currentUser middleware, errorHandler, controllers, route wiring |
| 7. Frontend store | configureStore, Axios client with X-User-Id interceptor, endpoint functions |
| 8. Slices | uiSlice, userSlice, ticketSlice, commentSlice (createAsyncThunk + extraReducers) |
| 9. Components | TicketForm, TicketFilters, TicketList, AssigneeSelect, StatusTransitionControl, CommentForm, CommentList |
| 10. Pages | TicketListPage, CreateTicketPage, TicketDetailPage |
| 11. Routing/Wiring | React Router setup, data flow connections, error surfacing |
| 12. Tests | Unit, component, integration, and edge-case tests |

## Milestones

1. **Backend logic complete** — shared modules + data access + services pass unit tests
2. **Backend API complete** — all routes respond correctly via supertest
3. **Frontend store complete** — slices dispatch thunks and update state
4. **Full stack wired** — UI creates tickets, transitions status, adds comments end-to-end
5. **All tests passing** — 260 tests green across both folders

## AI Usage Plan

| Phase | AI Role |
|-------|---------|
| Requirements | Generate formal requirements doc from description; I review and refine |
| Design | Generate architecture and API design; I specify constraints and approve |
| Scaffolding | Generate boilerplate (package.json, app bootstrap, store config) |
| Implementation | Generate source files per task; I review each before proceeding |
| Testing | Generate test files; I specify what to test, AI writes test bodies |
| Debugging | Describe error; AI suggests root causes; I verify and apply fixes |
| Code Review | AI reviews full codebase; I classify and act on findings |

## Risks and Mitigation

| Risk | Mitigation |
|------|------------|
| AI generates incorrect CJS/ESM interop in tests | Verify mocking approach works before generating all test files |
| State machine logic inconsistency frontend/backend | Single source of truth map, mirrored explicitly |
| PostgreSQL permission issues on fresh installs | Document schema owner setup; use own schema if `public` restricted |
| Stale UI state across navigation | Clear slice state on route changes; add id-match guards |
| AI introduces patterns outside scope (ORM, DI) | State constraints explicitly in prompts; reject non-conforming output |
