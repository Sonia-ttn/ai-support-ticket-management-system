# Debugging Prompts

## Prompt 1: dotenv / SCRAM Auth Failure

**Prompt:**
> Running `node src/db/setup.js` gives "error: password authentication failed for user postgres, SASL: SCRAM-SHA-256". My .env file has the correct DATABASE_URL. Why isn't it being read?

**AI Response Summary:**
Identified that `dotenv` was likely not installed or not loaded before the pg Pool is created. Suggested checking: (1) is dotenv in package.json dependencies? (2) is `require('dotenv').config()` called at the very top of the entry file, before any module that uses process.env? Noted that if pool.js is required before dotenv loads, the connection string will be undefined.

**What Was Accepted/Changed:**
- Root cause was correct — dotenv was missing from dependencies entirely
- Applied fix: `npm install dotenv` + added `require('dotenv').config()` at the top of pool.js, setup.js, and index.js

---

## Prompt 2: PostgreSQL Schema Permission Error

**Prompt:**
> After fixing dotenv, running schema.sql gives "ERROR: permission denied for schema public". I'm using PostgreSQL 16. What changed?

**AI Response Summary:**
Explained that PostgreSQL 16 revoked the default CREATE privilege on the public schema for non-superusers. Suggested three options: (1) `GRANT CREATE ON SCHEMA public TO <user>`, (2) create a dedicated schema for the app, (3) run the DDL as the database owner. Recommended option 1 for local development simplicity.

**What Was Accepted/Changed:**
- Applied option 1: `GRANT CREATE ON SCHEMA public TO <app_user>` as the postgres superuser
- Documented in README for other developers setting up locally

---

## Prompt 3: Vitest CJS Mock Interop

**Prompt:**
> My backend service tests use `vi.mock('../data/ticketData.js', () => ({ insert: vi.fn(), findById: vi.fn(), ... }))` but the service under test still calls the real functions. The backend is CommonJS. What's going wrong?

**AI Response Summary:**
Explained that vi.mock() with a factory works differently in CJS vs ESM. In CJS, the module is cached after the first require() — if the service already required ticketData before the mock factory runs, it holds a reference to the original. Suggested alternatives: (1) use `vi.spyOn` on the required module object directly, (2) use dynamic imports, (3) restructure to pass dependencies. Recommended vi.spyOn as the least invasive fix.

**What Was Accepted/Changed:**
- First tried adjusting the vi.mock factory position — still didn't work
- Applied vi.spyOn approach: `const ticketData = require('../data/ticketData'); vi.spyOn(ticketData, 'insert').mockResolvedValue(...)`
- This works because both test and service reference the same CJS module object
- All 107 backend tests pass with this approach
