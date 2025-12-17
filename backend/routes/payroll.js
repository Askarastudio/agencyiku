const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  getPayrolls,
  getPayroll,
  createPayroll,
  calculatePayroll,
  bulkCalculatePayroll,
  updatePayroll,
  deletePayroll,
  approvePayroll,
  markAsPaid,
  addAdjustment,
  getPayrollSummary,
  getPayrollsByStatus,
  getPayrollsForPeriod,
  generatePayslip,
  getTalentPayrollHistory
} = require('../controllers/payrollController');

const { protect, authorize } = require('../middleware/auth');

// Apply authentication to all routes
router.use(protect);

// Validation middleware for payroll creation
const validatePayrollCreation = [
  body('talentId')
    .isMongoId()
    .withMessage('Valid talent ID is required'),
  body('year')
    .isInt({ min: 2020, max: 2100 })
    .withMessage('Year must be between 2020 and 2100'),
  body('month')
    .isInt({ min: 1, max: 12 })
    .withMessage('Month must be between 1 and 12'),
  body('components.baseSalary')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Base salary must be a positive number'),
  body('components.diamondCommission')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Diamond commission must be a positive number'),
  body('components.affiliateCommission')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Affiliate commission must be a positive number'),
  body('components.bonus')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Bonus must be a positive number'),
  body('components.overtime')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Overtime must be a positive number'),
  body('components.deductions.tax')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Tax deduction must be a positive number'),
  body('components.deductions.bpjs')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('BPJS deduction must be a positive number'),
  body('components.deductions.other')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Other deductions must be a positive number')
];

// Validation middleware for payroll calculation
const validatePayrollCalculation = [
  body('talentId')
    .isMongoId()
    .withMessage('Valid talent ID is required'),
  body('year')
    .isInt({ min: 2020, max: 2100 })
    .withMessage('Year must be between 2020 and 2100'),
  body('month')
    .isInt({ min: 1, max: 12 })
    .withMessage('Month must be between 1 and 12')
];

// Validation middleware for bulk calculation
const validateBulkCalculation = [
  body('year')
    .isInt({ min: 2020, max: 2100 })
    .withMessage('Year must be between 2020 and 2100'),
  body('month')
    .isInt({ min: 1, max: 12 })
    .withMessage('Month must be between 1 and 12')
];

// Validation middleware for payroll update
const validatePayrollUpdate = [
  body('components.baseSalary')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Base salary must be a positive number'),
  body('components.diamondCommission')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Diamond commission must be a positive number'),
  body('components.affiliateCommission')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Affiliate commission must be a positive number'),
  body('components.bonus')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Bonus must be a positive number'),
  body('components.overtime')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Overtime must be a positive number'),
  body('components.deductions.tax')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Tax deduction must be a positive number'),
  body('components.deductions.bpjs')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('BPJS deduction must be a positive number'),
  body('components.deductions.other')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Other deductions must be a positive number'),
  body('workingHours')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Working hours must be a positive number'),
  body('overtimeHours')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Overtime hours must be a positive number'),
  body('hourlyRate')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Hourly rate must be a positive number'),
  body('overtimeRate')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Overtime rate must be a positive number')
];

// Validation middleware for adjustments
const validateAdjustment = [
  body('type')
    .isIn(['bonus', 'deduction', 'correction'])
    .withMessage('Type must be bonus, deduction, or correction'),
  body('amount')
    .isFloat({ min: 0 })
    .withMessage('Amount must be a positive number'),
  body('description')
    .isLength({ min: 1, max: 500 })
    .withMessage('Description is required and must not exceed 500 characters')
];

// Routes

// GET /api/payroll - Get all payrolls with filtering and pagination
router.get('/', getPayrolls);

// GET /api/payroll/summary/:year/:month - Get payroll summary for period
router.get('/summary/:year/:month', getPayrollSummary);

// GET /api/payroll/status/:status - Get payrolls by status
router.get('/status/:status', getPayrollsByStatus);

// GET /api/payroll/period/:year/:month - Get payrolls for specific period
router.get('/period/:year/:month', getPayrollsForPeriod);

// GET /api/payroll/talent/:talentId/history - Get talent payroll history
router.get('/talent/:talentId/history', getTalentPayrollHistory);

// POST /api/payroll/calculate - Calculate payroll for talent and period
router.post('/calculate', validatePayrollCalculation, calculatePayroll);

// POST /api/payroll/bulk-calculate - Bulk calculate payrolls for all active talents
router.post('/bulk-calculate', authorize('admin', 'hr', 'manager'), validateBulkCalculation, bulkCalculatePayroll);

// POST /api/payroll - Create new payroll manually
router.post('/', authorize('admin', 'hr'), validatePayrollCreation, createPayroll);

// GET /api/payroll/:id - Get single payroll
router.get('/:id', getPayroll);

// PUT /api/payroll/:id - Update payroll
router.put('/:id', authorize('admin', 'hr'), validatePayrollUpdate, updatePayroll);

// DELETE /api/payroll/:id - Delete payroll
router.delete('/:id', authorize('admin', 'hr'), deletePayroll);

// POST /api/payroll/:id/approve - Approve payroll
router.post('/:id/approve', authorize('admin', 'hr', 'manager'), approvePayroll);

// POST /api/payroll/:id/pay - Mark payroll as paid
router.post('/:id/pay', authorize('admin', 'finance'), markAsPaid);

// POST /api/payroll/:id/adjustments - Add adjustment to payroll
router.post('/:id/adjustments', authorize('admin', 'hr'), validateAdjustment, addAdjustment);

// GET /api/payroll/:id/payslip - Generate payslip
router.get('/:id/payslip', generatePayslip);

module.exports = router;