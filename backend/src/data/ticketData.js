'use strict';

/**
 * Data-access layer for tickets.
 *
 * All SQL runs through the shared pg connection pool using parameterized
 * queries ($1, $2, ...) so user-supplied values are never string-interpolated.
 * DB rows use snake_case; this layer maps them to camelCase for the rest of the
 * app. Dynamic WHERE/SET clauses are built with parameter placeholders only.
 */

const pool = require('../db/pool');

// Columns that a partial update is allowed to modify (snake_case).
const UPDATABLE_COLUMNS = ['title', 'description', 'priority', 'status', 'assigned_to'];

/**
 * Map a raw DB row (snake_case) to a camelCase Ticket object.
 * @param {object} row
 * @returns {object|null}
 */
function mapTicket(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    status: row.status,
    assignedTo: row.assigned_to,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Insert a new ticket.
 *
 * `status` defaults to 'Open' at the DB level but may be provided explicitly.
 * `created_at` / `updated_at` default in the DB. `assignedTo` is optional
 * (null = unassigned).
 *
 * @param {object} fields
 * @param {string} fields.title
 * @param {string} fields.description
 * @param {string} fields.priority
 * @param {number|null} [fields.assignedTo]
 * @param {number} fields.createdBy
 * @param {string} [fields.status]
 * @returns {Promise<object>} the created ticket mapped to camelCase
 */
async function insert(fields) {
  const { title, description, priority, assignedTo, createdBy, status } = fields;

  // Build the column/value lists dynamically so `status` is only set when
  // provided (otherwise the DB default of 'Open' applies).
  const columns = ['title', 'description', 'priority', 'assigned_to', 'created_by'];
  const values = [title, description, priority, assignedTo ?? null, createdBy];

  if (status !== undefined) {
    columns.push('status');
    values.push(status);
  }

  const placeholders = values.map((_, i) => `$${i + 1}`);

  const sql = `
    INSERT INTO tickets (${columns.join(', ')})
    VALUES (${placeholders.join(', ')})
    RETURNING *
  `;

  const { rows } = await pool.query(sql, values);
  return mapTicket(rows[0]);
}

/**
 * Query tickets with optional filters.
 *
 * Supports equality filters on `status` and `priority`, and a case-insensitive
 * keyword search `q` matched via ILIKE '%q%' over title OR description. All
 * supplied filters are combined with AND.
 *
 * @param {object} [filters]
 * @param {string} [filters.status]
 * @param {string} [filters.priority]
 * @param {string} [filters.q]
 * @returns {Promise<Array<object>>} matching tickets mapped to camelCase
 */
async function query(filters = {}) {
  const { status, priority, q } = filters;

  const conditions = [];
  const values = [];

  if (status !== undefined && status !== null && status !== '') {
    values.push(status);
    conditions.push(`status = $${values.length}`);
  }

  if (priority !== undefined && priority !== null && priority !== '') {
    values.push(priority);
    conditions.push(`priority = $${values.length}`);
  }

  if (q !== undefined && q !== null && q !== '') {
    values.push(`%${q}%`);
    const p = `$${values.length}`;
    conditions.push(`(title ILIKE ${p} OR description ILIKE ${p})`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const sql = `
    SELECT *
    FROM tickets
    ${where}
    ORDER BY created_at DESC, id DESC
  `;

  const { rows } = await pool.query(sql, values);
  return rows.map(mapTicket);
}

/**
 * Find a single ticket by id.
 * @param {number} id
 * @returns {Promise<object|null>} the ticket mapped to camelCase, or null
 */
async function findById(id) {
  const { rows } = await pool.query('SELECT * FROM tickets WHERE id = $1', [id]);
  return rows.length > 0 ? mapTicket(rows[0]) : null;
}

/**
 * Dynamic partial update of allowed columns.
 *
 * Only known columns (title, description, priority, status, assigned_to) are
 * updated; `updated_at` is always set to now(). Values are always parameterized.
 *
 * @param {number} id
 * @param {object} fields camelCase fields to update (title, description,
 *   priority, status, assignedTo)
 * @returns {Promise<object|null>} the updated ticket mapped to camelCase, or null
 */
async function update(id, fields = {}) {
  // Map camelCase input keys to their snake_case column names.
  const fieldToColumn = {
    title: 'title',
    description: 'description',
    priority: 'priority',
    status: 'status',
    assignedTo: 'assigned_to',
  };

  const setClauses = [];
  const values = [];

  for (const [key, column] of Object.entries(fieldToColumn)) {
    if (fields[key] !== undefined && UPDATABLE_COLUMNS.includes(column)) {
      values.push(fields[key]);
      setClauses.push(`${column} = $${values.length}`);
    }
  }

  // Always bump updated_at.
  setClauses.push('updated_at = now()');

  // id is the final parameter for the WHERE clause.
  values.push(id);

  const sql = `
    UPDATE tickets
    SET ${setClauses.join(', ')}
    WHERE id = $${values.length}
    RETURNING *
  `;

  const { rows } = await pool.query(sql, values);
  return rows.length > 0 ? mapTicket(rows[0]) : null;
}

module.exports = { insert, query, findById, update };
