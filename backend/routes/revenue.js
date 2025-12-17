const express = require('express');
const router = express.Router();
const {
  recordDiamondGift,
  recordAffiliateSale,
  getTalentRevenueSummary,
  getDiamondGiftStats,
  getAffiliateSaleStats,
  getRevenueTrends,
  getRevenueReport
} = require('../controllers/revenueController');

const { protect, authorize } = require('../middleware/auth');

// Apply authentication to all routes
router.use(protect);

// Diamond gift routes
router.post('/diamond-gift', authorize('admin', 'finance', 'manager'), recordDiamondGift);
router.get('/diamond-gifts/stats', authorize('admin', 'finance', 'manager'), getDiamondGiftStats);

// Affiliate sale routes
router.post('/affiliate-sale', authorize('admin', 'finance', 'manager'), recordAffiliateSale);
router.get('/affiliate-sales/stats', authorize('admin', 'finance', 'manager'), getAffiliateSaleStats);

// Revenue reporting routes
router.get('/talent/:talentId/summary', authorize('admin', 'finance', 'manager'), getTalentRevenueSummary);
router.get('/trends', authorize('admin', 'finance', 'manager'), getRevenueTrends);
router.get('/report', authorize('admin', 'finance', 'manager'), getRevenueReport);

module.exports = router;