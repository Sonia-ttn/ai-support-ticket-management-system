'use strict';

/**
 * Comment controller.
 *
 * Translates HTTP requests into `commentService` calls and service results into
 * JSON responses. No business logic lives here — validation, closed-ticket
 * rejection, and ticket-existence checks are enforced by the service. Any thrown
 * error is forwarded to the error-handling middleware via `next(err)`.
 *
 * Requirements: R6.1, R6.5, R6.6, R7.1, R8.4
 */

const commentService = require('../services/commentService');

/**
 * POST /tickets/:id/comments — add a comment to a ticket.
 *
 * Responds `201` with the created comment. Rejects (via the service) when the
 * ticket does not exist (404), is Closed (409), or the message is empty (400).
 */
async function create(req, res, next) {
  try {
    const ticketId = Number(req.params.id);
    const { message } = req.body || {};
    const comment = await commentService.create(
      ticketId,
      { message },
      req.userId
    );
    res.status(201).json(comment);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /tickets/:id/comments — list a ticket's comments in ascending order.
 *
 * Responds `200` with the array of comments.
 */
async function list(req, res, next) {
  try {
    const ticketId = Number(req.params.id);
    const comments = await commentService.listForTicket(ticketId);
    res.status(200).json(comments);
  } catch (err) {
    next(err);
  }
}

module.exports = { create, list };
