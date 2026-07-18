'use strict';

/**
 * Ticket controller.
 *
 * Controllers translate an HTTP request into service arguments and shape the
 * service result into a JSON response. They hold NO business logic: validation,
 * state-machine rules, and referential checks all live in ticketService. Errors
 * thrown by the service are forwarded to the error-handling middleware via
 * `next(err)` (through the asyncHandler wrapper), which maps typed errors to
 * status codes.
 *
 * Requirements: R1.1, R2.1, R2.2, R2.3, R2.4, R2.5, R3.1, R3.3, R3.4,
 *               R4.1, R4.2, R4.3, R4.4, R4.5, R4.6, R4.7, R4.8, R5.1.
 */

const ticketService = require('../services/ticketService');

/**
 * Wrap an async route handler so any rejected promise is forwarded to
 * Express's error-handling middleware via `next(err)`.
 *
 * @param {Function} handler async (req, res, next) => Promise<void>
 * @returns {Function} an Express handler that catches async errors
 */
function asyncHandler(handler) {
  return function wrapped(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

/**
 * POST /tickets — create a ticket.
 * Body: { title, description, priority, assignedTo? }. `createdBy` comes from
 * req.userId (X-User-Id). Responds 201 with the created ticket.
 * Requirements: R1.1, R3.3.
 */
const create = asyncHandler(async (req, res) => {
  const { title, description, priority, assignedTo } = req.body || {};
  const ticket = await ticketService.create(
    { title, description, priority, assignedTo },
    req.userId
  );
  res.status(201).json(ticket);
});

/**
 * GET /tickets — list tickets, optionally filtered by status/priority/keyword.
 * Query: { status?, priority?, q? }. Responds 200 with the array of tickets.
 * Requirements: R2.1, R2.3, R2.4.
 */
const list = asyncHandler(async (req, res) => {
  const { status, priority, q } = req.query || {};
  const tickets = await ticketService.list({ status, priority, q });
  res.status(200).json(tickets);
});

/**
 * GET /tickets/:id — get a single ticket with its comments.
 * Responds 200 with the ticket (including a `comments` array).
 * Requirements: R2.2, R2.5.
 */
const getById = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const ticket = await ticketService.getById(id);
  res.status(200).json(ticket);
});

/**
 * PATCH /tickets/:id — edit title/description/priority.
 * Body: { title?, description?, priority? }. Responds 200 with the updated ticket.
 * Requirements: R5.1, R4.8.
 */
const update = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { title, description, priority } = req.body || {};
  const ticket = await ticketService.update(id, { title, description, priority });
  res.status(200).json(ticket);
});

/**
 * PATCH /tickets/:id/assignee — assign or reassign the ticket to a user.
 * Body: { assignedTo }. Responds 200 with the updated ticket.
 * Requirements: R3.1, R3.3, R3.4.
 */
const assign = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { assignedTo } = req.body || {};
  const ticket = await ticketService.assign(id, assignedTo);
  res.status(200).json(ticket);
});

/**
 * PATCH /tickets/:id/status — transition the ticket to a new status.
 * Body: { status }. Responds 200 with the updated ticket.
 * Requirements: R4.1, R4.2, R4.3, R4.4, R4.5, R4.6, R4.7, R4.8.
 */
const transition = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  const ticket = await ticketService.transitionStatus(id, status);
  res.status(200).json(ticket);
});

module.exports = { create, list, getById, update, assign, transition };
