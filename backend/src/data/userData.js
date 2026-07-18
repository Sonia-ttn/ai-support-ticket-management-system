'use strict';

/**
 * Data-access layer for users.
 *
 * Users are seeded/managed outside this application, but the ticket and comment
 * services need to verify referential existence (e.g., an assignee exists) and
 * the UI needs the list of users for assignment. All SQL runs through the shared
 * pg connection pool using parameterized queries. DB rows use snake_case; this
 * layer maps them to camelCase for the rest of the app.
 */

const pool = require('../db/pool');

/**
 * Map a raw DB row (snake_case) to a camelCase User object.
 * @param {{ id: number, display_name: string, email: string }} row
 * @returns {{ id: number, displayName: string, email: string }}
 */
function mapUser(row) {
  return {
    id: row.id,
    displayName: row.display_name,
    email: row.email,
  };
}

/**
 * Check whether a user with the given id exists.
 * @param {number} userId
 * @returns {Promise<boolean>}
 */
async function exists(userId) {
  const { rows } = await pool.query(
    'SELECT 1 FROM users WHERE id = $1',
    [userId]
  );
  return rows.length > 0;
}

/**
 * List all users, ordered by display name.
 * @returns {Promise<Array<{ id: number, displayName: string, email: string }>>}
 */
async function list() {
  const { rows } = await pool.query(
    'SELECT id, display_name, email FROM users ORDER BY display_name'
  );
  return rows.map(mapUser);
}

module.exports = { exists, list };
