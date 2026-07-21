# UI Flow

## Pages

### TicketListPage (`/` or `/tickets`)

**Layout**: Filters bar at top + ticket table below + navigation links

**Components**:
- `TicketFilters` — status dropdown, priority dropdown, keyword search input
- `TicketList` → `TicketListItem` rows — displays title, priority, status, assignee name, created date
- Navigation link to Create Ticket (`/tickets/new`)

**Behavior**:
- On mount: dispatches `fetchTickets()` and `fetchUsers()` (for display names)
- Filter/search changes: updates `uiSlice` state → re-dispatches `fetchTickets` with filter params
- Row click: navigates to `/tickets/:id`

---

### CreateTicketPage (`/tickets/new`)

**Layout**: Form with validation + submit button

**Components**:
- `TicketForm` — title input, description textarea, priority select, assignee select (optional)

**Behavior**:
- Client-side validation: submit disabled if title/description empty or priority unset
- Inline error messages shown for each empty required field
- On submit: dispatches `createTicket(...)`, shows "Creating…" on button, disables form
- Success: navigates to the new ticket's detail page
- Error: displays server error message inline

---

### TicketDetailPage (`/tickets/:id`)

**Layout**: Ticket details (read/edit) + assignee select + status transitions + comment thread

**Components**:
- `TicketDetail` — displays ticket fields; edit button toggles inline editing via `TicketForm`
- `AssigneeSelect` — dropdown of seeded users; change dispatches `assignTicket`
- `StatusTransitionControl` — buttons for legal next statuses; "No further transitions" for terminal states
- `CommentList` — comments ordered by createdAt ascending, showing author display names
- `CommentForm` — message input + submit; disabled/hidden when ticket is Closed

**Behavior**:
- On mount: dispatches `clearCurrent()`, then `fetchTicketById(id)` and `fetchComments(id)` and `fetchUsers()`
- Edit mode: toggled by button; renders `TicketForm` pre-filled with current values; save dispatches `updateTicket`
- Assign: selecting a user dispatches `assignTicket({ id, assignedTo })`
- Transition: clicking a status button dispatches `transitionStatus({ id, status })`; refreshes ticket on success
- Comment: submitting dispatches `addComment({ ticketId, message })`; refreshes comment list

---

## User Flows

### Creating a Ticket

1. User clicks "Create Ticket" link on the list page → navigates to `/tickets/new`
2. User fills in title, description, selects priority, optionally selects an assignee
3. Client-side validation shows inline errors if required fields are empty
4. User clicks "Create" → button shows "Creating…", form disabled
5. On success: redirected to `/tickets/:newId` showing the created ticket
6. On error: error message displayed inline, form re-enabled

### Transitioning Ticket Status

1. User is on `/tickets/:id` viewing a ticket with status "Open"
2. `StatusTransitionControl` shows buttons: "Start Progress", "Cancel"
3. User clicks "Start Progress"
4. Frontend dispatches `transitionStatus({ id, status: 'In_Progress' })`
5. Backend validates transition (Open → In_Progress is legal), updates status and updatedAt
6. Ticket refreshes showing status "In_Progress"
7. Control now shows buttons: "Resolve", "Cancel"
8. If ticket is Closed/Cancelled: control shows "No further transitions" (disabled)

### Adding a Comment

1. User is on `/tickets/:id` viewing a ticket that is not Closed
2. `CommentForm` is visible with a message textarea and "Post Comment" button
3. User types a message → submit enabled (non-empty)
4. User clicks "Post Comment" → button shows "Posting…", input disabled
5. Backend creates comment, returns 201
6. Comment list refreshes showing the new comment at the bottom with author name and timestamp
7. If ticket is Closed: `CommentForm` is hidden/disabled with a message indicating no comments allowed
