'use strict';

/**
 * Centralized field and enum validation for tickets and comments. Services call
 * these functions before any persistence so the database never receives an
 * invalid record. Each function throws `ValidationError` (→ HTTP 400) naming the
 * offending field. Strings are trimmed before the non-empty check.
 *
 * The frontend mirrors a subset of these rules for UX only; this module is the
 * authoritative source of truth.
 */

const { ValidationError } = require('./errors');

/** Allowed ticket priorities (VR3). */
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

/** Allowed ticket statuses (VR4). */
const STATUSES = ['Open', 'In_Progress', 'Resolved', 'Closed', 'Cancelled'];

/** Length limits enforced in addition to the DB VARCHAR limits. */
const TITLE_MAX_LENGTH = 200;
const DESCRIPTION_MAX_LENGTH = 5000;
const MESSAGE_MAX_LENGTH = 5000;

/**
 * Returns the trimmed string when `value` is a string, otherwise `null`. Used to
 * distinguish "missing / wrong type" from "present but empty after trim".
 */
function trimmed(value) {
  return typeof value === 'string' ? value.trim() : null;
}

/**
 * Validates a ticket-creation payload (VR1, VR2, VR3, length limits).
 * Requirements: R1.6, R1.7, R1.8.
 *
 * @param {{ title?: unknown, description?: unknown, priority?: unknown }} input
 * @throws {ValidationError} naming the offending field
 */
function validateTicketCreate(input) {
  const data = input || {};

  const title = trimmed(data.title);
  if (title === null || title.length === 0) {
    throw new ValidationError('title is required');
  }
  if (title.length > TITLE_MAX_LENGTH) {
    throw new ValidationError(`title must be at most ${TITLE_MAX_LENGTH} characters`);
  }

  const description = trimmed(data.description);
  if (description === null || description.length === 0) {
    throw new ValidationError('description is required');
  }
  if (description.length > DESCRIPTION_MAX_LENGTH) {
    throw new ValidationError(`description must be at most ${DESCRIPTION_MAX_LENGTH} characters`);
  }

  if (data.priority === undefined || data.priority === null || !PRIORITIES.includes(data.priority)) {
    throw new ValidationError(`priority must be one of ${PRIORITIES.join(', ')}`);
  }
}

/**
 * Validates a partial ticket-update payload (VR1, VR2, VR3, length limits).
 * Only the fields that are present are validated. Requirements: R5.2, R5.3, R1.8.
 *
 * @param {{ title?: unknown, description?: unknown, priority?: unknown }} input
 * @throws {ValidationError} naming the offending field
 */
function validateTicketUpdate(input) {
  const data = input || {};

  if (data.title !== undefined) {
    const title = trimmed(data.title);
    if (title === null || title.length === 0) {
      throw new ValidationError('title must not be empty');
    }
    if (title.length > TITLE_MAX_LENGTH) {
      throw new ValidationError(`title must be at most ${TITLE_MAX_LENGTH} characters`);
    }
  }

  if (data.description !== undefined) {
    const description = trimmed(data.description);
    if (description === null || description.length === 0) {
      throw new ValidationError('description must not be empty');
    }
    if (description.length > DESCRIPTION_MAX_LENGTH) {
      throw new ValidationError(`description must be at most ${DESCRIPTION_MAX_LENGTH} characters`);
    }
  }

  if (data.priority !== undefined) {
    if (data.priority === null || !PRIORITIES.includes(data.priority)) {
      throw new ValidationError(`priority must be one of ${PRIORITIES.join(', ')}`);
    }
  }
}

/**
 * Validates a comment payload (VR5, length limit). Requirements: R6.5.
 *
 * @param {{ message?: unknown }} input
 * @throws {ValidationError} naming the offending field
 */
function validateComment(input) {
  const data = input || {};

  const message = trimmed(data.message);
  if (message === null || message.length === 0) {
    throw new ValidationError('message is required');
  }
  if (message.length > MESSAGE_MAX_LENGTH) {
    throw new ValidationError(`message must be at most ${MESSAGE_MAX_LENGTH} characters`);
  }
}

module.exports = {
  PRIORITIES,
  STATUSES,
  TITLE_MAX_LENGTH,
  DESCRIPTION_MAX_LENGTH,
  MESSAGE_MAX_LENGTH,
  validateTicketCreate,
  validateTicketUpdate,
  validateComment,
};
