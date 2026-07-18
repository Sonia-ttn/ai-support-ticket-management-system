'use strict';

/**
 * Shared PostgreSQL connection pool (node-postgres).
 *
 * The pool is created once at startup and shared across the data-access layer.
 * All configuration comes from environment variables — NO secrets are committed.
 *
 * Configuration options (in order of precedence):
 *   - DATABASE_URL: a full connection string, e.g.
 *       postgres://user:password@host:5432/dbname
 *   - Individual PG* variables (used by node-postgres automatically):
 *       PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE
 *
 * If DATABASE_URL is set it takes precedence; otherwise node-postgres reads the
 * standard PG* environment variables on its own.
 */

const path = require('path');

// Defensive .env load: pool.js is where DATABASE_URL is consumed, and it may be
// required directly (services, tests) without going through an entry point that
// already loaded dotenv. dotenv.config() is idempotent and never overrides
// variables that are already set in the environment.
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const { Pool } = require('pg');

const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL })
  : new Pool(); // falls back to PGHOST/PGPORT/PGUSER/PGPASSWORD/PGDATABASE

module.exports = pool;
