-- Support Ticket Management System — PostgreSQL schema
-- Idempotent DDL: safe to re-apply. Column names use snake_case;
-- the API layer maps to camelCase in JSON.

-- Trigram extension for case-insensitive keyword search (R2.4)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Enum types (guarded so the script can be applied idempotently)
DO $$
BEGIN
    CREATE TYPE ticket_priority AS ENUM ('Low', 'Medium', 'High', 'Critical');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END
$$;

DO $$
BEGIN
    CREATE TYPE ticket_status AS ENUM ('Open', 'In_Progress', 'Resolved', 'Closed', 'Cancelled');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END
$$;

-- Seeded users (managed outside this app; shown for FK reference)
CREATE TABLE IF NOT EXISTS users (
    id           SERIAL PRIMARY KEY,
    display_name TEXT NOT NULL,
    email        TEXT NOT NULL UNIQUE
);

-- Tickets
CREATE TABLE IF NOT EXISTS tickets (
    id          SERIAL PRIMARY KEY,
    title       VARCHAR(200) NOT NULL CHECK (length(btrim(title)) > 0),
    description VARCHAR(5000) NOT NULL CHECK (length(btrim(description)) > 0),
    priority    ticket_priority NOT NULL,
    status      ticket_status NOT NULL DEFAULT 'Open',
    assigned_to INTEGER NULL REFERENCES users(id),
    created_by  INTEGER NOT NULL REFERENCES users(id),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT tickets_time_order CHECK (created_at <= updated_at)  -- R8.5
);

-- Comments
CREATE TABLE IF NOT EXISTS comments (
    id         SERIAL PRIMARY KEY,
    ticket_id  INTEGER NOT NULL REFERENCES tickets(id),   -- R8.3
    message    VARCHAR(5000) NOT NULL CHECK (length(btrim(message)) > 0),
    created_by INTEGER NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for filter / search (R2.3, R2.4)
CREATE INDEX IF NOT EXISTS idx_tickets_status   ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_priority ON tickets(priority);
CREATE INDEX IF NOT EXISTS idx_comments_ticket  ON comments(ticket_id, created_at);

-- Case-insensitive keyword search over title/description (R2.4)
CREATE INDEX IF NOT EXISTS idx_tickets_title_trgm ON tickets USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_tickets_desc_trgm  ON tickets USING gin (description gin_trgm_ops);
