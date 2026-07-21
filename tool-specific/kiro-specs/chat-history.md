# Curated Chat History

A selection of representative prompts from the development conversation, grouped by phase.

---

## Requirements Phase

### 1. Initial Context Setting

**Prompt:** "I need to build a Support Ticket Management System. Stack: React 18 + Vite + Redux Toolkit, Node.js + Express + PostgreSQL via pg (plain SQL, no ORM). Users pre-seeded, no auth. Generate formal requirements."

**AI Suggested:** Generated 8 requirements with acceptance criteria, including a "reopen" transition (Resolved → In_Progress).

**Decision:** Accepted 7 of 8 requirements. **Rejected** the reopen transition — requirement states Resolved → In_Progress is explicitly invalid. Added this as an explicit edge case.

**Why:** The lifecycle should be simple and forward-only for this scope. No reopen reduces complexity.

---

### 2. Edge Case Clarification

**Prompt:** "What happens when someone tries to edit a Cancelled ticket? Should it behave the same as Closed?"

**AI Suggested:** Recommended treating Cancelled the same as Closed — both are terminal and read-only.

**Decision:** **Partially accepted.** The assertNotClosed guard only checks for `status === 'Closed'`. Noted as a known limitation that Cancelled tickets are technically still editable via the API. Documented for future fix.

**Why:** Keeping the guard simple for MVP. The state machine already prevents transitioning out of Cancelled, which is the most important protection.

---

### 3. Field Length Limits

**Prompt:** "The requirements mention field validation but don't specify length limits. What should they be?"

**AI Suggested:** Title: 200 chars, Description: 5000 chars, Comment: 5000 chars. Based on common support system patterns.

**Decision:** **Accepted.** Added to requirements under Assumptions.

**Why:** Reasonable limits that prevent abuse without being restrictive for legitimate use.

---

## Design Phase

### 4. Architecture Constraint

**Prompt:** "Generate the design. Use plain layered modules — no repository pattern, no DI container, no microservices."

**AI Suggested:** Initially generated a design with a generic Repository interface wrapping the data access layer.

**Decision:** **Rejected.** Asked for direct function imports from data-access modules instead.

**Why:** For a 2-table domain, a repository abstraction adds indirection without benefit. Direct imports are simpler and more explicit.

---

### 5. Current User Mechanism

**Prompt:** "How should the frontend identify the current user to the backend without auth?"

**AI Suggested:** Three options: (1) X-User-Id header on every request, (2) userId in request body, (3) query parameter.

**Decision:** **Accepted option 1** — X-User-Id header with a currentUser middleware that sets req.userId.

**Why:** Headers keep the user identity separate from the request payload. Clean separation of concerns.

---

### 6. Error Response Shape

**Prompt:** "Design a consistent error response format for the API."

**AI Suggested:** `{ error: { code: "VALIDATION_ERROR", message: "title is required" } }` with typed error classes mapped to HTTP status codes.

**Decision:** **Accepted as-is.**

**Why:** Single consistent shape makes frontend error handling predictable. Code field enables programmatic handling, message field enables display.

---

## Implementation Phase

### 7. CJS Module Choice

**Prompt:** "The backend should use CommonJS (require/module.exports). Don't use ES modules."

**AI Suggested:** Initially generated files with `import/export` syntax.

**Decision:** **Rejected.** Asked for regeneration with `require`/`module.exports` and `"type": "commonjs"` in package.json.

**Why:** Simpler Node.js compatibility without transpilation. Vitest supports CJS testing.

---

### 8. State Machine Implementation

**Prompt:** "Implement the state machine as a single source of truth map."

**AI Suggested:** Generated `stateMachine.js` with ALLOWED_TRANSITIONS map, canTransition, assertTransition, assertNotClosed.

**Decision:** **Accepted as-is.** Clean, testable, single file.

**Why:** The map-based approach makes the entire lifecycle visible in one glance. No switch statements or class hierarchies needed.

---

### 9. Frontend State Machine Mirror

**Prompt:** "Mirror the state machine on the frontend for the StatusTransitionControl component."

**AI Suggested:** Generated `lib/stateMachine.js` with the same ALLOWED_TRANSITIONS and a `legalTargets(status)` helper.

**Decision:** **Accepted.** Simple duplication is fine for a static map.

**Why:** The control needs to know legal targets without an API call. A 10-line file with a static map is cheaper than an API endpoint.

---

### 10. Validation Approach

**Prompt:** "How should validation be structured? Frontend validates for UX, backend is authoritative?"

**AI Suggested:** Centralized `validation.js` on the backend called by services. Frontend forms do minimal checks (non-empty fields) but never block on enum validation — backend decides.

**Decision:** **Accepted.** Frontend shows inline errors for empty fields; backend catches everything else.

**Why:** Single source of validation truth avoids duplication bugs. Frontend UX validation is fast feedback only.

---

## Testing Phase

### 11. Mock Strategy Decision

**Prompt:** "Service tests should mock the data access layer. Use vi.mock with factory functions."

**AI Suggested:** Generated tests with `vi.mock('../data/ticketData.js', () => ({ insert: vi.fn(), ... }))`.

**Decision:** **Initially accepted, then rejected after failure.** Switched to `vi.spyOn` on the required module object.

**Why:** vi.mock factories don't reliably intercept CJS require() calls. vi.spyOn works because both test and SUT share the same module reference.

---

### 12. Test Scope Decision

**Prompt:** "Should we add E2E browser tests with Playwright?"

**AI Suggested:** Recommended adding basic E2E tests for the three main user flows (create ticket, transition status, add comment).

**Decision:** **Rejected for this iteration.** Component + integration tests via Testing Library provide sufficient coverage for the assessment scope.

**Why:** Time constraint. 260 tests across unit/component/integration already verify behavior. E2E noted as future improvement.

---

## Review Phase

### 13. Code Review Scope

**Prompt:** "Review the full codebase as a senior QA engineer. Exclude enterprise concerns (auth, scalability). Focus on bugs."

**AI Suggested:** Identified 7 findings across High/Medium/Low severity.

**Decision:** **Accepted 4 fixes, rejected 3.** Fixed: stale state, duplicates, stale errors, numeric IDs. Rejected: wildcard escaping, unused selector removal, full NaN guard.

**Why:** Fixed all bugs that affect user-visible behavior. Rejected cosmetic or low-impact items that don't affect correctness.

---

### 14. Duplicate Submission Fix Approach

**Prompt:** "For the duplicate submission bug, should I use Redux loading state or local component state?"

**AI Suggested:** Local `isSubmitting` state in the component, because: (1) it's simpler, (2) it resets automatically on unmount, (3) multiple forms can have independent submission states.

**Decision:** **Accepted.** Used `useState(false)` with `if (isSubmitting) return` guard.

**Why:** Local state is the right scope — submission is a UI concern, not global application state.

---

### 15. Stale State Fix Approach

**Prompt:** "For the stale ticket data bug, should I clear state on unmount or on mount of the new page?"

**AI Suggested:** Clear on mount of TicketDetailPage (dispatch clearCurrent before fetching). Added an id-match guard so even if old data lingers in the store, it won't render.

**Decision:** **Accepted with addition.** Also added `key={currentTicket.id}` on the edit form for clean remount.

**Why:** Clearing on mount is more reliable than cleanup on unmount (which can be skipped by fast navigation). The id-match guard is defense in depth.

---

### 16. Display Name Resolution

**Prompt:** "The selectUserDisplayName selector exists but isn't used anywhere. Should it be wired into all display components?"

**AI Suggested:** Wire it into TicketListItem (assignee), TicketDetail (assignee + createdBy), and CommentList (author). Dispatch fetchUsers on TicketListPage mount to ensure data is available.

**Decision:** **Accepted.** Added fallback to "User #<id>" for robustness.

**Why:** Showing numeric IDs is a clear UX bug. The selector already existed — it just needed wiring.
