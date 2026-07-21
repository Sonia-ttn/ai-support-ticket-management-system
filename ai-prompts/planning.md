# Planning Prompts

## Prompt 1: Initial Project Scope

**Prompt:**
> I need to build a Support Ticket Management System. Users should be able to create, view, edit tickets with status transitions and comments. Users are pre-seeded, no auth needed. Stack: React + Vite + Redux Toolkit frontend, Node.js + Express + PostgreSQL backend using plain SQL via pg. Generate a requirements document covering all functional requirements.

**AI Response Summary:**
Generated a formal requirements document with 8 requirements (ticket creation, viewing/listing, assignment, status lifecycle, editing, comment creation, comment viewing, data persistence). Included acceptance criteria in WHEN/THEN format, a glossary, entity definitions, validation rules, and a ticket lifecycle state diagram.

**What Was Accepted/Changed:**
- Accepted the overall structure and 8 requirements
- Added explicit edge cases: closed ticket rejects all writes, Resolved → In_Progress is invalid, Cancelled is terminal
- Added field length limits (200/5000/5000) that AI did not initially include
- Removed a suggested "reopen" transition that contradicted the no-reopen requirement

---

## Prompt 2: Task Breakdown

**Prompt:**
> Based on the approved requirements and design, generate an implementation task breakdown. Build bottom-up: database schema first, then backend shared modules, data access, services, middleware/routes, then frontend store, slices, components, pages. Include dependency ordering.

**AI Response Summary:**
Generated a detailed task list with 13 top-level phases and ~50 sub-tasks. Included a dependency graph as JSON waves showing which tasks could run in parallel. Added property-based test tasks for the state machine and validation.

**What Was Accepted/Changed:**
- Accepted the overall ordering and dependency structure
- Accepted property-based test tasks as optional (marked with *)
- Confirmed checkpoints between backend completion and frontend work

---

## Prompt 3: Risk Assessment

**Prompt:**
> What are the main implementation risks for this project and how should they be mitigated?

**AI Response Summary:**
Identified risks: CJS/ESM module interop in tests, state consistency between frontend/backend state machines, PostgreSQL permission issues on fresh installs, stale UI state on SPA navigation, and AI generating out-of-scope patterns.

**What Was Accepted/Changed:**
- Accepted all identified risks — they all materialized during development
- Used the mitigations: stating constraints explicitly, verifying mocking approach early, adding state-clearing on navigation

---

## Prompt 4: API Design Decisions

**Prompt:**
> Should status transitions be a separate endpoint or part of the general PATCH? What about assignment?

**AI Response Summary:**
Recommended separate endpoints: `PATCH /tickets/:id/status` for transitions and `PATCH /tickets/:id/assignee` for assignment. Rationale: each operation has distinct validation rules and error semantics. A general PATCH handles title/description/priority only.

**What Was Accepted/Changed:**
- Accepted fully — separate endpoints made the controller logic cleaner and the error responses more specific
