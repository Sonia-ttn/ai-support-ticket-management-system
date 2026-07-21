# Code Review Notes

## AI-Assisted Review Summary

Kiro was used to perform a structured code review across the entire codebase after the initial implementation was complete. The review prompt asked Kiro to act as a senior QA engineer and staff software engineer, reviewing:

- Backend services, controllers, middleware, and routes
- Frontend Redux slices, components, and pages
- API layer (Axios client, endpoints)
- PostgreSQL queries and schema
- Validation and error handling
- State machine implementation
- Test coverage and quality

The AI review was scoped strictly to this project — enterprise concerns (auth, scalability, OWASP) were intentionally excluded. Kiro identified findings categorised as Critical, High, Medium, and Low.

---

## My Review Observations

After receiving the AI review output, I read through every finding and classified each one as accepted, partially accepted, or rejected based on whether it was a genuine issue, relevant to project scope, and practically fixable without breaking existing functionality.

### Key Observations

**1. Stale ticket data on navigation (High)**  
When navigating from Ticket A to Ticket B, `state.tickets.current` was never cleared. The detail page could briefly render ticket A's data while ticket B was loading. This was a real bug that I reproduced manually.

**2. Duplicate form submissions (High)**  
The Create Ticket form and Add Comment form had no in-flight guard. Rapid double-clicking dispatched the thunk twice and created duplicate records. Reproduced by clicking quickly in the browser.

**3. Stale server error banner (Medium)**  
`state.tickets.error` is shared across all ticket operations. A previous error from the list page would show on the Create Ticket page on mount because the slice error was never cleared on navigation.

**4. Numeric user IDs displayed in UI (Medium)**  
`assignedTo`, `createdBy`, and comment authors were rendered as raw numeric IDs rather than display names. The `selectUserDisplayName` selector already existed in `userSlice.js` but was never called in the display components.

**5. Dead / unused selectors (Low)**  
Several selectors were exported from slices but never imported anywhere: `selectTicketQueryArgs` in `uiSlice.test.js` (references a non-existent selector), `setSelectedTicketId`, `selectUserById`, `selectUsersLoading`, `selectCommentsLoading`. These are harmless but indicate the existing `uiSlice.test.js` was testing the wrong selector names.

**6. Search wildcard characters not escaped (Low)**  
The `%` and `_` characters typed by a user in the search box act as SQL LIKE wildcards when passed to the `ILIKE` query. This is a minor UX inconsistency — not a security issue since values are parameterized — but it means a search for `%` would match all tickets.

**7. Non-numeric ticket ID in URL (Low)**  
Visiting `/tickets/abc` caused `Number('abc')` to yield `NaN`, producing a `/api/tickets/NaN` request. The backend returned a generic error rather than a clean "not found" state in the frontend.

---

## Changes Made After Review

The following bugs were fixed based on the review findings. All fixes were limited to the presentation/state layer — no API contracts or business logic were changed.

### BUG 1 — Stale Ticket State (High)
**File:** `ticketSlice.js`, `TicketDetailPage.jsx`, `TicketForm.jsx`

Added `clearCurrent` and `clearError` reducers to `ticketSlice`. `TicketDetailPage` now dispatches `clearCurrent()` on mount/id-change before fetching the new ticket. Added `currentTicket = ticket && ticket.id === ticketId ? ticket : null` guard so stale data from a previous ticket can never render. Added `key={currentTicket.id}` to the edit `TicketForm` so it remounts per ticket.

### BUG 2 — Duplicate Submissions (High)
**Files:** `CreateTicketPage.jsx`, `CommentForm.jsx`, `TicketDetailPage.jsx`

Added `isSubmitting` local state to `CreateTicketPage` — guarded with `if (isSubmitting) return` at the start of `handleSubmit`, set to `true` on entry and `false` in the catch block. Button label switches to `"Creating…"` and the form is `disabled` while in flight. `CommentForm` got the same treatment: `isSubmitting` state, `await onSubmit(trimmed)` so the button stays disabled until the promise resolves, and label switches to `"Posting…"`.

### BUG 3 — Stale Error Messages (Medium)
**File:** `CreateTicketPage.jsx`, `ticketSlice.js`

`CreateTicketPage` now dispatches `clearError()` on mount via `useEffect`. The `clearError` reducer sets `state.error = null`. This ensures any error left over from a previous operation does not flash on the Create Ticket page when navigating to it.

### BUG 4 — Numeric IDs in UI (Medium)
**Files:** `TicketListItem.jsx`, `TicketDetail.jsx`, `CommentList.jsx`, `TicketListPage.jsx`

`TicketListItem` and `TicketDetail` now use `selectUserDisplayName(state, userId)` via `useSelector` to resolve assignee and createdBy ids to display names. `CommentList` builds an `authorName(userId)` lookup from the already-loaded `selectUsers` list. `TicketListPage` dispatches `fetchUsers` on mount if the user list is empty, ensuring names are available before the list renders. Graceful fallback to `"User #<id>"` for any id not in the loaded list.

### BUG 5 — Broken `uiSlice.test.js` (Low)
**File:** `uiSlice.test.js`

The existing test file referenced non-existent exports (`setSearch`, `selectSearch`, `setSelectedTicket`, `selectTicketQueryArgs`). Rewrote it to match the actual slice exports: `setSearchTerm`, `selectSearchTerm`, `setSelectedTicketId`, `selectFilters`.

---

## Suggestions Rejected (and Why)

| Finding | Decision | Reason |
|---|---|---|
| Escape `%` and `_` in ILIKE search | Rejected for now | Out of scope for core MVP; noted as a known limitation in `reflection.md`. Documented so it can be addressed in a future iteration. |
| Validate non-numeric ticket ID in URL (`/tickets/abc`) | Partially accepted | Added `currentTicket = ticket && ticket.id === ticketId ? ticket : null` guard which prevents stale rendering. A full NaN guard in the URL was considered low priority for the assessment scope. |
| Remove unused selectors (`selectUsersLoading`, `selectCommentsLoading`, `selectSelectedTicketId`) | Rejected | These are dead code but harmless. Removing them would change the public API surface of the slice files, which could silently break any consumer I have not checked. Left in place for safety. |
| Debounce the search term input | Rejected | A valid improvement but outside the core scope. The functional requirement is met — search works. Debounce is a performance optimisation noted for stretch. |
| Add a `key` for `router` prop on `MemoryRouter` in tests | Accepted | Already handled during the test reorganisation phase. |

---

## Review Outcome

The four high and medium bugs were all fixed and verified by re-running the full test suite (`npm test` in both `backend/` and `frontend/`) — 107 backend tests and 153 frontend tests pass after the fixes. The low-severity findings were either fixed (broken test file) or consciously deferred with documented rationale.
