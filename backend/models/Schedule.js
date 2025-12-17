const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Schedule title is required'],
    trim: true,
    minlength: [3, 'Title must be at least 3 characters long'],
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  type: {
    type: String,
    enum: ['live_stream', 'event', 'meeting'],
    required: [true, 'Schedule type is required']
  },
  talentIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Talent',
    required: [true, 'At least one talent must be assigned']
  }],
  startTime: {
    type: Date,
    required: [true, 'Start time is required']
  },
  endTime: {
    type: Date,
    required: [true, 'End time is required'],
    validate: {
      validator: function(endTime) {
        return endTime > this.startTime;
      },
      message: 'End time must be after start time'
    }
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  status: {
    type: String,
    enum: ['scheduled', 'ongoing', 'completed', 'cancelled'],
    default: 'scheduled',
    required: [true, 'Status is required']
  },
  targetMetrics: {
    expectedViewers: {
      type: Number,
      min: [0, 'Expected viewers cannot be negative'],
      default: 0
    },
    targetDiamonds: {
      type: Number,
      min: [0, 'Target diamonds cannot be negative'],
      default: 0
    }
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Creator is required']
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

// Indexes for better query performance
scheduleSchema.index({ startTime: 1, endTime: 1 });
scheduleSchema.index({ talentIds: 1 });
scheduleSchema.index({ status: 1 });
scheduleSchema.index({ type: 1 });
scheduleSchema.index({ createdBy: 1 });

// Update the updatedAt field before saving
scheduleSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Validation to check for schedule conflicts before saving
scheduleSchema.pre('save', async function(next) {
  try {
    // Skip conflict detection for cancelled schedules
    if (this.status === 'cancelled') {
      return next();
    }

    // Check for conflicts with existing schedules
    const conflicts = await this.constructor.findConflicts(
      this.talentIds,
      this.startTime,
      this.endTime,
      this._id // Exclude current schedule if updating
    );

    if (conflicts.length > 0) {
      const conflictDetails = conflicts.map(conflict => ({
        id: conflict._id,
        title: conflict.title,
        startTime: conflict.startTime,
        endTime: conflict.endTime,
        talents: conflict.talentIds
      }));
      
      const error = new Error('Schedule conflict detected');
      error.name = 'ScheduleConflictError';
      error.conflicts = conflictDetails;
      return next(error);
    }

    next();
  } catch (error) {
    next(error);
  }
});

// Static method to find schedule conflicts
scheduleSchema.statics.findConflicts = function(talentIds, startTime, endTime, excludeId = null) {
  const query = {
    status: { $ne: 'cancelled' },
    talentIds: { $in: talentIds },
    $or: [
      // New schedule starts during existing schedule
      {
        startTime: { $lte: startTime },
        endTime: { $gt: startTime }
      },
      // New schedule ends during existing schedule
      {
        startTime: { $lt: endTime },
        endTime: { $gte: endTime }
      },
      // New schedule completely contains existing schedule
      {
        startTime: { $gte: startTime },
        endTime: { $lte: endTime }
      },
      // Existing schedule completely contains new schedule
      {
        startTime: { $lte: startTime },
        endTime: { $gte: endTime }
      }
    ]
  };

  // Exclude current schedule if updating
  if (excludeId) {
    query._id = { $ne: excludeId };
  }

  return this.find(query).populate('talentIds', 'name type');
};

// Static method to get schedules for a specific date range
scheduleSchema.statics.findByDateRange = function(startDate, endDate, talentIds = null) {
  const query = {
    $or: [
      {
        startTime: { $gte: startDate, $lte: endDate }
      },
      {
        endTime: { $gte: startDate, $lte: endDate }
      },
      {
        startTime: { $lte: startDate },
        endTime: { $gte: endDate }
      }
    ]
  };

  if (talentIds && talentIds.length > 0) {
    query.talentIds = { $in: talentIds };
  }

  return this.find(query)
    .populate('talentIds', 'name type status')
    .populate('createdBy', 'username')
    .sort({ startTime: 1 });
};

// Static method to get calendar view data
scheduleSchema.statics.getCalendarData = function(startDate, endDate, talentIds = null) {
  return this.findByDateRange(startDate, endDate, talentIds)
    .then(schedules => {
      return schedules.map(schedule => ({
        id: schedule._id,
        title: schedule.title,
        start: schedule.startTime,
        end: schedule.endTime,
        type: schedule.type,
        status: schedule.status,
        talents: schedule.talentIds.map(talent => ({
          id: talent._id,
          name: talent.name,
          type: talent.type
        })),
        description: schedule.description,
        targetMetrics: schedule.targetMetrics
      }));
    });
};

// Static method to find schedules by talent
scheduleSchema.statics.findByTalent = function(talentId, startDate = null, endDate = null) {
  const query = {
    talentIds: talentId,
    status: { $ne: 'cancelled' }
  };

  if (startDate && endDate) {
    query.$or = [
      {
        startTime: { $gte: startDate, $lte: endDate }
      },
      {
        endTime: { $gte: startDate, $lte: endDate }
      },
      {
        startTime: { $lte: startDate },
        endTime: { $gte: endDate }
      }
    ];
  }

  return this.find(query)
    .populate('talentIds', 'name type')
    .populate('createdBy', 'username')
    .sort({ startTime: 1 });
};

// Static method to get upcoming schedules
scheduleSchema.statics.getUpcoming = function(limit = 10, talentIds = null) {
  const query = {
    startTime: { $gte: new Date() },
    status: { $in: ['scheduled', 'ongoing'] }
  };

  if (talentIds && talentIds.length > 0) {
    query.talentIds = { $in: talentIds };
  }

  return this.find(query)
    .populate('talentIds', 'name type')
    .populate('createdBy', 'username')
    .sort({ startTime: 1 })
    .limit(limit);
};

// Instance method to check if schedule is active
scheduleSchema.methods.isActive = function() {
  const now = new Date();
  return this.startTime <= now && this.endTime >= now && this.status === 'ongoing';
};

// Instance method to check if schedule is upcoming
scheduleSchema.methods.isUpcoming = function() {
  const now = new Date();
  return this.startTime > now && this.status === 'scheduled';
};

// Instance method to check if schedule is past
scheduleSchema.methods.isPast = function() {
  const now = new Date();
  return this.endTime < now;
};

// Instance method to get duration in minutes
scheduleSchema.methods.getDurationMinutes = function() {
  return Math.round((this.endTime - this.startTime) / (1000 * 60));
};

// Instance method to update status based on current time
scheduleSchema.methods.updateStatusByTime = function() {
  const now = new Date();
  
  if (this.status === 'cancelled') {
    return this; // Don't change cancelled status
  }
  
  if (now < this.startTime) {
    this.status = 'scheduled';
  } else if (now >= this.startTime && now <= this.endTime) {
    this.status = 'ongoing';
  } else if (now > this.endTime) {
    this.status = 'completed';
  }
  
  return this;
};

// Virtual for formatted duration
scheduleSchema.virtual('formattedDuration').get(function() {
  const minutes = this.getDurationMinutes();
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  if (hours > 0) {
    return `${hours}h ${remainingMinutes}m`;
  }
  return `${remainingMinutes}m`;
});

// Virtual for conflict check result
scheduleSchema.virtual('hasConflicts').get(function() {
  // This will be populated by the controller when needed
  return this._hasConflicts || false;
});

// Ensure virtual fields are serialized
scheduleSchema.set('toJSON', { virtuals: true });
scheduleSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Schedule', scheduleSchema);