'use strict';

/**
 * Data-access layer for comments.
 *
 * All SQL runs through the shared `pg` connection pool using parameterized
 * queries ($1, $2, ...) — no string interpolation of user input. Column names
 * in the database use snake_case; rows are mapped to camelCase for the rest of
 * the application.
 *
 * Comment columns: id, ticket_id, message, created_by, created_at
 * Mapped to:       id, ticketId,  message, createdBy,  createdAt
 *
 * Requirements: R6.1, R6.2, R6.3, R6.4, R7.1, R8.2, R8.3
 */

const pool = require('../db/pool');

/**
 * Map a raw comments row (snake_case) to the camelCase domain shape.
 * @param {object} row
 * @returns {{id:number, ticketId:number, message:string, createdBy:number, createdAt:Date}}
 */
function mapRow(row) {
  return {
    id: row.id,
    ticketId: row.ticket_id,
    message: row.message,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

/**
 * Insert a new comment and return the created row mapped to camelCase.
 * @param {{ticketId:number, message:string, createdBy:number}} fields
 * @returns {Promise<{id:number, ticketId:number, message:string, createdBy:number, createdAt:Date}>}
 */
async function insert(fields) {
  const { ticketId, message, createdBy } = fields;
  const sql = `
    INSERT INTO comments (ticket_id, message, created_by)
    VALUES ($1, $2, $3)
    RETURNING *
  `;
  const { rows } = await pool.query(sql, [ticketId, message, createdBy]);
  return mapRow(rows[0]);
}

/**
 * Return all comments for a ticket, ordered by created_at ascending.
 * @param {number} ticketId
 * @returns {Promise<Array<{id:number, ticketId:number, message:string, createdBy:number, createdAt:Date}>>}
 */
async function findByTicket(ticketId) {
  const sql = `
    SELECT *
    FROM comments
    WHERE ticket_id = $1
    ORDER BY created_at ASC
  `;
  const { rows } = await pool.query(sql, [ticketId]);
  return rows.map(mapRow);
}

module.exports = { insert, findByTicket };
