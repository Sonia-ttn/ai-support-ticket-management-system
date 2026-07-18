'use strict';

/**
 * Database setup helper.
 *
 * Applies the schema DDL (schema.sql) and then the user seed data (seed.sql)
 * against the configured database, reusing the shared pg pool (pool.js).
 * Both .sql files are idempotent, so this script is safe to run repeatedly.
 *
 * Usage:
 *   node src/db/setup.js
 *   npm run db:setup
 *
 * Database configuration comes from environment variables (see pool.js).
 * No secrets are committed.
 */

const fs = require('fs');
const path = require('path');

// Load environment variables from backend/.env before requiring the pool,
// which reads DATABASE_URL at module load. Explicit path so it works from any cwd.
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const pool = require('./pool');

const SCHEMA_FILE = path.join(__dirname, 'schema.sql');
const SEED_FILE = path.join(__dirname, 'seed.sql');

/**
 * Read a .sql file and execute its contents as a single batch against the pool.
 * @param {string} filePath absolute path to the .sql file
 * @param {string} label human-readable label for logging
 */
async function applySqlFile(filePath, label) {
  console.log(`[db:setup] Applying ${label} (${path.basename(filePath)})...`);
  const sql = fs.readFileSync(filePath, 'utf8');
  await pool.query(sql);
  console.log(`[db:setup] ${label} applied successfully.`);
}

async function setup() {
  await applySqlFile(SCHEMA_FILE, 'schema');
  await applySqlFile(SEED_FILE, 'seed data');
}

async function main() {
  try {
    console.log('[db:setup] Starting database setup...');
    await setup();
    console.log('[db:setup] Database setup complete.');
  } catch (err) {
    console.error('[db:setup] Setup failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

// Run only when invoked directly (allows reuse by the test harness via require).
if (require.main === module) {
  main();
}

module.exports = { setup, applySqlFile };
