const express = require('express');
const c = require('../controllers/userController');
const { protect, authorize } = require('../middleware/authMiddleware');
const router = express.Router();

router.get('/', protect, authorize('admin'), c.getUsers);
router.post('/', protect, authorize('admin'), c.createUser);
router.put('/:id', protect, authorize('admin'), c.updateUser);

module.exports = router;
