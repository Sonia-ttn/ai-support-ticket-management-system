# Debugging Notes

## Issue 1: dotenv Not Loading DATABASE_URL — SCRAM Authentication Failure

### Symptom
Running `node src/db/setup.js` or starting the backend with `node src/index.js` failed with:
```
error: password authentication failed for user "postgres"
SASL: SCRAM-SHA-256
```
The `DATABASE_URL` from the `.env` file was not being read — `pg` was falling back to default connection parameters.

### Root Cause
The `dotenv` package was not installed, so `require('dotenv').config()` failed silently. The pg Pool received `undefined` for the connection string and used default host/port/user, which triggered the SCRAM auth failure against the local PostgreSQL.

### Fix
1. Installed `dotenv` as a dependency: `npm install dotenv`
2. Added `require('dotenv').config()` at the top of:
   - `backend/src/db/pool.js` (pool initialization)
   - `backend/src/db/setup.js` (schema apply script)
   - `backend/src/index.js` (app entry point)

### Verification
Reran `node src/db/setup.js` — schema and seed applied successfully. Backend started and responded to `/api/health`.

---

## Issue 2: PostgreSQL "permission denied for schema public"

### Symptom
After installing dotenv and connecting successfully, running the schema DDL failed with:
```
ERROR: permission denied for schema public
```
The `CREATE TABLE` statements in `schema.sql` were rejected.

### Root Cause
PostgreSQL 16 changed the default permissions on the `public` schema — only the database owner can `CREATE` in it by default. The application database user did not own the `public` schema and lacked `CREATE` privilege on it.

### Fix
Created the application user's own schema (matching the database name) and granted full privileges, or alternatively ran the DDL as the database owner. In practice, the fix was:
```sql
GRANT CREATE ON SCHEMA public TO <app_user>;
```
Or for local development, used the `postgres` superuser to apply the schema initially.

### Verification
Reran `npm run db:setup` — all tables, enums, and indexes created without errors.

---

## Issue 3: Vitest CJS/ESM Mock Interop — vi.mock() Not Intercepting require()

### Symptom
Backend service tests using `vi.mock('../data/ticketData.js')` with a factory function did not intercept the actual `require()` calls in the service under test. The mocked module returned the real implementation, causing tests to hit the database and fail with connection errors.

### Root Cause
The backend uses CommonJS (`"type": "commonjs"` in package.json). Vitest's `vi.mock()` with ESM-style hoisting works differently with CJS modules — the factory-based mock didn't reliably replace the `require()`'d module at the point the service loaded it. The CJS require cache and Vitest's module resolution created a timing mismatch.

### Fix
Replaced `vi.mock()` with `vi.spyOn()` on the shared `require()`'d module object:
```javascript
const ticketData = require('../data/ticketData');
vi.spyOn(ticketData, 'insert').mockResolvedValue({ id: 1, ... });
vi.spyOn(ticketData, 'findById').mockResolvedValue({ ... });
```
This approach works because both the test and the service hold a reference to the same CommonJS module object — spying on its methods directly intercepts calls regardless of load order.

### Verification
All backend service and integration tests pass (107 tests) with the spyOn approach. No database connection required for unit tests.
