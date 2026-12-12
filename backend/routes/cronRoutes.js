const express = require('express');
const { runDueTaskCheck } = require('../controllers/cronController');
const authorizeCron = require('../middleware/cronAuthorization');

const router = express.Router();

router.get('/task-due-check', authorizeCron, runDueTaskCheck);

module.exports = router;
