'use strict';

/**
 * currentUser middleware.
 *
 * Resolves the acting user's identity from the `X-User-Id` request header into
 * `req.userId` (as a Number). With authentication out of scope, this header is
 * the sole carrier of the current user, used downstream for `createdBy` on
 * tickets (R1.3) and comments (R6.3).
 *
 * Validation (header shape only — R1.6, R6.5):
 *   - Absent header            -> ValidationError ('X-User-Id header is required')
 *   - Not a positive integer   -> ValidationError ('X-User-Id must be a numeric user id')
 *
 * On failure it delegates to `next(err)` so the errorHandler middleware formats
 * the `{ error: { code, message } }` response and sets the 400 status. It does
 * not craft any JSON itself.
 */

const { ValidationError } = require('../shared/errors');

module.exports = function currentUser(req, res, next) {
  const raw = req.get('X-User-Id');

  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return next(new ValidationError('X-User-Id header is required'));
  }

  const value = String(raw).trim();

  // Accept only a positive integer (e.g. "1", "42"); reject "1.5", "abc",
  // "-3", "0", "1e3", " 1 " with embedded junk, etc.
  if (!/^\d+$/.test(value)) {
    return next(new ValidationError('X-User-Id must be a numeric user id'));
  }

  const userId = Number(value);

  if (!Number.isInteger(userId) || userId <= 0) {
    return next(new ValidationError('X-User-Id must be a numeric user id'));
  }

  req.userId = userId;
  return next();
};
