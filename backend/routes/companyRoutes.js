const express = require('express');
const {
  createCompany,
  getCompanies,
  getCompanyById,
  updateCompany,
  archiveCompany
} = require('../controllers/companyController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', protect, authorize('admin', 'sales_manager', 'sales_rep', 'marketing_manager'), getCompanies);
router.get('/:id', protect, authorize('admin', 'sales_manager', 'sales_rep', 'marketing_manager'), getCompanyById);
router.post('/', protect, authorize('admin', 'sales_manager'), createCompany);
router.put('/:id', protect, authorize('admin', 'sales_manager'), updateCompany);
router.delete('/:id', protect, authorize('admin'), archiveCompany);

module.exports = router;
