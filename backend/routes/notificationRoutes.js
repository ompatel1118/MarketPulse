const express = require('express');
const c = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();

router.get('/', protect, c.getNotifications);
router.put('/read-all', protect, c.readAllNotifications);
router.put('/:id/read', protect, c.readNotification);

module.exports = router;
