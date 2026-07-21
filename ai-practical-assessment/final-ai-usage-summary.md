# Final AI Usage Summary

## AI Tool Used

**Kiro** — AI-powered development environment with structured spec workflow and integrated chat agent.

## Phases Where AI Was Used

| Phase | What AI Did | What I Did |
|-------|-------------|------------|
| Requirements | Generated formal requirements doc with acceptance criteria | Reviewed, added edge cases, clarified assumptions, approved |
| Design | Generated architecture, API contract, data model, folder structure | Specified constraints (no ORM, no auth, no DI), approved decisions |
| Task Planning | Generated bottom-up task breakdown with dependency graph | Reviewed ordering, confirmed milestones |
| Implementation | Generated source files per task (backend + frontend) | Reviewed each file, verified correctness, iterated on issues |
| Testing | Generated 260 test cases across unit/component/integration | Specified what to test, reviewed assertions, fixed broken tests |
| Debugging | Suggested root causes for 3 runtime issues | Verified suggestions, applied fixes, ran tests to confirm |
| Code Review | Reviewed full codebase, identified 7 findings | Classified findings, accepted 4 fixes, rejected 3 with rationale |
| Documentation | Generated assessment docs, API contract, PR description | Reviewed for accuracy, corrected inaccuracies |

## What Was Accepted, Modified, or Rejected

### Accepted As-Is
- Schema DDL (tables, enums, constraints, indexes)
- Typed error classes (ValidationError, NotFoundError, ConflictError)
- State machine implementation (ALLOWED_TRANSITIONS map)
- Express middleware (currentUser, errorHandler)
- Redux slice structure (entities + loading + error pattern)
- Axios client with X-User-Id interceptor
- Most test files (after initial corrections)

### Modified
- Validation module — added length limit checks that AI initially omitted
- uiSlice.test.js — rewrote to match actual exports (AI tested non-existent selectors)
- Service tests — changed from vi.mock() to vi.spyOn() (CJS interop fix)
- TicketDetailPage — added clearCurrent dispatch and id-match guard (post-review fix)

### Rejected
- Repository pattern suggestion — too abstract for 2-table domain
- DI container suggestion — unnecessary complexity
- Event-driven architecture — out of scope
- Debounce implementation — valid but deferred (scope management)
- ILIKE wildcard escaping — noted as limitation, not worth the complexity now

## Code Authorship Estimate

| Category | AI-Generated | Human-Written/Modified |
|----------|-------------|----------------------|
| Boilerplate/config | ~95% | ~5% (env-specific tweaks) |
| Business logic | ~80% | ~20% (corrections, edge case fixes) |
| Tests | ~85% | ~15% (rewrites for broken mocks, missing assertions) |
| Bug fixes (post-review) | ~70% | ~30% (diagnosis, verification) |
| Documentation | ~90% | ~10% (accuracy corrections) |
| **Overall estimate** | **~85%** | **~15%** |

## Key Decisions Made by Developer vs AI

### Developer Decisions
- Architecture: 3-tier with plain SQL (no ORM)
- No authentication — X-User-Id header approach
- State machine as central domain rule
- Bottom-up implementation order
- What to reject from AI suggestions (DI, repository pattern)
- Which code review findings to fix vs defer
- CJS mock strategy (vi.spyOn after vi.mock failed)

### AI Decisions (Accepted)
- Specific file/folder structure within the constraints
- SQL index choices (trigram GIN for search)
- Redux slice internal structure (extraReducers pattern)
- Test file organization and assertion patterns
- Error response JSON shape (`{ error: { code, message } }`)
- Component composition (which components to extract)
