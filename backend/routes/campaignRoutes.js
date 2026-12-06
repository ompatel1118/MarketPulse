const express = require('express');
const c = require('../controllers/campaignController');
const { protect, authorize } = require('../middleware/authMiddleware');
const router = express.Router();
const allowed = ['admin', 'marketing_manager'];

router.get('/', protect, c.getCampaigns);
router.get('/:id/preview-targets', protect, c.getPreviewTargets);
router.get('/:id/analytics', protect, c.getCampaignAnalytics);
router.get('/:id', protect, c.getCampaignById);
router.post('/', protect, authorize(...allowed), c.createCampaign);
router.post('/:id/launch', protect, authorize(...allowed), c.launchCampaign);
router.patch('/:id/accounts/:accountId', protect, authorize(...allowed), c.updateCampaignAccount);
router.put('/:id', protect, authorize(...allowed), c.updateCampaign);
router.delete('/:id', protect, authorize(...allowed), c.archiveCampaign);

module.exports = router;
