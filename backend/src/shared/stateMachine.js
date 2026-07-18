'use strict';

/**
 * Ticket lifecycle state machine.
 *
 * The lifecycle is the central domain rule. It is implemented as a single
 * allowed-transitions map that is the source of truth for transition legality
 * (R4.1–R4.7) and terminal, read-only enforcement on Closed tickets (R4.8, VR8).
 */

const { ConflictError } = require('./errors');

/**
 * Allowed status transitions. Any (from -> to) pair not listed here is invalid,
 * including Resolved -> In_Progress. Terminal states map to an empty list.
 */
const ALLOWED_TRANSITIONS = {
  Open: ['In_Progress', 'Cancelled'],
  In_Progress: ['Resolved', 'Cancelled'],
  Resolved: ['Closed'],
  Closed: [],
  Cancelled: [],
};

/**
 * States from which no further transitions are permitted.
 */
const TERMINAL_STATES = ['Closed', 'Cancelled'];

/**
 * Returns whether transitioning from `from` to `to` is permitted.
 * @param {string} from - current status
 * @param {string} to - target status
 * @returns {boolean}
 */
function canTransition(from, to) {
  return (ALLOWED_TRANSITIONS[from] || []).includes(to);
}

/**
 * Asserts that a transition from `from` to `to` is legal.
 * Throws ConflictError (-> HTTP 409) when the transition is not permitted.
 * @param {string} from - current status
 * @param {string} to - target status
 */
function assertTransition(from, to) {
  if (!canTransition(from, to)) {
    throw new ConflictError(`Invalid status transition: ${from} -> ${to}`);
  }
}

/**
 * Guard that rejects any write (edit, assign, comment, transition) against a
 * Closed ticket. Throws ConflictError (-> HTTP 409) when the ticket is Closed.
 * @param {{ status: string }} ticket
 */
function assertNotClosed(ticket) {
  if (ticket && ticket.status === 'Closed') {
    throw new ConflictError('Ticket is closed and cannot be modified');
  }
}

module.exports = {
  ALLOWED_TRANSITIONS,
  TERMINAL_STATES,
  canTransition,
  assertTransition,
  assertNotClosed,
};
