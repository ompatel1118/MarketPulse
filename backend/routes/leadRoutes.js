const express = require('express');
const c = require('../controllers/leadController');
const { protect, authorize } = require('../middleware/authMiddleware');
const router = express.Router();

router.get('/', protect, c.getLeads);
router.get('/:id', protect, c.getLeadById);
router.post('/', protect, authorize('admin', 'sales_manager', 'sales_rep'), c.createLead);
router.put('/:id', protect, authorize('admin', 'sales_manager', 'sales_rep'), c.updateLead);
router.post('/:id/notes', protect, authorize('admin', 'sales_manager', 'sales_rep'), c.addLeadNote);
router.patch('/:id/status', protect, authorize('admin', 'sales_manager', 'sales_rep'), c.updateLeadStatus);
router.delete('/:id', protect, authorize('admin', 'sales_manager'), c.deleteLead);

module.exports = router;
