const Attendance = require('../models/Attendance');
const Talent = require('../models/Talent');
const { validationResult } = require('express-validator');

// @desc    Get all attendance records
// @route   GET /api/attendance
// @access  Private
exports.getAttendanceRecords = async (req, res) => {
  try {
    const { 
      talentId, 
      status, 
      startDate, 
      endDate, 
      page = 1, 
      limit = 10 
    } = req.query;
    
    // Build query object
    let query = {};
    
    // Filter by talent if provided
    if (talentId) {
      query.talentId = talentId;
    }
    
    // Filter by status if provided
    if (status && ['present', 'absent', 'late', 'early_leave'].includes(status)) {
      query.status = status;
    }
    
    // Filter by date range if provided
    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        query.date.$gte = new Date(startDate);
      }
      if (endDate) {
        query.date.$lte = new Date(endDate);
      }
    }
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Execute query with population
    const attendanceRecords = await Attendance.find(query)
      .populate('talentId', 'name email type status')
      .sort({ date: -1, talentId: 1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    // Get total count for pagination
    const total = await Attendance.countDocuments(query);
    
    res.status(200).json({
      success: true,
      count: attendanceRecords.length,
      total,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit))
      },
      data: attendanceRecords
    });
  } catch (error) {
    console.error('Error fetching attendance records:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch attendance records'
    });
  }
};

// @desc    Get single attendance record
// @route   GET /api/attendance/:id
// @access  Private
exports.getAttendanceRecord = async (req, res) => {
  try {
    const attendance = await Attendance.findById(req.params.id)
      .populate('talentId', 'name email type status');
    
    if (!attendance) {
      return res.status(404).json({
        success: false,
        error: 'Attendance record not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: attendance
    });
  } catch (error) {
    console.error('Error fetching attendance record:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch attendance record'
    });
  }
};

// @desc    Check in talent
// @route   POST /api/attendance/checkin
// @access  Private
exports.checkIn = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { talentId, date, timestamp } = req.body;
    const checkInTime = timestamp ? new Date(timestamp) : new Date();
    const attendanceDate = date ? new Date(date) : new Date();
    
    // Set date to start of day for consistency
    attendanceDate.setHours(0, 0, 0, 0);
    
    // Check if talent exists and is active
    const talent = await Talent.findById(talentId);
    if (!talent) {
      return res.status(404).json({
        success: false,
        error: 'Talent not found'
      });
    }
    
    if (talent.status === 'archived') {
      return res.status(400).json({
        success: false,
        error: 'Cannot check in archived talent'
      });
    }
    
    // Check if attendance record already exists for this date
    let attendance = await Attendance.findOne({
      talentId,
      date: attendanceDate
    });
    
    if (attendance) {
      if (attendance.checkIn) {
        return res.status(400).json({
          success: false,
          error: 'Already checked in for this date'
        });
      }
      
      // Update existing record with check-in
      attendance.checkIn = checkInTime;
      attendance.status = 'present';
    } else {
      // Create new attendance record
      attendance = new Attendance({
        talentId,
        date: attendanceDate,
        checkIn: checkInTime,
        status: 'present'
      });
    }
    
    await attendance.save();
    await attendance.populate('talentId', 'name email type status');
    
    res.status(200).json({
      success: true,
      message: 'Successfully checked in',
      data: attendance
    });
  } catch (error) {
    console.error('Error during check-in:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check in'
    });
  }
};

// @desc    Check out talent
// @route   POST /api/attendance/checkout
// @access  Private
exports.checkOut = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { talentId, date, timestamp } = req.body;
    const checkOutTime = timestamp ? new Date(timestamp) : new Date();
    const attendanceDate = date ? new Date(date) : new Date();
    
    // Set date to start of day for consistency
    attendanceDate.setHours(0, 0, 0, 0);
    
    // Find existing attendance record
    const attendance = await Attendance.findOne({
      talentId,
      date: attendanceDate
    });
    
    if (!attendance) {
      return res.status(404).json({
        success: false,
        error: 'No attendance record found for this date'
      });
    }
    
    if (!attendance.checkIn) {
      return res.status(400).json({
        success: false,
        error: 'Must check in before checking out'
      });
    }
    
    if (attendance.checkOut) {
      return res.status(400).json({
        success: false,
        error: 'Already checked out for this date'
      });
    }
    
    // Update with check-out time
    attendance.checkOut = checkOutTime;
    await attendance.save();
    await attendance.populate('talentId', 'name email type status');
    
    res.status(200).json({
      success: true,
      message: 'Successfully checked out',
      data: attendance
    });
  } catch (error) {
    console.error('Error during check-out:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check out'
    });
  }
};

// @desc    Mark talent as absent
// @route   POST /api/attendance/absent
// @access  Private
exports.markAbsent = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { talentId, date, reason } = req.body;
    const attendanceDate = date ? new Date(date) : new Date();
    
    // Set date to start of day for consistency
    attendanceDate.setHours(0, 0, 0, 0);
    
    // Check if talent exists
    const talent = await Talent.findById(talentId);
    if (!talent) {
      return res.status(404).json({
        success: false,
        error: 'Talent not found'
      });
    }
    
    // Check if attendance record already exists
    let attendance = await Attendance.findOne({
      talentId,
      date: attendanceDate
    });
    
    if (attendance) {
      // Update existing record
      attendance.status = 'absent';
      attendance.notes = reason || '';
      attendance.checkIn = null;
      attendance.checkOut = null;
      attendance.totalHours = 0;
    } else {
      // Create new absence record
      attendance = new Attendance({
        talentId,
        date: attendanceDate,
        status: 'absent',
        notes: reason || ''
      });
    }
    
    await attendance.save();
    await attendance.populate('talentId', 'name email type status');
    
    res.status(200).json({
      success: true,
      message: 'Successfully marked as absent',
      data: attendance
    });
  } catch (error) {
    console.error('Error marking absent:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to mark as absent'
    });
  }
};

// @desc    Get monthly hours report for a talent
// @route   GET /api/attendance/monthly-hours/:talentId
// @access  Private
exports.getMonthlyHours = async (req, res) => {
  try {
    const { talentId } = req.params;
    const { year, month } = req.query;
    
    if (!year || !month) {
      return res.status(400).json({
        success: false,
        error: 'Year and month are required'
      });
    }
    
    // Check if talent exists
    const talent = await Talent.findById(talentId);
    if (!talent) {
      return res.status(404).json({
        success: false,
        error: 'Talent not found'
      });
    }
    
    const monthlyData = await Attendance.calculateMonthlyHours(
      talentId, 
      parseInt(year), 
      parseInt(month)
    );
    
    res.status(200).json({
      success: true,
      data: {
        talentId,
        talentName: talent.name,
        year: parseInt(year),
        month: parseInt(month),
        ...monthlyData
      }
    });
  } catch (error) {
    console.error('Error fetching monthly hours:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch monthly hours'
    });
  }
};

// @desc    Get attendance summary for multiple talents
// @route   POST /api/attendance/summary
// @access  Private
exports.getAttendanceSummary = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { talentIds, startDate, endDate } = req.body;
    
    if (!talentIds || !Array.isArray(talentIds) || talentIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Talent IDs array is required'
      });
    }
    
    const start = startDate ? new Date(startDate) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const end = endDate ? new Date(endDate) : new Date();
    
    const summary = await Attendance.getAttendanceSummary(talentIds, start, end);
    
    res.status(200).json({
      success: true,
      data: {
        period: {
          startDate: start,
          endDate: end
        },
        summary
      }
    });
  } catch (error) {
    console.error('Error fetching attendance summary:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch attendance summary'
    });
  }
};

// @desc    Get attendance report by date range
// @route   GET /api/attendance/report
// @access  Private
exports.getAttendanceReport = async (req, res) => {
  try {
    const { startDate, endDate, talentId } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Start date and end date are required'
      });
    }
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    // Build query
    let query = {
      date: { $gte: start, $lte: end }
    };
    
    if (talentId) {
      query.talentId = talentId;
    }
    
    // Get attendance records
    const attendanceRecords = await Attendance.find(query)
      .populate('talentId', 'name email type status')
      .sort({ date: 1, talentId: 1 });
    
    // Calculate summary statistics
    const totalRecords = attendanceRecords.length;
    const presentCount = attendanceRecords.filter(r => r.status === 'present').length;
    const absentCount = attendanceRecords.filter(r => r.status === 'absent').length;
    const lateCount = attendanceRecords.filter(r => r.status === 'late').length;
    const earlyLeaveCount = attendanceRecords.filter(r => r.status === 'early_leave').length;
    const totalHours = attendanceRecords.reduce((sum, r) => sum + (r.totalHours || 0), 0);
    
    const reportData = {
      period: { startDate: start, endDate: end },
      summary: {
        totalRecords,
        presentCount,
        absentCount,
        lateCount,
        earlyLeaveCount,
        totalHours: Math.round(totalHours * 100) / 100,
        attendanceRate: totalRecords > 0 ? Math.round((presentCount / totalRecords) * 100 * 100) / 100 : 0
      },
      records: attendanceRecords
    };
    
    res.status(200).json({
      success: true,
      data: reportData
    });
  } catch (error) {
    console.error('Error generating attendance report:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate attendance report'
    });
  }
};

// @desc    Update attendance record
// @route   PUT /api/attendance/:id
// @access  Private
exports.updateAttendanceRecord = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { id } = req.params;
    const updateData = req.body;
    
    // Find existing record
    const attendance = await Attendance.findById(id);
    if (!attendance) {
      return res.status(404).json({
        success: false,
        error: 'Attendance record not found'
      });
    }
    
    // Update allowed fields
    const allowedUpdates = ['checkIn', 'checkOut', 'status', 'notes'];
    allowedUpdates.forEach(field => {
      if (updateData[field] !== undefined) {
        attendance[field] = updateData[field];
      }
    });
    
    await attendance.save();
    await attendance.populate('talentId', 'name email type status');
    
    res.status(200).json({
      success: true,
      message: 'Attendance record updated successfully',
      data: attendance
    });
  } catch (error) {
    console.error('Error updating attendance record:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update attendance record'
    });
  }
};

// @desc    Delete attendance record
// @route   DELETE /api/attendance/:id
// @access  Private
exports.deleteAttendanceRecord = async (req, res) => {
  try {
    const { id } = req.params;
    
    const attendance = await Attendance.findById(id);
    if (!attendance) {
      return res.status(404).json({
        success: false,
        error: 'Attendance record not found'
      });
    }
    
    await Attendance.findByIdAndDelete(id);
    
    res.status(200).json({
      success: true,
      message: 'Attendance record deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting attendance record:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete attendance record'
    });
  }
};