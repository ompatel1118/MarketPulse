const express = require('express');
const c = require('../controllers/activityController');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();

router.post('/', c.createActivity);
router.get('/', protect, c.getActivities);

module.exports = router;
