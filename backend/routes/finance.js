const express = require('express');
const {
  getTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getBalance,
  getAllBalances,
  getPendingApprovals,
  approveTransaction,
  rejectTransaction,
  completeTransaction,
  getFinancialReport,
  getTalentRevenue,
  createBankTransfer,
  getBankReconciliation
} = require('../controllers/financeController');

const { protect, authorize } = require('../middleware/auth');
const {
  validateCreateTransaction,
  validateUpdateTransaction,
  validateBankTransfer
} = require('../middleware/validation');

const router = express.Router();

// All routes are protected and require authentication
router.use(protect);

// Balance and reporting routes (should be before /:id to avoid conflicts)
router.get('/balances', authorize('admin', 'finance', 'manager'), getAllBalances);
router.get('/balance/:category', authorize('admin', 'finance', 'manager'), getBalance);
router.get('/report', authorize('admin', 'finance', 'manager'), getFinancialReport);
router.get('/approvals', authorize('admin', 'finance'), getPendingApprovals);

// Bank-specific routes
router.post('/bank-transfer', authorize('admin', 'finance'), validateBankTransfer, createBankTransfer);
router.get('/reconciliation/:bankAccount', authorize('admin', 'finance'), getBankReconciliation);

// Talent revenue routes
router.get('/talent/:talentId/revenue', authorize('admin', 'finance', 'manager'), getTalentRevenue);

// Transaction approval routes
router.post('/transactions/:id/approve', authorize('admin', 'finance'), approveTransaction);
router.post('/transactions/:id/reject', authorize('admin', 'finance'), rejectTransaction);
router.post('/transactions/:id/complete', authorize('admin', 'finance'), completeTransaction);

// Main transaction CRUD routes
router.route('/transactions')
  .get(authorize('admin', 'finance', 'manager'), getTransactions)
  .post(authorize('admin', 'finance'), validateCreateTransaction, createTransaction);

router.route('/transactions/:id')
  .get(authorize('admin', 'finance', 'manager'), getTransaction)
  .put(authorize('admin', 'finance'), validateUpdateTransaction, updateTransaction)
  .delete(authorize('admin', 'finance'), deleteTransaction);

module.exports = router;