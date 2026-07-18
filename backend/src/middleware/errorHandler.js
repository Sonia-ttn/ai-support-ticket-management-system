'use strict';

/**
 * Error-handling middleware (registered LAST in the Express app).
 *
 * Converts thrown application errors into a consistent JSON response shape:
 *
 *   { "error": { "code": "<CODE>", "message": "<message>" } }
 *
 * Mapping (see design.md "Error Handling"):
 *   - ValidationError -> 400  (R1.6, R1.7, R1.8, R2.5?, R3.3, R6.5)
 *   - NotFoundError   -> 404  (R2.5, R8.4)
 *   - ConflictError   -> 409  (R4.6, R4.7, R4.8, R6.6)
 *   - anything else   -> 500  (generic INTERNAL_ERROR; no internal details leaked)
 *
 * Known typed errors carry their own `code`, `message`, and `httpStatus`
 * (see shared/errors.js). Unknown/uncaught errors are logged server-side via
 * console.error and reported to the client with a generic code and message so
 * no stack traces or internal details are exposed.
 */

const {
  ValidationError,
  NotFoundError,
  ConflictError,
} = require('../shared/errors');

// eslint-disable-next-line no-unused-vars
module.exports = function errorHandler(err, req, res, next) {
  const isKnown =
    err instanceof ValidationError ||
    err instanceof NotFoundError ||
    err instanceof ConflictError;

  if (isKnown) {
    const status = err.httpStatus || err.statusCode || 400;
    return res.status(status).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
  }

  // Unexpected / unhandled error: log the real cause server-side, respond with
  // a generic 500 that reveals nothing internal.
  // eslint-disable-next-line no-console
  console.error('Unhandled error:', err);

  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred.',
    },
  });
};
