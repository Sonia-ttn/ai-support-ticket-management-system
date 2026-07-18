'use strict';

/**
 * Ticket routes.
 *
 * Maps HTTP method + path to ticketController handlers. Paths are defined
 * relative to the `/api` base path applied at mount time (see index.js / task
 * 7.4). Comment routes for `/tickets/:id/comments` are handled separately in
 * commentRoutes (task 7.3) and are intentionally not registered here.
 *
 * Routes:
 *   POST   /tickets              -> create
 *   GET    /tickets              -> list
 *   GET    /tickets/:id          -> getById
 *   PATCH  /tickets/:id          -> update
 *   PATCH  /tickets/:id/assignee -> assign
 *   PATCH  /tickets/:id/status   -> transition
 *
 * Requirements: R1.1, R2.1, R2.2, R2.3, R2.4, R2.5, R3.1, R3.3, R3.4,
 *               R4.1, R4.2, R4.3, R4.4, R4.5, R4.6, R4.7, R4.8, R5.1.
 */

const express = require('express');
const ticketController = require('../controllers/ticketController');

const router = express.Router();

router.post('/tickets', ticketController.create);
router.get('/tickets', ticketController.list);
router.get('/tickets/:id', ticketController.getById);
router.patch('/tickets/:id', ticketController.update);
router.patch('/tickets/:id/assignee', ticketController.assign);
router.patch('/tickets/:id/status', ticketController.transition);

module.exports = router;
