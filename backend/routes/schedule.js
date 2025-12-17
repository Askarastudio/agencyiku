const express = require('express');
const {
  getSchedules,
  getSchedule,
  createSchedule,
  updateSchedule,
  deleteSchedule,
  checkConflicts,
  getCalendarData,
  getSchedulesByTalent,
  getUpcomingSchedules,
  updateScheduleStatus
} = require('../controllers/scheduleController');

const { protect, authorize } = require('../middleware/auth');
const { validateSchedule, validateScheduleUpdate } = require('../middleware/validation');

const router = express.Router();

// Apply authentication to all routes
router.use(protect);

// Public schedule routes (all authenticated users)
router.route('/')
  .get(getSchedules)
  .post(authorize('admin', 'manager', 'hr'), validateSchedule, createSchedule);

router.route('/calendar')
  .get(getCalendarData);

router.route('/upcoming')
  .get(getUpcomingSchedules);

router.route('/check-conflicts')
  .post(authorize('admin', 'manager', 'hr'), checkConflicts);

router.route('/talent/:talentId')
  .get(getSchedulesByTalent);

router.route('/:id')
  .get(getSchedule)
  .put(authorize('admin', 'manager', 'hr'), validateScheduleUpdate, updateSchedule)
  .delete(authorize('admin', 'manager'), deleteSchedule);

router.route('/:id/status')
  .patch(authorize('admin', 'manager', 'hr'), updateScheduleStatus);

module.exports = router;