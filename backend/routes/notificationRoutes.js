const express = require('express');
const c = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();

router.get('/', protect, c.getNotifications);
router.patch('/read-all', protect, c.readAllNotifications);
router.put('/read-all', protect, c.readAllNotifications);
router.patch('/:id/read', protect, c.readNotification);
router.put('/:id/read', protect, c.readNotification);
router.patch('/:id/unread', protect, c.unreadNotification);
router.put('/:id/unread', protect, c.unreadNotification);
router.delete('/:id', protect, c.deleteNotification);

module.exports = router;
