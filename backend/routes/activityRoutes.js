const express = require('express');
const c = require('../controllers/activityController');
const { protect } = require('../middleware/authMiddleware');
const createActivityIngestionGuard = require('../middleware/activityIngestionGuard');
const router = express.Router();

const ingestionGuard = createActivityIngestionGuard();

router.post('/', ingestionGuard, c.createActivity);
router.get('/', protect, c.getActivities);

module.exports = router;
