'use strict';

/**
 * Ticket service: business logic for creating, listing, and reading tickets.
 *
 * Services orchestrate validation (validation.js), referential-existence checks
 * (userData), and persistence (ticketData, commentData). Data-access modules
 * return camelCase rows; this layer returns those shapes unchanged.
 *
 * Requirements: R1.1, R1.2, R1.3, R1.4, R1.5, R2.1, R2.2, R2.5, R3.3.
 */

const ticketData = require('../data/ticketData');
const commentData = require('../data/commentData');
const userData = require('../data/userData');
const { validateTicketCreate, validateTicketUpdate } = require('../shared/validation');
const { ValidationError, NotFoundError, ConflictError } = require('../shared/errors');
const { assertTransition, assertNotClosed } = require('../shared/stateMachine');

/**
 * Create a new ticket.
 *
 * Validates the payload (non-empty title/description, valid priority enum). When
 * `assignedTo` is provided (not null/undefined), verifies the referenced user
 * exists, throwing ValidationError naming the invalid assignee otherwise. Sets
 * `status` to 'Open' and `createdBy` to the acting user, then persists.
 *
 * Requirements: R1.1, R1.2, R1.3, R1.4, R1.5, R3.3.
 *
 * @param {{ title: string, description: string, priority: string, assignedTo?: number|null }} input
 * @param {number} actingUserId - the current user (from X-User-Id), used as createdBy
 * @returns {Promise<object>} the created ticket
 * @throws {ValidationError} on invalid input or a non-existent assignee
 */
async function create({ title, description, priority, assignedTo } = {}, actingUserId) {
  validateTicketCreate({ title, description, priority });

  if (assignedTo !== undefined && assignedTo !== null) {
    const assigneeExists = await userData.exists(assignedTo);
    if (!assigneeExists) {
      throw new ValidationError(`assignedTo references a non-existent user: ${assignedTo}`);
    }
  }

  return ticketData.insert({
    title,
    description,
    priority,
    assignedTo: assignedTo ?? null,
    createdBy: actingUserId,
    status: 'Open',
  });
}

/**
 * List tickets, optionally filtered by status, priority, and keyword search.
 *
 * Requirements: R2.1, R2.3, R2.4.
 *
 * @param {{ status?: string, priority?: string, q?: string }} [filters]
 * @returns {Promise<Array<object>>} matching tickets
 */
async function list({ status, priority, q } = {}) {
  return ticketData.query({ status, priority, q });
}

/**
 * Get a single ticket by id with its comments attached.
 *
 * Requirements: R2.2, R2.5.
 *
 * @param {number} id
 * @returns {Promise<object>} the ticket with a `comments` array
 * @throws {NotFoundError} when no ticket has the given id
 */
async function getById(id) {
  const ticket = await ticketData.findById(id);
  if (!ticket) {
    throw new NotFoundError(`Ticket not found: ${id}`);
  }

  const comments = await commentData.findByTicket(id);
  return { ...ticket, comments };
}

/**
 * Update a ticket's editable fields (title, description, priority).
 *
 * Loads the ticket (NotFoundError when missing), rejects writes to a Closed
 * ticket (ConflictError), validates only the provided fields, then persists.
 * `ticketData.update` bumps `updatedAt`.
 *
 * Requirements: R5.1, R5.2, R5.3, R4.8.
 *
 * @param {number} id
 * @param {{ title?: string, description?: string, priority?: string }} [changes]
 * @returns {Promise<object>} the updated ticket
 * @throws {NotFoundError} when no ticket has the given id
 * @throws {ConflictError} when the ticket is Closed
 * @throws {ValidationError} on invalid field values
 */
async function update(id, { title, description, priority } = {}) {
  const ticket = await ticketData.findById(id);
  if (!ticket) {
    throw new NotFoundError(`Ticket not found: ${id}`);
  }

  assertNotClosed(ticket);

  validateTicketUpdate({ title, description, priority });

  const changes = {};
  if (title !== undefined) changes.title = title;
  if (description !== undefined) changes.description = description;
  if (priority !== undefined) changes.priority = priority;

  return ticketData.update(id, changes);
}

/**
 * Assign (or reassign) a ticket to a user.
 *
 * Loads the ticket (NotFoundError when missing), rejects writes to a Closed
 * ticket (ConflictError), verifies the assignee references an existing user
 * (ValidationError naming the invalid assignee), then persists. `ticketData.update`
 * bumps `updatedAt`.
 *
 * Requirements: R3.1, R3.2, R3.3, R3.4, R4.8.
 *
 * @param {number} id
 * @param {number} assignedTo - the user id to assign the ticket to
 * @returns {Promise<object>} the updated ticket
 * @throws {NotFoundError} when no ticket has the given id
 * @throws {ConflictError} when the ticket is Closed
 * @throws {ValidationError} when the assignee does not exist
 */
async function assign(id, assignedTo) {
  const ticket = await ticketData.findById(id);
  if (!ticket) {
    throw new NotFoundError(`Ticket not found: ${id}`);
  }

  assertNotClosed(ticket);

  const assigneeExists = await userData.exists(assignedTo);
  if (!assigneeExists) {
    throw new ValidationError(`assignedTo references a non-existent user: ${assignedTo}`);
  }

  return ticketData.update(id, { assignedTo });
}

/**
 * Transition a ticket to a new status, enforcing the lifecycle state machine.
 *
 * Loads the ticket (NotFoundError when missing), rejects writes to a Closed
 * ticket (ConflictError), asserts the transition is legal (ConflictError on any
 * illegal transition, including Resolved -> In_Progress), then persists.
 * `ticketData.update` bumps `updatedAt`.
 *
 * Requirements: R4.1, R4.2, R4.3, R4.4, R4.5, R4.6, R4.7, R4.8.
 *
 * @param {number} id
 * @param {string} nextStatus - the target status
 * @returns {Promise<object>} the updated ticket
 * @throws {NotFoundError} when no ticket has the given id
 * @throws {ConflictError} when the ticket is Closed or the transition is illegal
 */
async function transitionStatus(id, nextStatus) {
  const ticket = await ticketData.findById(id);
  if (!ticket) {
    throw new NotFoundError(`Ticket not found: ${id}`);
  }

  assertNotClosed(ticket);

  assertTransition(ticket.status, nextStatus);

  return ticketData.update(id, { status: nextStatus });
}

module.exports = { create, list, getById, update, assign, transitionStatus };
