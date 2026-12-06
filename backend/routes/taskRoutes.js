const express = require('express');
const c = require('../controllers/taskController');
const { protect, authorize } = require('../middleware/authMiddleware');
const router = express.Router();

router.get('/', protect, c.getTasks);
router.get('/:id', protect, c.getTaskById);
router.post('/', protect, authorize('admin', 'sales_manager', 'sales_rep', 'marketing_manager'), c.createTask);
router.put('/:id', protect, authorize('admin', 'sales_manager', 'sales_rep', 'marketing_manager'), c.updateTask);
router.patch('/:id/complete', protect, authorize('admin', 'sales_manager', 'sales_rep', 'marketing_manager'), c.completeTask);
router.delete('/:id', protect, authorize('admin', 'sales_manager', 'marketing_manager'), c.deleteTask);

module.exports = router;
