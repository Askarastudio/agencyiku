const express = require('express');
const {
  getTalents,
  getTalent,
  createTalent,
  updateTalent,
  deleteTalent,
  getTalentsByType,
  getUngroupedIndividuals,
  addGroupMember,
  removeGroupMember,
  getTalentStats
} = require('../controllers/talentController');

const { protect, authorize } = require('../middleware/auth');
const {
  validateCreateTalent,
  validateUpdateTalent,
  validateAddGroupMember
} = require('../middleware/validation');

const router = express.Router();

// All routes are protected and require authentication
router.use(protect);

// Statistics route (should be before /:id to avoid conflicts)
router.get('/stats', authorize('admin', 'manager', 'hr'), getTalentStats);

// Type-specific routes
router.get('/type/:type', getTalentsByType);
router.get('/individuals/ungrouped', getUngroupedIndividuals);

// Group management routes
router.post('/:groupId/members', validateAddGroupMember, addGroupMember);
router.delete('/:groupId/members/:memberId', removeGroupMember);

// Main CRUD routes
router.route('/')
  .get(getTalents)
  .post(authorize('admin', 'hr'), validateCreateTalent, createTalent);

router.route('/:id')
  .get(getTalent)
  .put(authorize('admin', 'hr'), validateUpdateTalent, updateTalent)
  .delete(authorize('admin', 'hr'), deleteTalent);

module.exports = router;