'use strict';

/**
 * User controller.
 *
 * Exposes the read-only list of seeded users for the assignee dropdown. Users
 * are managed outside this application (no user CRUD), so the controller reads
 * directly from the data-access layer. Errors are forwarded to the
 * error-handling middleware via `next(err)`.
 *
 * Requirements: R3.1
 */

const userData = require('../data/userData');

/**
 * GET /users — list all seeded users.
 *
 * Responds `200` with the array of users.
 */
async function list(req, res, next) {
  try {
    const users = await userData.list();
    res.status(200).json(users);
  } catch (err) {
    next(err);
  }
}

module.exports = { list };
