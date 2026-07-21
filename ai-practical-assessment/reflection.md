# Reflection

## What Was Built

A full-stack Support Ticket Management System with:
- React 18 SPA (Vite + Redux Toolkit) with 3 pages, filtering, search, and form validation
- Express REST API with layered architecture (routes → controllers → services → data access)
- PostgreSQL database with native enums, CHECK constraints, and trigram search indexes
- Ticket lifecycle state machine enforced on both frontend and backend
- 260 passing tests across unit, component, integration, and edge-case categories

## How AI Was Used Across the Lifecycle

| Phase | AI Contribution |
|-------|----------------|
| Requirements | Generated formal requirements doc with acceptance criteria from project description |
| Design | Generated architecture document, API contract, data model, and folder structure |
| Task Planning | Generated bottom-up task breakdown with dependency waves |
| Implementation | Generated source files per task (schema, services, slices, components) |
| Testing | Generated test files with describe/it structure and assertions |
| Debugging | Suggested root causes for 3 runtime issues; provided fix approaches |
| Code Review | Reviewed full codebase and identified 4 real bugs + 3 low-severity findings |
| Documentation | Generated assessment docs, PR description, API contract |

## What AI Helped With Most

- **Scaffolding and boilerplate**: package.json, Express app bootstrap, Redux store configuration, Axios client setup — repetitive but error-prone if done manually
- **Test generation**: Writing 260 test cases by hand would have taken days; AI generated the structure and assertions from test specifications
- **Consistency**: Maintaining the same patterns (error handling, camelCase mapping, thunk lifecycle) across dozens of files

## What AI Got Wrong

1. **Vitest CJS mocking**: AI initially suggested `vi.mock()` with a factory function for CommonJS modules. This didn't intercept `require()` calls correctly. Required iteration to arrive at `vi.spyOn()` on the shared module object.
2. **Stale uiSlice.test.js exports**: The initial test file referenced non-existent selector names (`selectSearch`, `setSearch`, `selectTicketQueryArgs`). The AI generated tests against a hypothetical API that didn't match the actual slice implementation. Had to rewrite to match real exports.
3. **Over-engineering suggestions**: AI suggested repository pattern, DI container, and event-driven patterns in early design iterations. These were explicitly rejected as out of scope.

## How AI Output Was Validated

1. **Build checks**: `npm run build` (frontend) and `node src/index.js` (backend) after each batch
2. **Test execution**: `vitest run` in both folders — any test failure was investigated and fixed before proceeding
3. **Manual testing**: Created tickets, transitioned status, added comments via the running app to verify end-to-end behavior
4. **Code review**: Read every generated file for correctness (SQL parameterization, error propagation, state updates)
5. **Structured AI review**: Prompted AI to review its own output as a senior engineer; classified findings independently

## What Would Be Improved

- **Debounce search input**: Currently every keystroke triggers a fetch. A 300ms debounce would reduce unnecessary API calls.
- **Cancelled ticket write guard**: Cancelled tickets are terminal but the `assertNotClosed` guard only checks for `Closed` status. A `assertNotTerminal` guard would be more correct.
- **E2E tests**: Component tests cover UI behavior but don't verify the full React → API → DB round trip in a browser.
- **Optimistic updates**: Currently the UI waits for the server response before updating; optimistic state updates would improve perceived performance.
- **Error boundary**: No React error boundary catches unexpected rendering errors.

## Reusable Workflow

1. **Kiro specs for structured requirements**: Requirements → Design → Tasks produces a traceable, reviewable foundation before any code is written
2. **Bottom-up implementation order**: Schema → shared modules → data layer → services → API → frontend ensures each layer is testable in isolation
3. **Structured code review prompts**: Asking AI to review as a specific role (QA engineer, staff engineer) with a scoped focus produces actionable findings rather than generic advice
4. **Explicit constraint communication**: Stating what is out of scope (no ORM, no auth, no DI) upfront prevents the AI from introducing unwanted patterns
