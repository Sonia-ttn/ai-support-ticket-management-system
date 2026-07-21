# Code Review Prompts

## Prompt 1: Full Codebase Review

**Prompt:**
> Act as a senior QA engineer and staff software engineer. Review the entire codebase of this Support Ticket Management System. Check for: bugs in state management, race conditions in async flows, missing error handling, UI rendering issues, data consistency problems. Exclude enterprise concerns (auth, scalability, OWASP) — they are out of scope. Categorize findings as Critical, High, Medium, or Low.

**AI Response Summary:**
Identified 7 findings:
- **High**: Stale ticket state on navigation (clearCurrent never called); duplicate form submissions (no in-flight guard)
- **Medium**: Stale error messages persisting across pages; numeric user IDs displayed instead of names
- **Low**: Dead/unused selectors in slices; SQL ILIKE wildcards not escaped; non-numeric ticket ID in URL causes NaN request

For each finding, provided: description, affected files, impact, and suggested fix approach.

**What Was Accepted/Changed:**
- Accepted and fixed: findings 1-4 (stale state, duplicates, stale errors, numeric IDs)
- Partially accepted: broken uiSlice.test.js (rewrote tests to match actual exports)
- Rejected: ILIKE wildcard escaping (minor UX issue, not a bug), unused selector removal (harmless, risk of breaking consumers)

---

## Prompt 2: Implementing the Fixes

**Prompt:**
> For the 4 accepted bugs, generate the minimal fixes. For stale state: add clearCurrent reducer + dispatch on mount. For duplicates: add isSubmitting guard to CreateTicketPage and CommentForm. For stale errors: add clearError reducer + dispatch on CreateTicketPage mount. For numeric IDs: wire selectUserDisplayName in TicketListItem, TicketDetail, and CommentList.

**AI Response Summary:**
Generated targeted diffs for each file:
- ticketSlice.js: added clearCurrent and clearError to reducers
- TicketDetailPage.jsx: dispatch clearCurrent + id-match guard
- CreateTicketPage.jsx: isSubmitting state + clearError on mount
- CommentForm.jsx: isSubmitting with await pattern
- TicketListItem.jsx, TicketDetail.jsx, CommentList.jsx: useSelector with selectUserDisplayName

**What Was Accepted/Changed:**
- Applied all fixes as generated
- Added `key={currentTicket.id}` on TicketForm in edit mode (my addition, not in AI output)
- Verified: all 260 tests pass after fixes

---

## Prompt 3: Review Verification

**Prompt:**
> After applying these fixes, are there any new issues introduced? Check that clearCurrent doesn't cause a flash of empty state, that isSubmitting properly resets on error, and that the user display name lookup handles missing users gracefully.

**AI Response Summary:**
Confirmed: clearCurrent + fetchTicketById creates a brief loading state (acceptable, shows spinner). isSubmitting resets in catch block so errors don't permanently disable the form. selectUserDisplayName falls back to "User #<id>" for missing IDs. No new issues identified.

**What Was Accepted/Changed:**
- Accepted the analysis — manual testing confirmed the behaviors described
