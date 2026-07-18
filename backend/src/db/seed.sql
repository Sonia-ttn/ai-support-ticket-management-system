-- Support Ticket Management System — seeded users
-- Users are pre-seeded (Assumptions.1); user CRUD is out of scope.
-- These accounts let assignment / reassignment be exercised (R3.1).
-- No secrets: only display_name and email. Idempotent via ON CONFLICT (email).

INSERT INTO users (display_name, email) VALUES
    ('Ada Lovelace',    'ada.lovelace@example.com'),
    ('Alan Turing',     'alan.turing@example.com'),
    ('Grace Hopper',    'grace.hopper@example.com'),
    ('Katherine Johnson', 'katherine.johnson@example.com'),
    ('Linus Torvalds',  'linus.torvalds@example.com')
ON CONFLICT (email) DO NOTHING;
