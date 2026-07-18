'use strict';

/**
 * User routes.
 *
 * Maps the user list endpoint to `userController.list`. Routes are defined
 * relative to the app's mount point; the `/api` base path is applied when the
 * router is mounted in the app bootstrap.
 *
 * Requirements: R3.1
 */

const express = require('express');
const userController = require('../controllers/userController');

const router = express.Router();

router.get('/users', userController.list);

module.exports = router;
