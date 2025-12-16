const express = require('express');
const { body, param, query } = require('express-validator');
const router = express.Router();
const {
  getAttendanceRecords,
  getAttendanceRecord,
  checkIn,
  checkOut,
  markAbsent,
  getMonthlyHours,
  getAttendanceSummary,
  getAttendanceReport,
  updateAttendanceRecord,
  deleteAttendanceRecord
} = require('../controllers/attendanceController');
const { protect } = require('../middleware/auth');

// Apply authentication middleware to all routes
router.use(protect);

// @route   GET /api/attendance
// @desc    Get all attendance records with filtering and pagination
// @access  Private
router.get('/', getAttendanceRecords);

// @route   GET /api/attendance/report
// @desc    Get attendance report by date range
// @access  Private
router.get('/report', [
  query('startDate')
    .notEmpty()
    .withMessage('Start date is required')
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  query('endDate')
    .notEmpty()
    .withMessage('End date is required')
    .isISO8601()
    .withMessage('End date must be a valid date'),
  query('talentId')
    .optional()
    .isMongoId()
    .withMessage('Talent ID must be a valid MongoDB ObjectId')
], getAttendanceReport);

// @route   GET /api/attendance/monthly-hours/:talentId
// @desc    Get monthly hours report for a talent
// @access  Private
router.get('/monthly-hours/:talentId', [
  param('talentId')
    .isMongoId()
    .withMessage('Talent ID must be a valid MongoDB ObjectId'),
  query('year')
    .notEmpty()
    .withMessage('Year is required')
    .isInt({ min: 2020, max: 2030 })
    .withMessage('Year must be between 2020 and 2030'),
  query('month')
    .notEmpty()
    .withMessage('Month is required')
    .isInt({ min: 1, max: 12 })
    .withMessage('Month must be between 1 and 12')
], getMonthlyHours);

// @route   POST /api/attendance/summary
// @desc    Get attendance summary for multiple talents
// @access  Private
router.post('/summary', [
  body('talentIds')
    .isArray({ min: 1 })
    .withMessage('Talent IDs must be a non-empty array'),
  body('talentIds.*')
    .isMongoId()
    .withMessage('Each talent ID must be a valid MongoDB ObjectId'),
  body('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  body('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid date')
], getAttendanceSummary);

// @route   POST /api/attendance/checkin
// @desc    Check in talent
// @access  Private
router.post('/checkin', [
  body('talentId')
    .notEmpty()
    .withMessage('Talent ID is required')
    .isMongoId()
    .withMessage('Talent ID must be a valid MongoDB ObjectId'),
  body('date')
    .optional()
    .isISO8601()
    .withMessage('Date must be a valid date'),
  body('timestamp')
    .optional()
    .isISO8601()
    .withMessage('Timestamp must be a valid date')
], checkIn);

// @route   POST /api/attendance/checkout
// @desc    Check out talent
// @access  Private
router.post('/checkout', [
  body('talentId')
    .notEmpty()
    .withMessage('Talent ID is required')
    .isMongoId()
    .withMessage('Talent ID must be a valid MongoDB ObjectId'),
  body('date')
    .optional()
    .isISO8601()
    .withMessage('Date must be a valid date'),
  body('timestamp')
    .optional()
    .isISO8601()
    .withMessage('Timestamp must be a valid date')
], checkOut);

// @route   POST /api/attendance/absent
// @desc    Mark talent as absent
// @access  Private
router.post('/absent', [
  body('talentId')
    .notEmpty()
    .withMessage('Talent ID is required')
    .isMongoId()
    .withMessage('Talent ID must be a valid MongoDB ObjectId'),
  body('date')
    .optional()
    .isISO8601()
    .withMessage('Date must be a valid date'),
  body('reason')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Reason cannot exceed 500 characters')
], markAbsent);

// @route   GET /api/attendance/:id
// @desc    Get single attendance record
// @access  Private
router.get('/:id', [
  param('id')
    .isMongoId()
    .withMessage('Attendance ID must be a valid MongoDB ObjectId')
], getAttendanceRecord);

// @route   PUT /api/attendance/:id
// @desc    Update attendance record
// @access  Private
router.put('/:id', [
  param('id')
    .isMongoId()
    .withMessage('Attendance ID must be a valid MongoDB ObjectId'),
  body('checkIn')
    .optional()
    .isISO8601()
    .withMessage('Check-in time must be a valid date'),
  body('checkOut')
    .optional()
    .isISO8601()
    .withMessage('Check-out time must be a valid date'),
  body('status')
    .optional()
    .isIn(['present', 'absent', 'late', 'early_leave'])
    .withMessage('Status must be one of: present, absent, late, early_leave'),
  body('notes')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters')
], updateAttendanceRecord);

// @route   DELETE /api/attendance/:id
// @desc    Delete attendance record
// @access  Private
router.delete('/:id', [
  param('id')
    .isMongoId()
    .withMessage('Attendance ID must be a valid MongoDB ObjectId')
], deleteAttendanceRecord);

module.exports = router;