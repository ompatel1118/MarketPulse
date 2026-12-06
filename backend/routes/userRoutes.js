const express = require('express');
const c = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');
const router = express.Router();

router.get('/assignable', protect, c.getAssignableUsers);
router.get('/me/settings', protect, c.getMySettings);
router.put('/me/settings', protect, c.updateMySettings);
router.get('/', protect, authorize('admin'), c.getUsers);
router.post('/', protect, authorize('admin'), c.createUser);
router.put('/:id', protect, authorize('admin'), c.updateUser);

module.exports = router;
