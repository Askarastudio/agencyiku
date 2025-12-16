const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  talentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Talent',
    required: [true, 'Talent ID is required']
  },
  date: {
    type: Date,
    required: [true, 'Date is required'],
    validate: {
      validator: function(date) {
        // Ensure date is not in the future
        return date <= new Date();
      },
      message: 'Attendance date cannot be in the future'
    }
  },
  checkIn: {
    type: Date,
    validate: {
      validator: function(checkIn) {
        if (!checkIn) return true; // checkIn is optional initially
        
        // Ensure checkIn is on the same date as the attendance date
        const attendanceDate = new Date(this.date);
        const checkInDate = new Date(checkIn);
        
        return (
          attendanceDate.getFullYear() === checkInDate.getFullYear() &&
          attendanceDate.getMonth() === checkInDate.getMonth() &&
          attendanceDate.getDate() === checkInDate.getDate()
        );
      },
      message: 'Check-in time must be on the same date as attendance date'
    }
  },
  checkOut: {
    type: Date,
    validate: {
      validator: function(checkOut) {
        if (!checkOut) return true; // checkOut is optional initially
        
        // Ensure checkOut is after checkIn if both exist
        if (this.checkIn && checkOut <= this.checkIn) {
          return false;
        }
        
        // Ensure checkOut is on the same date as the attendance date
        const attendanceDate = new Date(this.date);
        const checkOutDate = new Date(checkOut);
        
        return (
          attendanceDate.getFullYear() === checkOutDate.getFullYear() &&
          attendanceDate.getMonth() === checkOutDate.getMonth() &&
          attendanceDate.getDate() === checkOutDate.getDate()
        );
      },
      message: 'Check-out time must be after check-in time and on the same date as attendance date'
    }
  },
  totalHours: {
    type: Number,
    min: [0, 'Total hours cannot be negative'],
    max: [24, 'Total hours cannot exceed 24 hours per day'],
    default: 0
  },
  status: {
    type: String,
    enum: ['present', 'absent', 'late', 'early_leave'],
    default: 'absent',
    required: [true, 'Attendance status is required']
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Compound index to ensure one attendance record per talent per date
attendanceSchema.index({ talentId: 1, date: 1 }, { unique: true });

// Indexes for better query performance
attendanceSchema.index({ talentId: 1, status: 1 });
attendanceSchema.index({ date: 1 });
attendanceSchema.index({ status: 1 });

// Update the updatedAt field before saving
attendanceSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Calculate total hours automatically before saving
attendanceSchema.pre('save', function(next) {
  try {
    // Calculate total hours if both checkIn and checkOut exist
    if (this.checkIn && this.checkOut) {
      const diffMs = this.checkOut - this.checkIn;
      this.totalHours = Math.round((diffMs / (1000 * 60 * 60)) * 100) / 100; // Round to 2 decimal places
      
      // Update status based on check-in/out times
      if (this.status === 'absent') {
        this.status = 'present';
      }
    } else if (this.checkIn && !this.checkOut) {
      // If only checked in, set total hours to 0 and status appropriately
      this.totalHours = 0;
      if (this.status === 'absent') {
        this.status = 'present'; // They checked in, so they're present
      }
    } else {
      // No check-in or check-out, reset total hours
      this.totalHours = 0;
    }
    
    next();
  } catch (error) {
    next(error);
  }
});

// Validate talent exists and is active
attendanceSchema.pre('save', async function(next) {
  try {
    if (this.isModified('talentId') || this.isNew) {
      const Talent = mongoose.model('Talent');
      const talent = await Talent.findById(this.talentId);
      
      if (!talent) {
        return next(new Error('Talent not found'));
      }
      
      if (talent.status === 'archived') {
        return next(new Error('Cannot create attendance record for archived talent'));
      }
    }
    
    next();
  } catch (error) {
    next(error);
  }
});

// Static method to find attendance by talent and date range
attendanceSchema.statics.findByTalentAndDateRange = function(talentId, startDate, endDate) {
  return this.find({
    talentId,
    date: {
      $gte: startDate,
      $lte: endDate
    }
  }).sort({ date: 1 });
};

// Static method to find attendance by date range
attendanceSchema.statics.findByDateRange = function(startDate, endDate) {
  return this.find({
    date: {
      $gte: startDate,
      $lte: endDate
    }
  }).populate('talentId', 'name type').sort({ date: 1, talentId: 1 });
};

// Static method to calculate monthly hours for a talent
attendanceSchema.statics.calculateMonthlyHours = async function(talentId, year, month) {
  const startDate = new Date(year, month - 1, 1); // month is 0-indexed
  const endDate = new Date(year, month, 0); // Last day of the month
  
  const attendanceRecords = await this.find({
    talentId,
    date: {
      $gte: startDate,
      $lte: endDate
    }
  });
  
  const totalHours = attendanceRecords.reduce((sum, record) => sum + (record.totalHours || 0), 0);
  const presentDays = attendanceRecords.filter(record => record.status === 'present').length;
  const absentDays = attendanceRecords.filter(record => record.status === 'absent').length;
  const lateDays = attendanceRecords.filter(record => record.status === 'late').length;
  const earlyLeaveDays = attendanceRecords.filter(record => record.status === 'early_leave').length;
  
  return {
    totalHours: Math.round(totalHours * 100) / 100,
    presentDays,
    absentDays,
    lateDays,
    earlyLeaveDays,
    totalDays: attendanceRecords.length
  };
};

// Static method to get attendance summary for multiple talents
attendanceSchema.statics.getAttendanceSummary = async function(talentIds, startDate, endDate) {
  const pipeline = [
    {
      $match: {
        talentId: { $in: talentIds.map(id => mongoose.Types.ObjectId(id)) },
        date: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$talentId',
        totalHours: { $sum: '$totalHours' },
        presentDays: {
          $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] }
        },
        absentDays: {
          $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] }
        },
        lateDays: {
          $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] }
        },
        earlyLeaveDays: {
          $sum: { $cond: [{ $eq: ['$status', 'early_leave'] }, 1, 0] }
        },
        totalDays: { $sum: 1 }
      }
    },
    {
      $lookup: {
        from: 'talents',
        localField: '_id',
        foreignField: '_id',
        as: 'talent'
      }
    },
    {
      $unwind: '$talent'
    },
    {
      $project: {
        talentId: '$_id',
        talentName: '$talent.name',
        talentType: '$talent.type',
        totalHours: { $round: ['$totalHours', 2] },
        presentDays: 1,
        absentDays: 1,
        lateDays: 1,
        earlyLeaveDays: 1,
        totalDays: 1,
        attendanceRate: {
          $round: [
            { $multiply: [{ $divide: ['$presentDays', '$totalDays'] }, 100] },
            2
          ]
        }
      }
    }
  ];
  
  return this.aggregate(pipeline);
};

// Instance method to perform check in
attendanceSchema.methods.performCheckIn = function(timestamp = new Date()) {
  if (this.checkIn) {
    throw new Error('Already checked in for this date');
  }
  
  this.checkIn = timestamp;
  this.status = 'present';
  return this.save();
};

// Instance method to perform check out
attendanceSchema.methods.performCheckOut = function(timestamp = new Date()) {
  if (!this.checkIn) {
    throw new Error('Must check in before checking out');
  }
  
  if (this.checkOut) {
    throw new Error('Already checked out for this date');
  }
  
  this.checkOut = timestamp;
  return this.save();
};

// Instance method to mark as absent with reason
attendanceSchema.methods.markAbsent = function(reason = '') {
  this.status = 'absent';
  this.notes = reason;
  this.checkIn = null;
  this.checkOut = null;
  this.totalHours = 0;
  return this.save();
};

// Instance method to calculate work duration in real-time
attendanceSchema.methods.getCurrentWorkDuration = function() {
  if (!this.checkIn) return 0;
  
  const endTime = this.checkOut || new Date();
  const diffMs = endTime - this.checkIn;
  return Math.round((diffMs / (1000 * 60 * 60)) * 100) / 100; // Hours with 2 decimal places
};

// Virtual for formatted date
attendanceSchema.virtual('formattedDate').get(function() {
  return this.date.toISOString().split('T')[0]; // YYYY-MM-DD format
});

// Virtual for work duration display
attendanceSchema.virtual('workDurationDisplay').get(function() {
  if (this.totalHours === 0) return '0h 0m';
  
  const hours = Math.floor(this.totalHours);
  const minutes = Math.round((this.totalHours - hours) * 60);
  return `${hours}h ${minutes}m`;
});

// Virtual for status display
attendanceSchema.virtual('statusDisplay').get(function() {
  const statusMap = {
    present: 'Present',
    absent: 'Absent',
    late: 'Late',
    early_leave: 'Early Leave'
  };
  return statusMap[this.status] || this.status;
});

// Ensure virtual fields are serialized
attendanceSchema.set('toJSON', { virtuals: true });
attendanceSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Attendance', attendanceSchema);