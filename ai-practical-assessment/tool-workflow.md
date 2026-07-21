# Tool Workflow — Part A

## Primary AI Tool

**Kiro** — an AI-powered development environment built on top of VS Code. Kiro provides a structured spec-driven workflow (Requirements → Design → Tasks) and an integrated chat agent for code generation, debugging, and review.

## How Project Context Was Provided

- Kiro's spec system was used to create `requirements.md`, `design.md`, and `tasks.md` under `.kiro/specs/`
- The spec files gave the AI persistent context about the project's domain, constraints, and architecture
- Existing files in the workspace (package.json, schema.sql, source code) were automatically visible to Kiro
- Explicit constraints were stated upfront: no auth, seeded users, no ORM, plain SQL via `pg`, no microservices

## Requirement Analysis

- Used Kiro's requirements-first spec workflow to produce a formal requirements document
- The AI generated acceptance criteria in WHEN/THEN format from a high-level project description
- I reviewed each requirement for completeness, added edge cases (closed ticket writes, cancelled terminal state), and clarified assumptions (seeded users, field length limits)
- The requirements document was iterated twice before moving to design

## Planning and Design

- Kiro generated a design document from the approved requirements
- Architecture decisions (3-tier, Redux Toolkit + createAsyncThunk, plain SQL) were specified by me; the AI elaborated the details
- The task breakdown was generated as a `tasks.md` with dependency waves, which I reviewed and reordered
- I rejected AI suggestions for repository pattern and DI frameworks — too complex for the scope

## Code Generation

- Backend: AI generated scaffolding (Express app bootstrap, pool.js, schema.sql), then shared modules (errors.js, stateMachine.js, validation.js), data-access layer, services, and controllers
- Frontend: AI generated Redux slices (ticketSlice, commentSlice, userSlice, uiSlice), the Axios client with interceptor, and React components
- Each generated file was reviewed before moving to the next task

## Validation of AI Code

- **Build checks**: ran `npm run build` (frontend) and started the backend after each batch of changes
- **Manual testing**: verified ticket creation, status transitions, and error responses via the running app
- **Test execution**: ran `vitest run` in both frontend and backend after each layer was complete
- **Code reading**: read every generated file to verify it matched the design (e.g., correct SQL parameterization, proper error propagation)

## Testing

- AI generated test files for: state machine (unit), validation (unit), services (mocked data layer), API integration (supertest), Redux slices, components (Testing Library), and page-level integration tests
- I specified the test structure (describe/it grouping, edge cases to cover) and the AI wrote the test bodies
- Property-based tests (fast-check) were specified in the tasks.md for state-machine exhaustiveness

## Debugging

- When issues arose (dotenv not loading, PostgreSQL schema permissions, Vitest CJS/ESM mocking), I described the error output to Kiro and it suggested root causes
- For the CJS mock issue, Kiro's first suggestion (vi.mock factory) didn't work; I iterated and we landed on vi.spyOn as the fix
- Each fix was verified by re-running the failing test

## Code Review

- After implementation, I prompted Kiro to act as a senior QA/staff engineer and review the full codebase
- The AI identified 7 findings (4 real bugs, 3 low-severity); I accepted 4 fixes and rejected/deferred 3
- Fixes were applied and verified by the full test suite (260 tests passing)

## Information Avoided Sharing

- No production credentials, API keys, or secrets were shared with the AI
- Database connection strings were kept in `.env` (git-ignored) and referenced by variable name only
- No personal data beyond the project context

## Reusing This Workflow

1. Start with Kiro's spec workflow: write requirements first, get AI to formalize them, review
2. Generate a design document from approved requirements — specify architecture constraints upfront
3. Use the generated task breakdown as a checklist; implement bottom-up (schema → shared → data → services → API → frontend)
4. Validate each layer with builds and tests before moving up
5. Run a structured code review prompt at the end; classify findings and fix accepted ones
6. Document prompts and decisions for traceability
