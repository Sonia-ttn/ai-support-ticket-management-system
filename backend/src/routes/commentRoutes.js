'use strict';

/**
 * Comment routes.
 *
 * Maps comment-related HTTP method + path pairs to `commentController`
 * functions. Routes are defined relative to the app's mount point; the `/api`
 * base path is applied when the router is mounted in the app bootstrap.
 *
 * Requirements: R6.1, R7.1
 */

const express = require('express');
const commentController = require('../controllers/commentController');

const router = express.Router();

router.post('/tickets/:id/comments', commentController.create);
router.get('/tickets/:id/comments', commentController.list);

module.exports = router;
