/**
 * Report Routes
 * Handles routing for comprehensive reporting system
 */

const express = require('express');
const router = express.Router();
const { authorize } = require('../middleware/auth');

const {
  getFinancialReport,
  getAttendancePayrollReport,
  getPerformanceRevenueReport,
  getDashboardReport,
  getSHUReport,
  getReportTypes
} = require('../controllers/reportController');

// GET /api/reports/types - Get available report types
router.get('/types', authorize('admin', 'finance', 'hr', 'manager'), getReportTypes);

// GET /api/reports/financial - Generate financial report
router.get('/financial', authorize('admin', 'finance', 'manager'), getFinancialReport);

// GET /api/reports/attendance-payroll - Generate attendance and payroll report
router.get('/attendance-payroll', authorize('admin', 'hr', 'manager'), getAttendancePayrollReport);

// GET /api/reports/performance-revenue - Generate performance and revenue report
router.get('/performance-revenue', authorize('admin', 'manager'), getPerformanceRevenueReport);

// GET /api/reports/dashboard - Generate comprehensive dashboard report
router.get('/dashboard', authorize('admin', 'manager'), getDashboardReport);

// GET /api/reports/shu/:shuId - Generate SHU report
router.get('/shu/:shuId', authorize('admin', 'finance', 'manager'), getSHUReport);

module.exports = router;