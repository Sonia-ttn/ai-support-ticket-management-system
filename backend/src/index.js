'use strict';

/**
 * Application bootstrap for the Support Ticket Management System backend.
 *
 * Responsibilities:
 *   - Create the Express app.
 *   - Register the JSON body parser.
 *   - Expose an open health check (no X-User-Id required).
 *   - Resolve the acting user via the `currentUser` middleware, then mount the
 *     REST API routers under `/api` (tickets, comments, users).
 *   - Register the error-handling middleware LAST.
 *   - Start the HTTP server on a configurable port (env PORT, default 3001).
 *
 * Middleware / route order (see design.md "Backend Architecture"):
 *   express.json  ->  GET /api/health (open)  ->  currentUser  ->  routers  ->  errorHandler
 */

// Load environment variables from backend/.env before anything reads them
// (e.g. the pg pool, which needs DATABASE_URL). The explicit path makes this
// work regardless of the process's current working directory.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const express = require('express');

const currentUser = require('./middleware/currentUser');
const errorHandler = require('./middleware/errorHandler');
const ticketRoutes = require('./routes/ticketRoutes');
const commentRoutes = require('./routes/commentRoutes');
const userRoutes = require('./routes/userRoutes');

const app = express();

// Parse JSON request bodies.
app.use(express.json());

// --- Health check (open) --------------------------------------------------
// Registered BEFORE currentUser so it does not require the X-User-Id header.
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// --- API routes (mounted under /api) --------------------------------------
// `currentUser` resolves X-User-Id -> req.userId (R1.3, R6.3) and applies to
// every subsequent /api route before the routers handle the request.
app.use('/api', currentUser, ticketRoutes, commentRoutes, userRoutes);

// --- Error-handling middleware (MUST be registered last) ------------------
app.use(errorHandler);

// --- Start the server -----------------------------------------------------
const PORT = process.env.PORT || 3001;

// Only listen when run directly (allows tests to import the app without
// opening a socket).
if (require.main === module) {
  app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Support Ticket Management API listening on port ${PORT}`);
  });
}

module.exports = app;
