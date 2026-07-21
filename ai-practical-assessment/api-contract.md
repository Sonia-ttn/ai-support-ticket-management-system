# API Contract

## Overview

All endpoints are served under the base path `/api`.  
All request and response bodies use `application/json`.  
Every request (except `GET /api/health`) must include the `X-User-Id` header identifying the acting seeded user. A missing or non-numeric header returns `400`.  
There is no authentication — any known user may call any endpoint.

---

## Common Headers

| Header | Required | Description |
|---|---|---|
| `X-User-Id` | Yes (all routes except `/api/health`) | Numeric ID of the acting seeded user |
| `Content-Type` | Yes (POST / PATCH) | Must be `application/json` |

---

## Common Error Response Shape

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable description"
  }
}
```

| HTTP Status | Code | When |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Missing/empty required field, invalid enum value, malformed `X-User-Id` |
| `404` | `NOT_FOUND` | Resource does not exist |
| `409` | `CONFLICT` | Invalid status transition, or write to a Closed ticket |
| `500` | `INTERNAL_ERROR` | Unexpected server error (no internal details exposed) |

---

## Health Check

### `GET /api/health`

**Purpose:** Verify the backend is running. Does not require `X-User-Id`.

**Request:** none

**Response `200`:**
```json
{ "status": "ok" }
```

---

## Tickets

### `GET /api/tickets`

**Purpose:** List all tickets. Supports optional filtering and keyword search.

**Query Parameters:**

| Parameter | Type | Description |
|---|---|---|
| `status` | string (optional) | Filter by exact status: `Open`, `In_Progress`, `Resolved`, `Closed`, `Cancelled` |
| `priority` | string (optional) | Filter by exact priority: `Low`, `Medium`, `High`, `Critical` |
| `q` | string (optional) | Keyword search over ticket `title` and `description` (case-insensitive, ILIKE) |

All provided filters combine with `AND`.

**Response `200`:**
```json
[
  {
    "id": 1,
    "title": "Login page returns 500",
    "description": "Steps to reproduce...",
    "priority": "High",
    "status": "Open",
    "assignedTo": 3,
    "createdBy": 1,
    "createdAt": "2025-01-15T09:30:00.000Z",
    "updatedAt": "2025-01-15T09:30:00.000Z"
  }
]
```

---

### `GET /api/tickets/:id`

**Purpose:** Get a single ticket with its full comment thread.

**Path Parameter:** `id` — numeric ticket ID.

**Response `200`:**
```json
{
  "id": 1,
  "title": "Login page returns 500",
  "description": "Steps to reproduce...",
  "priority": "High",
  "status": "Open",
  "assignedTo": 3,
  "createdBy": 1,
  "createdAt": "2025-01-15T09:30:00.000Z",
  "updatedAt": "2025-01-15T09:30:00.000Z",
  "comments": [
    {
      "id": 44,
      "ticketId": 1,
      "message": "Investigating the auth service.",
      "createdBy": 3,
      "createdAt": "2025-01-15T10:00:00.000Z"
    }
  ]
}
```

**Error Responses:**

| Status | Code | Condition |
|---|---|---|
| `404` | `NOT_FOUND` | Ticket with the given ID does not exist |

---

### `POST /api/tickets`

**Purpose:** Create a new ticket. Status is set to `Open` automatically. `createdBy` is taken from the `X-User-Id` header.

**Request Body:**
```json
{
  "title": "Login page returns 500",
  "description": "Steps to reproduce...",
  "priority": "High",
  "assignedTo": 3
}
```

| Field | Type | Required | Notes |
|---|---|---|---|
| `title` | string | Yes | Non-empty, max 200 characters |
| `description` | string | Yes | Non-empty, max 5000 characters |
| `priority` | string | Yes | One of `Low`, `Medium`, `High`, `Critical` |
| `assignedTo` | number | No | Must reference an existing seeded user ID. Omit or send `null` for unassigned |

**Response `201`:**
```json
{
  "id": 12,
  "title": "Login page returns 500",
  "description": "Steps to reproduce...",
  "priority": "High",
  "status": "Open",
  "assignedTo": 3,
  "createdBy": 1,
  "createdAt": "2025-01-15T09:30:00.000Z",
  "updatedAt": "2025-01-15T09:30:00.000Z"
}
```

**Validation Rules:**
- `title` is required and must not be empty or whitespace-only.
- `description` is required and must not be empty or whitespace-only.
- `priority` must be one of `Low`, `Medium`, `High`, `Critical`.
- `assignedTo` (if provided) must reference an existing user.

**Error Responses:**

| Status | Code | Condition |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Missing title, description, or invalid priority |
| `400` | `VALIDATION_ERROR` | `assignedTo` references a non-existent user |

---

### `PATCH /api/tickets/:id`

**Purpose:** Edit the title, description, or priority of a ticket. The ticket must not be `Closed`.

**Path Parameter:** `id` — numeric ticket ID.

**Request Body (all fields optional — only provided fields are updated):**
```json
{
  "title": "Updated title",
  "description": "Updated description",
  "priority": "Critical"
}
```

**Response `200`:** Updated ticket object (same shape as GET).

**Validation Rules:**
- `title` (if provided) must not be empty.
- `priority` (if provided) must be one of `Low`, `Medium`, `High`, `Critical`.

**Error Responses:**

| Status | Code | Condition |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Title set to empty, or invalid priority value |
| `404` | `NOT_FOUND` | Ticket does not exist |
| `409` | `CONFLICT` | Ticket is `Closed` and cannot be modified |

---

### `PATCH /api/tickets/:id/assignee`

**Purpose:** Assign or reassign a ticket to a seeded user. Ticket must not be `Closed`.

**Path Parameter:** `id` — numeric ticket ID.

**Request Body:**
```json
{
  "assignedTo": 2
}
```

| Field | Type | Required | Notes |
|---|---|---|---|
| `assignedTo` | number | Yes | Must reference an existing seeded user ID |

**Response `200`:** Updated ticket object.

**Error Responses:**

| Status | Code | Condition |
|---|---|---|
| `400` | `VALIDATION_ERROR` | `assignedTo` references a non-existent user |
| `404` | `NOT_FOUND` | Ticket does not exist |
| `409` | `CONFLICT` | Ticket is `Closed` and cannot be modified |

---

### `PATCH /api/tickets/:id/status`

**Purpose:** Transition a ticket to a new status. Only valid state-machine transitions are accepted.

**Path Parameter:** `id` — numeric ticket ID.

**Request Body:**
```json
{
  "status": "In_Progress"
}
```

**Valid Transitions:**

| From | Allowed To |
|---|---|
| `Open` | `In_Progress`, `Cancelled` |
| `In_Progress` | `Resolved`, `Cancelled` |
| `Resolved` | `Closed` |
| `Closed` | *(none — terminal)* |
| `Cancelled` | *(none — terminal)* |

> `Resolved → In_Progress` is **explicitly invalid** and returns 409.

**Response `200`:** Updated ticket object.

**Error Responses:**

| Status | Code | Condition |
|---|---|---|
| `404` | `NOT_FOUND` | Ticket does not exist |
| `409` | `CONFLICT` | Invalid status transition (e.g., `Resolved → In_Progress`) |
| `409` | `CONFLICT` | Ticket is `Closed` — no transitions permitted |

---

## Comments

### `GET /api/tickets/:id/comments`

**Purpose:** List all comments on a ticket, ordered by `createdAt` ascending.

**Path Parameter:** `id` — numeric ticket ID.

**Response `200`:**
```json
[
  {
    "id": 44,
    "ticketId": 1,
    "message": "Investigating the auth service.",
    "createdBy": 3,
    "createdAt": "2025-01-15T10:00:00.000Z"
  }
]
```

---

### `POST /api/tickets/:id/comments`

**Purpose:** Add a comment to a ticket. The ticket must exist and must not be `Closed`. `createdBy` is taken from the `X-User-Id` header.

**Path Parameter:** `id` — numeric ticket ID.

**Request Body:**
```json
{
  "message": "Investigating the auth service."
}
```

| Field | Type | Required | Notes |
|---|---|---|---|
| `message` | string | Yes | Non-empty after trimming, max 5000 characters |

**Response `201`:**
```json
{
  "id": 44,
  "ticketId": 1,
  "message": "Investigating the auth service.",
  "createdBy": 3,
  "createdAt": "2025-01-15T10:00:00.000Z"
}
```

**Error Responses:**

| Status | Code | Condition |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Message is empty or whitespace-only |
| `404` | `NOT_FOUND` | Ticket does not exist |
| `409` | `CONFLICT` | Ticket is `Closed` — comments not permitted |

---

## Users

### `GET /api/users`

**Purpose:** List all seeded users. Used to populate the assignee dropdown in the UI.

**Response `200`:**
```json
[
  {
    "id": 1,
    "displayName": "Ada Lovelace",
    "email": "ada.lovelace@example.com"
  },
  {
    "id": 2,
    "displayName": "Alan Turing",
    "email": "alan.turing@example.com"
  }
]
```

> Users are read-only — no user CRUD is supported in this version.

---

## How the Current User is Conveyed

Since authentication is out of scope, the acting user is identified via the `X-User-Id` request header. The `currentUser` middleware reads this header and sets `req.userId` for use by controllers and services (`createdBy` on tickets and comments).

- A missing header returns `400 VALIDATION_ERROR`: `"X-User-Id header is required"`.
- A non-numeric or zero/negative value returns `400 VALIDATION_ERROR`: `"X-User-Id must be a numeric user id"`.

Example request:
```http
POST /api/tickets HTTP/1.1
Content-Type: application/json
X-User-Id: 1

{
  "title": "Login page returns 500",
  "description": "Steps to reproduce...",
  "priority": "High"
}
```
