const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  getSHUs,
  getSHU,
  createSHU,
  calculateSHU,
  updateSHU,
  deleteSHU,
  approveSHU,
  distributeSHU,
  recalculateSHU,
  getSHUSummary,
  getSHUByPeriod,
  getTalentSHUHistory,
  getSHUProjection,
  getSHUReport
} = require('../controllers/shuController');

const { protect, authorize } = require('../middleware/auth');

// Apply authentication to all routes
router.use(protect);

// Validation middleware for SHU creation
const validateSHUCreation = [
  body('period.type')
    .isIn(['monthly', 'yearly'])
    .withMessage('Period type must be monthly or yearly'),
  body('period.year')
    .isInt({ min: 2020, max: 2100 })
    .withMessage('Year must be between 2020 and 2100'),
  body('period.month')
    .optional()
    .isInt({ min: 1, max: 12 })
    .withMessage('Month must be between 1 and 12'),
  body('totalRevenue')
    .isFloat({ min: 0 })
    .withMessage('Total revenue must be a positive number'),
  body('totalExpense')
    .isFloat({ min: 0 })
    .withMessage('Total expense must be a positive number'),
  body('distributionRate')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Distribution rate must be between 0 and 1'),
  body('distributions')
    .optional()
    .isArray()
    .withMessage('Distributions must be an array'),
  body('distributions.*.talentId')
    .optional()
    .isMongoId()
    .withMessage('Valid talent ID is required for each distribution'),
  body('distributions.*.performanceScore')
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage('Performance score must be between 0 and 100'),
  body('distributions.*.percentage')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Distribution percentage must be between 0 and 1'),
  body('distributions.*.amount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Distribution amount must be a positive number'),
  body('notes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters')
];

// Validation middleware for SHU calculation
const validateSHUCalculation = [
  body('periodType')
    .isIn(['monthly', 'yearly'])
    .withMessage('Period type must be monthly or yearly'),
  body('year')
    .isInt({ min: 2020, max: 2100 })
    .withMessage('Year must be between 2020 and 2100'),
  body('month')
    .optional()
    .isInt({ min: 1, max: 12 })
    .withMessage('Month must be between 1 and 12'),
  body('distributionRate')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Distribution rate must be between 0 and 1')
];

// Validation middleware for SHU update
const validateSHUUpdate = [
  body('totalRevenue')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Total revenue must be a positive number'),
  body('totalExpense')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Total expense must be a positive number'),
  body('distributionRate')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Distribution rate must be between 0 and 1'),
  body('distributions')
    .optional()
    .isArray()
    .withMessage('Distributions must be an array'),
  body('distributions.*.talentId')
    .optional()
    .isMongoId()
    .withMessage('Valid talent ID is required for each distribution'),
  body('distributions.*.performanceScore')
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage('Performance score must be between 0 and 100'),
  body('distributions.*.percentage')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Distribution percentage must be between 0 and 1'),
  body('distributions.*.amount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Distribution amount must be a positive number'),
  body('notes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters')
];

// Routes

// GET /api/shu - Get all SHU records with filtering and pagination
router.get('/', getSHUs);

// GET /api/shu/summary/:year - Get SHU summary for year
router.get('/summary/:year', getSHUSummary);

// GET /api/shu/period/:year/:month? - Get SHU records by period
router.get('/period/:year/:month?', getSHUByPeriod);

// GET /api/shu/talent/:talentId/history - Get talent SHU history
router.get('/talent/:talentId/history', getTalentSHUHistory);

// GET /api/shu/projection/:year/:month? - Get SHU projection for period
router.get('/projection/:year/:month?', getSHUProjection);

// POST /api/shu/calculate - Calculate SHU for period
router.post('/calculate', authorize('admin', 'finance', 'manager'), validateSHUCalculation, calculateSHU);

// POST /api/shu - Create new SHU record manually
router.post('/', authorize('admin', 'finance'), validateSHUCreation, createSHU);

// GET /api/shu/:id - Get single SHU record
router.get('/:id', getSHU);

// PUT /api/shu/:id - Update SHU record
router.put('/:id', authorize('admin', 'finance'), validateSHUUpdate, updateSHU);

// DELETE /api/shu/:id - Delete SHU record
router.delete('/:id', authorize('admin', 'finance'), deleteSHU);

// POST /api/shu/:id/approve - Approve SHU
router.post('/:id/approve', authorize('admin', 'finance', 'manager'), approveSHU);

// POST /api/shu/:id/distribute - Distribute SHU
router.post('/:id/distribute', authorize('admin', 'finance'), distributeSHU);

// POST /api/shu/:id/recalculate - Recalculate SHU distributions
router.post('/:id/recalculate', authorize('admin', 'finance'), recalculateSHU);

// GET /api/shu/:id/report - Get detailed SHU report
router.get('/:id/report', getSHUReport);

module.exports = router;