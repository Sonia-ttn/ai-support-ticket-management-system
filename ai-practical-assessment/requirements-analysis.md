# Requirements Analysis

## Selected Project

Support Ticket Management System — a full-stack web application for capturing, tracking, assigning, and resolving support requests.

## Understanding in Own Words

The system lets support teams manage tickets through their lifecycle. Users create tickets describing issues, assign them to team members, add comments for collaboration, and drive each ticket through a controlled state machine (Open → In_Progress → Resolved → Closed, with Cancelled as an alternative terminal state). The focus is on correct lifecycle enforcement and data integrity, not on auth or scalability.

## Functional Requirements

### Ticket CRUD
- Create a ticket with title, description, priority, and optional assignee
- View all tickets in a list with filtering and search
- View a single ticket with its full comment thread
- Edit ticket title, description, and priority (unless Closed)
- Assign/reassign a ticket to a seeded user

### Comments
- Add a comment to a ticket (unless Closed)
- View all comments on a ticket ordered by creation time

### Ticket Lifecycle (State Machine)
- Open → In_Progress, Open → Cancelled
- In_Progress → Resolved, In_Progress → Cancelled
- Resolved → Closed
- Closed and Cancelled are terminal — no further transitions
- Resolved → In_Progress is explicitly invalid (no reopen)

### Search and Filter
- Filter tickets by status and/or priority (exact match, combinable with AND)
- Keyword search over title and description (case-insensitive ILIKE)

## Non-Functional Requirements

### Persistence
- All ticket and comment data stored in PostgreSQL
- Data survives server restarts
- Timestamps stored in UTC

### Validation
- Backend is authoritative — frontend validation is UX only
- Empty/whitespace-only required fields rejected with field-specific error messages
- Enum values enforced at both application and database level (CHECK constraints + native enum types)
- Field length limits: title ≤200, description ≤5000, comment message ≤5000

## Assumptions

- Users are pre-seeded (5 users: Ada Lovelace, Alan Turing, Grace Hopper, Katherine Johnson, Linus Torvalds)
- No authentication, registration, or session management
- Current user identified via `X-User-Id` request header
- Any user can view all tickets and perform any operation (no RBAC)
- Last-write-wins for concurrent edits (no optimistic locking)
- No ticket deletion by end users

## Clarifications Made During Requirements

- Confirmed Resolved → In_Progress is invalid (no reopen pathway)
- Confirmed Cancelled is terminal and reachable only from Open or In_Progress
- Confirmed Closed tickets reject ALL writes: edits, assignments, comments, and transitions
- Confirmed field length limits (200/5000/5000) for title/description/message

## Edge Cases Identified

1. Creating a ticket without an assignee → stored as `assignedTo: null`
2. Assigning to a non-existent user ID → 400 validation error
3. Writing to a Closed ticket (edit, assign, comment, transition) → 409 conflict
4. Transitioning out of Cancelled → 409 conflict
5. Comment on a non-existent ticket → 404
6. Reassigning a ticket that already has an assignee → replaces previous
7. Missing/non-numeric X-User-Id header → 400
8. SQL wildcard characters in search (%, _) → functional but unescaped (known limitation)
