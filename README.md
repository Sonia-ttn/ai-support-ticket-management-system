# Support Ticket Management System

A full-stack application for managing support tickets, built with React 18, Node.js/Express, and PostgreSQL as part of the JS AI Capability Exercise using **Kiro**.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Redux Toolkit (createAsyncThunk), Axios, React Router v6 |
| Backend | Node.js, Express.js, plain SQL via `pg` (node-postgres) |
| Database | PostgreSQL 16 |
| Testing | Vitest, Supertest, React Testing Library |
| AI Tool | Kiro |

## Prerequisites

- Node.js ≥ 18
- npm ≥ 9
- PostgreSQL ≥ 14 (running locally on port 5432)

## Quick Start

### 1. Clone the repository

```bash
git clone <repository-url>
cd ai-support-ticket-management-system
```

### 2. Set up PostgreSQL

Create the database and user (run as a PostgreSQL superuser):

```sql
CREATE USER support_user WITH PASSWORD '<your_password>';
CREATE DATABASE support_ticket_db OWNER support_user;
GRANT ALL PRIVILEGES ON DATABASE support_ticket_db TO support_user;
-- If PostgreSQL 15+, grant schema creation:
\c support_ticket_db
GRANT CREATE ON SCHEMA public TO support_user;
```

### 3. Backend setup

```bash
cd backend
npm install
```

Create `backend/.env` (see `.env.example`):

```env
PORT=3001
DATABASE_URL=postgresql://<user>:<password>@localhost:5432/support_ticket_db
```

Initialise the database schema and seed data:

```bash
npm run db:setup
```

Start the backend:

```bash
npm start
```

Verify: `curl http://localhost:3001/api/health` → `{"status":"ok"}`

### 4. Frontend setup

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in a browser. The Vite dev server proxies `/api` requests to `localhost:3001`.

### 5. Run tests

```bash
# Backend (107 tests)
cd backend && npm test

# Frontend (153 tests)
cd frontend && npm test
```

## Project Structure

```
ai-support-ticket-management-system/
├── README.md                    ← You are here
├── backend/                     ← Node.js + Express API
│   ├── src/
│   │   ├── controllers/
│   │   ├── data/
│   │   ├── db/                  ← schema.sql, seed.sql, setup.js
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   └── shared/              ← stateMachine.js, validation.js, errors.js
│   └── tests/
├── frontend/                    ← React 18 + Vite SPA
│   ├── src/
│   │   ├── api/
│   │   ├── app/
│   │   ├── features/
│   │   └── lib/
│   └── tests/
├── ai-practical-assessment/     ← Submission documentation
├── ai-prompts/                  ← Prompt history by phase
└── tool-specific/kiro-specs/    ← Kiro spec files + chat history
```

## Core Features

1. Create, view, update tickets
2. Assign tickets to seeded users
3. Ticket lifecycle state machine (Open → In_Progress → Resolved → Closed; Open/In_Progress → Cancelled)
4. Add and view comments on tickets
5. Keyword search + status filter
6. Backend validation (required fields, enum checks, lifecycle rules)
7. Meaningful error handling (400/404/409/500)
8. Data persists across server restarts (PostgreSQL)
9. 260 automated tests passing (107 backend + 153 frontend)

## API Base Path

All endpoints under `/api`. Requires `X-User-Id` header (any seeded user ID, e.g. `1`).

See `ai-practical-assessment/api-contract.md` for full endpoint documentation.

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3001` | Backend server port |
| `DATABASE_URL` | — | PostgreSQL connection string |
| `VITE_CURRENT_USER_ID` | `1` | Acting user ID for the frontend (optional) |

## No Secrets

- `.env` is gitignored
- No credentials in source code
- Database config via environment variables only
