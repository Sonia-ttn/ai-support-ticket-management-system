'use strict';

/**
 * Comment domain service.
 *
 * Orchestrates comment creation and retrieval on top of the data-access layer,
 * enforcing the business rules that must never be bypassed:
 *  - a comment may only be added to an existing ticket (R8.3, R8.4);
 *  - no comment may be added to a Closed ticket (R6.6);
 *  - the message must be present and non-empty after trimming (R6.5).
 *
 * Requirements: R6.1, R6.2, R6.3, R6.4, R6.5, R6.6, R7.1, R8.3, R8.4
 */

const commentData = require('../data/commentData');
const ticketData = require('../data/ticketData');
const { validateComment } = require('../shared/validation');
const { NotFoundError } = require('../shared/errors');
const { assertNotClosed } = require('../shared/stateMachine');

/**
 * Create a comment on a ticket.
 *
 * Loads the target ticket first so a comment can never reference a
 * non-existent ticket (R8.3, R8.4). Rejects writes to Closed tickets (R6.6),
 * then validates the message before persisting it with the acting user as
 * author (R6.1–R6.5).
 *
 * @param {number} ticketId - id of the ticket to comment on
 * @param {{ message?: unknown }} input - comment payload
 * @param {number} actingUserId - id of the user creating the comment
 * @returns {Promise<{id:number, ticketId:number, message:string, createdBy:number, createdAt:Date}>}
 * @throws {NotFoundError} when the ticket does not exist (R8.4)
 * @throws {ConflictError} when the ticket is Closed (R6.6)
 * @throws {ValidationError} when the message is missing or empty (R6.5)
 */
async function create(ticketId, input, actingUserId) {
  const ticket = await ticketData.findById(ticketId);
  if (!ticket) {
    throw new NotFoundError(`Ticket ${ticketId} not found`);
  }

  assertNotClosed(ticket);

  const { message } = input || {};
  validateComment({ message });

  return commentData.insert({
    ticketId,
    message: message.trim(),
    createdBy: actingUserId,
  });
}

/**
 * List all comments for a ticket in chronological (ascending) order (R7.1).
 *
 * @param {number} ticketId - id of the ticket whose comments to fetch
 * @returns {Promise<Array<{id:number, ticketId:number, message:string, createdBy:number, createdAt:Date}>>}
 */
async function listForTicket(ticketId) {
  return commentData.findByTicket(ticketId);
}

module.exports = { create, listForTicket };
