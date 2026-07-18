'use strict';

/**
 * Typed application errors thrown by services and mapped to HTTP responses by
 * the errorHandler middleware. Each carries a machine-readable `code` and a
 * human-readable `message`, plus an `httpStatus` so the error handler can map
 * generically to the `{ error: { code, message } }` response shape.
 */

/**
 * Invalid input: missing/empty required field, invalid enum value, malformed
 * X-User-Id, or a bad assignee value. Maps to HTTP 400.
 */
class ValidationError extends Error {
  constructor(message, code = 'VALIDATION_ERROR') {
    super(message);
    this.name = 'ValidationError';
    this.code = code;
    this.httpStatus = 400;
    this.statusCode = 400;
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ValidationError);
    }
  }
}

/**
 * A referenced resource does not exist: ticket not found, or a comment
 * references a non-existent ticket. Maps to HTTP 404.
 */
class NotFoundError extends Error {
  constructor(message, code = 'NOT_FOUND') {
    super(message);
    this.name = 'NotFoundError';
    this.code = code;
    this.httpStatus = 404;
    this.statusCode = 404;
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, NotFoundError);
    }
  }
}

/**
 * A state conflict: an illegal status transition, or any write to a Closed
 * ticket (edit/assign/comment/transition). Maps to HTTP 409.
 */
class ConflictError extends Error {
  constructor(message, code = 'CONFLICT') {
    super(message);
    this.name = 'ConflictError';
    this.code = code;
    this.httpStatus = 409;
    this.statusCode = 409;
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ConflictError);
    }
  }
}

module.exports = { ValidationError, NotFoundError, ConflictError };
