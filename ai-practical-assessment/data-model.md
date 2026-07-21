# Data Model

## Overview

The system uses PostgreSQL with three tables: `users`, `tickets`, and `comments`.  
Column names follow `snake_case` in the database; the API layer maps them to `camelCase` in all JSON responses.  
All timestamps are stored in UTC using `TIMESTAMPTZ`.  
Users are seeded — there is no user-management UI or CRUD in this version.

---

## Entity Relationship Diagram

```
users
 ├── id (PK)
 ├── display_name
 └── email

tickets
 ├── id (PK)
 ├── title
 ├── description
 ├── priority         ── ticket_priority ENUM
 ├── status           ── ticket_status ENUM
 ├── assigned_to      ── FK → users.id  (nullable)
 ├── created_by       ── FK → users.id
 ├── created_at
 └── updated_at

comments
 ├── id (PK)
 ├── ticket_id        ── FK → tickets.id
 ├── message
 ├── created_by       ── FK → users.id
 └── created_at
```

Relationships:
- A **User** may create many **Tickets** (`tickets.created_by → users.id`)
- A **User** may be assigned to many **Tickets** (`tickets.assigned_to → users.id`, nullable)
- A **Ticket** may have many **Comments** (`comments.ticket_id → tickets.id`)
- A **User** may author many **Comments** (`comments.created_by → users.id`)

---

## Enum Types

### `ticket_priority`
```sql
CREATE TYPE ticket_priority AS ENUM ('Low', 'Medium', 'High', 'Critical');
```

| Value | Meaning |
|---|---|
| `Low` | Non-urgent, can wait |
| `Medium` | Standard urgency |
| `High` | Needs prompt attention |
| `Critical` | Blocking / production issue |

### `ticket_status`
```sql
CREATE TYPE ticket_status AS ENUM ('Open', 'In_Progress', 'Resolved', 'Closed', 'Cancelled');
```

| Value | Meaning |
|---|---|
| `Open` | Ticket created, not yet started |
| `In_Progress` | Work is underway |
| `Resolved` | A solution has been provided |
| `Closed` | Terminal — ticket complete and read-only |
| `Cancelled` | Terminal — ticket abandoned |

---

## Table Definitions

### `users`

Pre-seeded table. No user CRUD is exposed through the API.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | Auto-incrementing integer |
| `display_name` | `TEXT` | `NOT NULL` | User's full name |
| `email` | `TEXT` | `NOT NULL UNIQUE` | Unique email address |

Seeded records (from `backend/src/db/seed.sql`):

| id | display_name | email |
|---|---|---|
| 1 | Ada Lovelace | ada.lovelace@example.com |
| 2 | Alan Turing | alan.turing@example.com |
| 3 | Grace Hopper | grace.hopper@example.com |
| 4 | Katherine Johnson | katherine.johnson@example.com |
| 5 | Linus Torvalds | linus.torvalds@example.com |

---

### `tickets`

Core entity. Represents a single support request.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | Auto-incrementing integer |
| `title` | `VARCHAR(200)` | `NOT NULL`, `CHECK (length(btrim(title)) > 0)` | Short summary, max 200 chars, non-empty after trim |
| `description` | `VARCHAR(5000)` | `NOT NULL`, `CHECK (length(btrim(description)) > 0)` | Detailed description, max 5000 chars |
| `priority` | `ticket_priority` | `NOT NULL` | One of `Low`, `Medium`, `High`, `Critical` |
| `status` | `ticket_status` | `NOT NULL DEFAULT 'Open'` | Lifecycle state; defaults to `Open` on create |
| `assigned_to` | `INTEGER` | `NULL REFERENCES users(id)` | Optional FK to the assigned user; `NULL` = unassigned |
| `created_by` | `INTEGER` | `NOT NULL REFERENCES users(id)` | FK to the user who created the ticket |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Set at insert; never modified |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Updated on every mutation |

**Table Constraint:**
```sql
CONSTRAINT tickets_time_order CHECK (created_at <= updated_at)
```
Ensures `updated_at` is never earlier than `created_at`.

**camelCase JSON mapping:**

| DB column | JSON field |
|---|---|
| `assigned_to` | `assignedTo` |
| `created_by` | `createdBy` |
| `created_at` | `createdAt` |
| `updated_at` | `updatedAt` |

---

### `comments`

Represents a single message on a ticket.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `SERIAL` | `PRIMARY KEY` | Auto-incrementing integer |
| `ticket_id` | `INTEGER` | `NOT NULL REFERENCES tickets(id)` | FK to the parent ticket |
| `message` | `VARCHAR(5000)` | `NOT NULL`, `CHECK (length(btrim(message)) > 0)` | Comment text, max 5000 chars, non-empty after trim |
| `created_by` | `INTEGER` | `NOT NULL REFERENCES users(id)` | FK to the user who wrote the comment |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Set at insert; comments are immutable |

**camelCase JSON mapping:**

| DB column | JSON field |
|---|---|
| `ticket_id` | `ticketId` |
| `created_by` | `createdBy` |
| `created_at` | `createdAt` |

---

## Indexes

```sql
-- Equality filter on status (GET /api/tickets?status=...)
CREATE INDEX IF NOT EXISTS idx_tickets_status   ON tickets(status);

-- Equality filter on priority (GET /api/tickets?priority=...)
CREATE INDEX IF NOT EXISTS idx_tickets_priority ON tickets(priority);

-- Comment retrieval sorted by created_at for a given ticket
CREATE INDEX IF NOT EXISTS idx_comments_ticket  ON comments(ticket_id, created_at);

-- Trigram GIN indexes for case-insensitive keyword search (ILIKE '%q%')
-- Requires: CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS idx_tickets_title_trgm ON tickets USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_tickets_desc_trgm  ON tickets USING gin (description gin_trgm_ops);
```

The trigram indexes accelerate `ILIKE '%keyword%'` searches over `title` and `description`. If `pg_trgm` is unavailable, plain `ILIKE` still works correctly, just without index acceleration.

---

## Ticket Lifecycle State Machine

Status transitions are enforced by the backend service layer (`stateMachine.js`) and are not directly modifiable through raw SQL in the application path.

```
         ┌──────────────────────────────┐
         │                              │
         ▼                              │
        Open ──────────────────▶ Cancelled (terminal)
         │
         ▼
     In_Progress ─────────────▶ Cancelled (terminal)
         │
         ▼
      Resolved
         │
         ▼
       Closed (terminal, read-only)
```

| Transition | Valid | Notes |
|---|---|---|
| Open → In_Progress | ✅ | Normal start |
| Open → Cancelled | ✅ | Abandoned before work starts |
| In_Progress → Resolved | ✅ | Work complete |
| In_Progress → Cancelled | ✅ | Abandoned during work |
| Resolved → Closed | ✅ | Confirmed and closed |
| Resolved → In_Progress | ❌ | No reopen — rejected with 409 |
| Any → Open | ❌ | No reset — rejected with 409 |
| Closed → anything | ❌ | Terminal — rejected with 409 |
| Cancelled → anything | ❌ | Terminal — rejected with 409 |

---

## Design Decisions

**Plain SQL via `pg` (no ORM)**  
The data-access layer uses raw parameterized SQL through the `pg` driver. This keeps queries explicit, easy to audit, and avoids ORM magic for a two-table domain.

**CHECK constraints as a backstop**  
`btrim(title) > 0`, `btrim(description) > 0`, and `btrim(message) > 0` are enforced both at the service layer (via `validation.js`) and at the database level. This provides defence-in-depth — even if application validation is accidentally bypassed, the database will reject empty strings.

**Native enum types**  
`ticket_priority` and `ticket_status` are PostgreSQL native enum types. An out-of-set value is impossible to persist, which enforces the enum rules at the database level in addition to the application layer.

**`tickets_time_order` CHECK**  
Ensures `created_at <= updated_at` is always satisfied — a database-level invariant for timestamp correctness.

**Seeded users only — no user CRUD**  
Users are created once via `seed.sql`. This keeps the scope focused on ticket management. All ticket and comment operations reference existing user IDs; the `X-User-Id` header identifies the acting user per request.
