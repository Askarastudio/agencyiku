const express = require('express');
const router = express.Router();
const {
  getTalentRankings,
  getTalentPerformance,
  getGroupPerformance,
  compareTalentPerformance,
  getTalentPerformanceTrends,
  generatePerformanceReport,
  getRealtimePerformance,
  getPerformanceInsights
} = require('../controllers/analyticsController');

const { protect, authorize } = require('../middleware/auth');

// Apply authentication middleware to all routes
router.use(protect);

/**
 * @route   GET /api/analytics/rankings
 * @desc    Get talent rankings for a specific period
 * @access  Private (Admin, Manager, HR)
 * @query   startDate, endDate, type (optional: 'all', 'individual', 'group')
 */
router.get('/rankings', authorize('admin', 'manager', 'hr'), getTalentRankings);

/**
 * @route   GET /api/analytics/talent/:id/performance
 * @desc    Get individual talent performance details
 * @access  Private (Admin, Manager, HR)
 * @query   startDate, endDate
 */
router.get('/talent/:id/performance', authorize('admin', 'manager', 'hr'), getTalentPerformance);

/**
 * @route   GET /api/analytics/group/:id/performance
 * @desc    Get group performance details
 * @access  Private (Admin, Manager, HR)
 * @query   startDate, endDate
 */
router.get('/group/:id/performance', authorize('admin', 'manager', 'hr'), getGroupPerformance);

/**
 * @route   POST /api/analytics/compare
 * @desc    Compare performance between multiple talents
 * @access  Private (Admin, Manager, HR)
 * @body    talentIds (array), startDate, endDate
 */
router.post('/compare', authorize('admin', 'manager', 'hr'), compareTalentPerformance);

/**
 * @route   GET /api/analytics/talent/:id/trends
 * @desc    Get performance trends for a talent over multiple periods
 * @access  Private (Admin, Manager, HR)
 * @query   periods (JSON array of {startDate, endDate} objects)
 */
router.get('/talent/:id/trends', authorize('admin', 'manager', 'hr'), getTalentPerformanceTrends);

/**
 * @route   GET /api/analytics/report
 * @desc    Generate comprehensive performance report
 * @access  Private (Admin, Manager)
 * @query   startDate, endDate, includeIndividual (optional), includeGroup (optional)
 */
router.get('/report', authorize('admin', 'manager'), generatePerformanceReport);

/**
 * @route   GET /api/analytics/realtime
 * @desc    Get real-time performance updates (current month)
 * @access  Private (Admin, Manager, HR)
 */
router.get('/realtime', authorize('admin', 'manager', 'hr'), getRealtimePerformance);

/**
 * @route   GET /api/analytics/insights
 * @desc    Get performance statistics and insights
 * @access  Private (Admin, Manager)
 * @query   startDate, endDate
 */
router.get('/insights', authorize('admin', 'manager'), getPerformanceInsights);

module.exports = router;