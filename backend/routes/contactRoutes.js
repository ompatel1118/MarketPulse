const express = require('express');
const c = require('../controllers/contactController');
const { protect, authorize } = require('../middleware/authMiddleware');
const router = express.Router();
const editors = ['admin', 'sales_manager', 'sales_rep'];

router.get('/', protect, c.getContacts);
router.get('/:id', protect, c.getContactById);
router.post('/', protect, authorize(...editors), c.createContact);
router.put('/:id', protect, authorize(...editors), c.updateContact);
router.delete('/:id', protect, authorize(...editors), c.deleteContact);

module.exports = router;
