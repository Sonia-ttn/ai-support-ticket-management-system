# Review Fixes

## Summary

After implementation was complete, Kiro performed a structured code review. Four bugs were identified and fixed. All fixes are in the presentation/state layer — no API contracts or business logic were changed.

---

## Bug 1: Stale Ticket State on Navigation (High)

**Problem**: When navigating from Ticket A's detail page to Ticket B, `state.tickets.current` was never cleared. The detail page briefly rendered Ticket A's data while Ticket B was loading.

**Files Changed**: `ticketSlice.js`, `TicketDetailPage.jsx`, `TicketForm.jsx`

**Fix Applied**:
- Added `clearCurrent` reducer to `ticketSlice` that sets `state.current = null`
- `TicketDetailPage` dispatches `clearCurrent()` on mount and when `id` param changes, before fetching the new ticket
- Added id-match guard: `currentTicket = ticket && ticket.id === ticketId ? ticket : null` — stale data from a previous ticket never renders
- Added `key={currentTicket.id}` to the edit `TicketForm` so it remounts cleanly per ticket

---

## Bug 2: Duplicate Submissions (High)

**Problem**: The Create Ticket form and Comment form had no in-flight guard. Rapid double-clicking dispatched the thunk twice, creating duplicate records.

**Files Changed**: `CreateTicketPage.jsx`, `CommentForm.jsx`

**Fix Applied**:
- `CreateTicketPage`: Added `isSubmitting` local state. Guarded with `if (isSubmitting) return` at the start of `handleSubmit`. Set to `true` on entry, `false` in the finally/catch block. Button label switches to "Creating…" and form disabled while in flight.
- `CommentForm`: Same pattern — `isSubmitting` state, `await onSubmit(trimmed)` so the button stays disabled until the promise resolves, label switches to "Posting…".

---

## Bug 3: Stale Error Messages (Medium)

**Problem**: `state.tickets.error` is shared across ticket operations. A server error from a previous operation (e.g., failed list fetch) would flash on the Create Ticket page when navigating to it.

**Files Changed**: `CreateTicketPage.jsx`, `ticketSlice.js`

**Fix Applied**:
- Added `clearError` reducer to `ticketSlice` that sets `state.error = null`
- `CreateTicketPage` dispatches `clearError()` on mount via `useEffect`
- Any leftover error from a previous operation is cleared before the user interacts with the form

---

## Bug 4: Numeric IDs Displayed Instead of Names (Medium)

**Problem**: `assignedTo`, `createdBy`, and comment authors were rendered as raw numeric IDs (e.g., "3") instead of display names. The `selectUserDisplayName` selector existed in `userSlice.js` but was never wired into the display components.

**Files Changed**: `TicketListItem.jsx`, `TicketDetail.jsx`, `CommentList.jsx`, `TicketListPage.jsx`

**Fix Applied**:
- `TicketListItem` and `TicketDetail` now use `selectUserDisplayName(state, userId)` via `useSelector` to resolve IDs to display names
- `CommentList` builds an author name lookup from the loaded users list
- `TicketListPage` dispatches `fetchUsers` on mount if the user list is empty, ensuring names are available before the list renders
- Graceful fallback to `"User #<id>"` for any ID not in the loaded list

---

## Verification

All 260 tests pass after these fixes (107 backend + 153 frontend). Bugs were reproduced manually before fixing and verified resolved after.
