const Schedule = require('../models/Schedule');
const Talent = require('../models/Talent');
const { validationResult } = require('express-validator');

// @desc    Get all schedules
// @route   GET /api/schedules
// @access  Private
exports.getSchedules = async (req, res) => {
  try {
    const { 
      startDate, 
      endDate, 
      talentIds, 
      type, 
      status, 
      page = 1, 
      limit = 10 
    } = req.query;
    
    let query = {};
    
    // Filter by date range if provided
    if (startDate || endDate) {
      const start = startDate ? new Date(startDate) : new Date(0);
      const end = endDate ? new Date(endDate) : new Date('2099-12-31');
      
      query.$or = [
        {
          startTime: { $gte: start, $lte: end }
        },
        {
          endTime: { $gte: start, $lte: end }
        },
        {
          startTime: { $lte: start },
          endTime: { $gte: end }
        }
      ];
    }
    
    // Filter by talent IDs if provided
    if (talentIds) {
      const talentIdArray = Array.isArray(talentIds) ? talentIds : [talentIds];
      query.talentIds = { $in: talentIdArray };
    }
    
    // Filter by type if provided
    if (type && ['live_stream', 'event', 'meeting'].includes(type)) {
      query.type = type;
    }
    
    // Filter by status if provided
    if (status && ['scheduled', 'ongoing', 'completed', 'cancelled'].includes(status)) {
      query.status = status;
    }
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Execute query with population
    const schedules = await Schedule.find(query)
      .populate('talentIds', 'name type status')
      .populate('createdBy', 'username')
      .sort({ startTime: 1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    // Get total count for pagination
    const total = await Schedule.countDocuments(query);
    
    res.status(200).json({
      success: true,
      count: schedules.length,
      total,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      },
      data: schedules
    });
    
  } catch (error) {
    console.error('Get schedules error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching schedules'
    });
  }
};

// @desc    Get single schedule
// @route   GET /api/schedules/:id
// @access  Private
exports.getSchedule = async (req, res) => {
  try {
    const schedule = await Schedule.findById(req.params.id)
      .populate('talentIds', 'name type status email phone')
      .populate('createdBy', 'username email');
    
    if (!schedule) {
      return res.status(404).json({
        success: false,
        error: 'Schedule not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: schedule
    });
    
  } catch (error) {
    console.error('Get schedule error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Schedule not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while fetching schedule'
    });
  }
};

// @desc    Create new schedule
// @route   POST /api/schedules
// @access  Private
exports.createSchedule = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }
    
    // Add creator to the schedule data
    const scheduleData = {
      ...req.body,
      createdBy: req.user.id
    };
    
    // Validate that all talent IDs exist and are active
    if (scheduleData.talentIds && scheduleData.talentIds.length > 0) {
      const talents = await Talent.find({
        _id: { $in: scheduleData.talentIds },
        status: 'active'
      });
      
      if (talents.length !== scheduleData.talentIds.length) {
        return res.status(400).json({
          success: false,
          error: 'One or more talents not found or inactive'
        });
      }
    }
    
    const schedule = await Schedule.create(scheduleData);
    
    // Populate the created schedule
    await schedule.populate('talentIds', 'name type status');
    await schedule.populate('createdBy', 'username');
    
    res.status(201).json({
      success: true,
      data: schedule
    });
    
  } catch (error) {
    console.error('Create schedule error:', error);
    
    // Handle schedule conflict errors
    if (error.name === 'ScheduleConflictError') {
      return res.status(409).json({
        success: false,
        error: 'Schedule conflict detected',
        conflicts: error.conflicts
      });
    }
    
    // Handle mongoose validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: messages
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while creating schedule'
    });
  }
};

// @desc    Update schedule
// @route   PUT /api/schedules/:id
// @access  Private
exports.updateSchedule = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }
    
    let schedule = await Schedule.findById(req.params.id);
    
    if (!schedule) {
      return res.status(404).json({
        success: false,
        error: 'Schedule not found'
      });
    }
    
    // Store original data for change tracking
    const originalData = {
      title: schedule.title,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      talentIds: schedule.talentIds,
      status: schedule.status
    };
    
    // Validate talent IDs if they are being updated
    if (req.body.talentIds && req.body.talentIds.length > 0) {
      const talents = await Talent.find({
        _id: { $in: req.body.talentIds },
        status: 'active'
      });
      
      if (talents.length !== req.body.talentIds.length) {
        return res.status(400).json({
          success: false,
          error: 'One or more talents not found or inactive'
        });
      }
    }
    
    // Update schedule
    schedule = await Schedule.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    ).populate('talentIds', 'name type status')
     .populate('createdBy', 'username');
    
    // Track changes for notifications
    const changes = trackScheduleChanges(originalData, schedule);
    
    // Generate notifications if there are significant changes
    if (changes.length > 0) {
      await generateScheduleChangeNotifications(schedule, changes, req.user);
    }
    
    res.status(200).json({
      success: true,
      data: schedule,
      changes: changes
    });
    
  } catch (error) {
    console.error('Update schedule error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Schedule not found'
      });
    }
    
    // Handle schedule conflict errors
    if (error.name === 'ScheduleConflictError') {
      return res.status(409).json({
        success: false,
        error: 'Schedule conflict detected',
        conflicts: error.conflicts
      });
    }
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: messages
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while updating schedule'
    });
  }
};

// @desc    Delete schedule
// @route   DELETE /api/schedules/:id
// @access  Private
exports.deleteSchedule = async (req, res) => {
  try {
    const schedule = await Schedule.findById(req.params.id)
      .populate('talentIds', 'name type');
    
    if (!schedule) {
      return res.status(404).json({
        success: false,
        error: 'Schedule not found'
      });
    }
    
    // Instead of hard delete, mark as cancelled
    schedule.status = 'cancelled';
    await schedule.save();
    
    // Generate cancellation notifications
    await generateScheduleCancellationNotifications(schedule, req.user);
    
    res.status(200).json({
      success: true,
      message: 'Schedule cancelled successfully',
      data: {}
    });
    
  } catch (error) {
    console.error('Delete schedule error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Schedule not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while cancelling schedule'
    });
  }
};

// @desc    Check for schedule conflicts
// @route   POST /api/schedules/check-conflicts
// @access  Private
exports.checkConflicts = async (req, res) => {
  try {
    const { talentIds, startTime, endTime, excludeId } = req.body;
    
    if (!talentIds || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        error: 'Talent IDs, start time, and end time are required'
      });
    }
    
    const conflicts = await Schedule.findConflicts(
      talentIds,
      new Date(startTime),
      new Date(endTime),
      excludeId
    );
    
    res.status(200).json({
      success: true,
      hasConflicts: conflicts.length > 0,
      conflicts: conflicts
    });
    
  } catch (error) {
    console.error('Check conflicts error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while checking conflicts'
    });
  }
};

// @desc    Get calendar view data
// @route   GET /api/schedules/calendar
// @access  Private
exports.getCalendarData = async (req, res) => {
  try {
    const { startDate, endDate, talentIds } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Start date and end date are required'
      });
    }
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    const talentIdArray = talentIds ? 
      (Array.isArray(talentIds) ? talentIds : [talentIds]) : 
      null;
    
    const calendarData = await Schedule.getCalendarData(start, end, talentIdArray);
    
    res.status(200).json({
      success: true,
      count: calendarData.length,
      data: calendarData
    });
    
  } catch (error) {
    console.error('Get calendar data error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching calendar data'
    });
  }
};

// @desc    Get schedules by talent
// @route   GET /api/schedules/talent/:talentId
// @access  Private
exports.getSchedulesByTalent = async (req, res) => {
  try {
    const { talentId } = req.params;
    const { startDate, endDate } = req.query;
    
    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;
    
    const schedules = await Schedule.findByTalent(talentId, start, end);
    
    res.status(200).json({
      success: true,
      count: schedules.length,
      data: schedules
    });
    
  } catch (error) {
    console.error('Get schedules by talent error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Invalid talent ID'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while fetching schedules by talent'
    });
  }
};

// @desc    Get upcoming schedules
// @route   GET /api/schedules/upcoming
// @access  Private
exports.getUpcomingSchedules = async (req, res) => {
  try {
    const { limit = 10, talentIds } = req.query;
    
    const talentIdArray = talentIds ? 
      (Array.isArray(talentIds) ? talentIds : [talentIds]) : 
      null;
    
    const schedules = await Schedule.getUpcoming(parseInt(limit), talentIdArray);
    
    res.status(200).json({
      success: true,
      count: schedules.length,
      data: schedules
    });
    
  } catch (error) {
    console.error('Get upcoming schedules error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching upcoming schedules'
    });
  }
};

// @desc    Update schedule status
// @route   PATCH /api/schedules/:id/status
// @access  Private
exports.updateScheduleStatus = async (req, res) => {
  try {
    const { status } = req.body;
    
    if (!status || !['scheduled', 'ongoing', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Valid status is required'
      });
    }
    
    const schedule = await Schedule.findById(req.params.id)
      .populate('talentIds', 'name type');
    
    if (!schedule) {
      return res.status(404).json({
        success: false,
        error: 'Schedule not found'
      });
    }
    
    const oldStatus = schedule.status;
    schedule.status = status;
    await schedule.save();
    
    // Generate status change notifications
    if (oldStatus !== status) {
      await generateStatusChangeNotifications(schedule, oldStatus, status, req.user);
    }
    
    res.status(200).json({
      success: true,
      message: 'Schedule status updated successfully',
      data: schedule
    });
    
  } catch (error) {
    console.error('Update schedule status error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Schedule not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while updating schedule status'
    });
  }
};

// Helper function to track schedule changes
function trackScheduleChanges(original, updated) {
  const changes = [];
  
  if (original.title !== updated.title) {
    changes.push({
      field: 'title',
      from: original.title,
      to: updated.title
    });
  }
  
  if (original.startTime.getTime() !== updated.startTime.getTime()) {
    changes.push({
      field: 'startTime',
      from: original.startTime,
      to: updated.startTime
    });
  }
  
  if (original.endTime.getTime() !== updated.endTime.getTime()) {
    changes.push({
      field: 'endTime',
      from: original.endTime,
      to: updated.endTime
    });
  }
  
  if (original.status !== updated.status) {
    changes.push({
      field: 'status',
      from: original.status,
      to: updated.status
    });
  }
  
  // Check talent changes
  const originalTalentIds = original.talentIds.map(id => id.toString()).sort();
  const updatedTalentIds = updated.talentIds.map(talent => 
    typeof talent === 'object' ? talent._id.toString() : talent.toString()
  ).sort();
  
  if (JSON.stringify(originalTalentIds) !== JSON.stringify(updatedTalentIds)) {
    changes.push({
      field: 'talentIds',
      from: originalTalentIds,
      to: updatedTalentIds
    });
  }
  
  return changes;
}

// Helper function to generate schedule change notifications
async function generateScheduleChangeNotifications(schedule, changes, user) {
  try {
    // In a real application, this would integrate with a notification system
    // For now, we'll just log the notifications
    const notifications = changes.map(change => ({
      type: 'schedule_change',
      scheduleId: schedule._id,
      title: `Schedule "${schedule.title}" Updated`,
      message: `${change.field} changed from ${change.from} to ${change.to}`,
      talents: schedule.talentIds.map(talent => ({
        id: talent._id,
        name: talent.name
      })),
      changedBy: {
        id: user.id,
        username: user.username
      },
      timestamp: new Date()
    }));
    
    console.log('Schedule change notifications:', notifications);
    
    // TODO: Implement actual notification delivery (email, push, etc.)
    
    return notifications;
  } catch (error) {
    console.error('Error generating schedule change notifications:', error);
  }
}

// Helper function to generate schedule cancellation notifications
async function generateScheduleCancellationNotifications(schedule, user) {
  try {
    const notification = {
      type: 'schedule_cancelled',
      scheduleId: schedule._id,
      title: `Schedule "${schedule.title}" Cancelled`,
      message: `The schedule for ${schedule.startTime.toLocaleString()} has been cancelled`,
      talents: schedule.talentIds.map(talent => ({
        id: talent._id,
        name: talent.name
      })),
      cancelledBy: {
        id: user.id,
        username: user.username
      },
      timestamp: new Date()
    };
    
    console.log('Schedule cancellation notification:', notification);
    
    // TODO: Implement actual notification delivery
    
    return notification;
  } catch (error) {
    console.error('Error generating schedule cancellation notifications:', error);
  }
}

// Helper function to generate status change notifications
async function generateStatusChangeNotifications(schedule, oldStatus, newStatus, user) {
  try {
    const notification = {
      type: 'schedule_status_change',
      scheduleId: schedule._id,
      title: `Schedule "${schedule.title}" Status Changed`,
      message: `Status changed from ${oldStatus} to ${newStatus}`,
      talents: schedule.talentIds.map(talent => ({
        id: talent._id,
        name: talent.name
      })),
      changedBy: {
        id: user.id,
        username: user.username
      },
      timestamp: new Date()
    };
    
    console.log('Schedule status change notification:', notification);
    
    // TODO: Implement actual notification delivery
    
    return notification;
  } catch (error) {
    console.error('Error generating status change notifications:', error);
  }
}