const express = require('express');
const c = require('../controllers/analyticsController');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();

router.get('/dashboard', protect, c.dashboard);

module.exports = router;
