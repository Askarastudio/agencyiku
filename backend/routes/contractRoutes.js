const express = require('express');
const {
  getContracts,
  getContract,
  createContract,
  updateContract,
  deleteContract,
  renewContract,
  terminateContract,
  getExpiringContracts,
  searchContracts,
  getContractStats,
  getContractsByTalent,
  updateContractStatus,
  getContractNotifications,
  getNotificationSummary,
  updateExpiredStatuses
} = require('../controllers/contractController');

const { protect, authorize } = require('../middleware/auth');
const { validateContract, validateContractUpdate } = require('../middleware/validation');

const router = express.Router();

// Apply authentication to all routes
router.use(protect);

// Public routes (all authenticated users)
router.route('/')
  .get(getContracts)
  .post(authorize('admin', 'hr', 'manager'), validateContract, createContract);

router.get('/expiring', getExpiringContracts);
router.get('/search', searchContracts);
router.get('/stats', getContractStats);
router.get('/notifications', getContractNotifications);
router.get('/notifications/summary', getNotificationSummary);
router.get('/talent/:talentId', getContractsByTalent);

router.route('/:id')
  .get(getContract)
  .put(authorize('admin', 'hr', 'manager'), validateContractUpdate, updateContract)
  .delete(authorize('admin', 'manager'), deleteContract);

// Contract actions
router.post('/:id/renew', authorize('admin', 'hr', 'manager'), renewContract);
router.post('/:id/terminate', authorize('admin', 'manager'), terminateContract);

// Batch operations
router.patch('/batch-status', authorize('admin', 'manager'), updateContractStatus);
router.post('/update-expired', authorize('admin'), updateExpiredStatuses);

module.exports = router;