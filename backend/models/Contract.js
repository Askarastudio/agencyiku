const mongoose = require('mongoose');

const contractSchema = new mongoose.Schema({
  contractNumber: {
    type: String,
    required: [true, 'Contract number is required'],
    unique: true,
    trim: true
  },
  talentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Talent',
    required: [true, 'Talent ID is required']
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  endDate: {
    type: Date,
    required: [true, 'End date is required'],
    validate: {
      validator: function(endDate) {
        return endDate > this.startDate;
      },
      message: 'End date must be after start date'
    }
  },
  status: {
    type: String,
    enum: ['active', 'expired', 'renewed', 'terminated'],
    default: 'active',
    required: [true, 'Contract status is required']
  },
  terms: {
    commissionRate: {
      diamond: {
        type: Number,
        min: [0, 'Diamond commission rate cannot be negative'],
        max: [1, 'Diamond commission rate cannot exceed 100%'],
        default: 0.5
      },
      affiliate: {
        type: Number,
        min: [0, 'Affiliate commission rate cannot be negative'],
        max: [1, 'Affiliate commission rate cannot exceed 100%'],
        default: 0.3
      }
    },
    minimumHours: {
      type: Number,
      min: [0, 'Minimum hours cannot be negative'],
      default: 0
    },
    bonusStructure: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  documents: [{
    type: String,
    trim: true
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Created by user is required']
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
contractSchema.index({ contractNumber: 1 }, { unique: true });
contractSchema.index({ talentId: 1 });
contractSchema.index({ status: 1 });
contractSchema.index({ endDate: 1 }); // For expiry notifications
contractSchema.index({ startDate: 1, endDate: 1 });

// Update the updatedAt field before saving
contractSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Generate unique contract number before saving
contractSchema.pre('save', async function(next) {
  try {
    // Only generate contract number for new documents
    if (this.isNew && !this.contractNumber) {
      const currentYear = new Date().getFullYear();
      const currentMonth = String(new Date().getMonth() + 1).padStart(2, '0');
      
      // Find the highest contract number for current year-month
      const lastContract = await this.constructor
        .findOne({
          contractNumber: new RegExp(`^CTR-${currentYear}${currentMonth}-`)
        })
        .sort({ contractNumber: -1 });
      
      let sequenceNumber = 1;
      if (lastContract) {
        const lastSequence = parseInt(lastContract.contractNumber.split('-')[2]);
        sequenceNumber = lastSequence + 1;
      }
      
      // Format: CTR-YYYYMM-XXXX (e.g., CTR-202412-0001)
      this.contractNumber = `CTR-${currentYear}${currentMonth}-${String(sequenceNumber).padStart(4, '0')}`;
    }
    
    next();
  } catch (error) {
    next(error);
  }
});

// Validate talent exists and is active
contractSchema.pre('save', async function(next) {
  try {
    if (this.isModified('talentId') || this.isNew) {
      const Talent = mongoose.model('Talent');
      const talent = await Talent.findById(this.talentId);
      
      if (!talent) {
        return next(new Error('Talent not found'));
      }
      
      if (talent.status === 'archived') {
        return next(new Error('Cannot create contract for archived talent'));
      }
    }
    
    next();
  } catch (error) {
    next(error);
  }
});

// Post-save middleware to update talent's contractId
contractSchema.post('save', async function(doc) {
  try {
    if (doc.status === 'active') {
      const Talent = mongoose.model('Talent');
      await Talent.findByIdAndUpdate(doc.talentId, { contractId: doc._id });
    }
  } catch (error) {
    console.error('Error updating talent contract reference:', error);
  }
});

// Static method to find contracts expiring soon
contractSchema.statics.findExpiringContracts = function(daysAhead = 30) {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + daysAhead);
  
  return this.find({
    status: 'active',
    endDate: { 
      $gte: new Date(),
      $lte: futureDate 
    }
  }).populate('talentId', 'name email type');
};

// Static method to find active contracts
contractSchema.statics.findActive = function() {
  return this.find({ status: 'active' });
};

// Static method to search contracts
contractSchema.statics.searchContracts = function(query) {
  const searchRegex = new RegExp(query, 'i');
  
  return this.find({
    $or: [
      { contractNumber: searchRegex }
    ]
  }).populate('talentId', 'name email type');
};

// Instance method to check if contract is expiring soon
contractSchema.methods.isExpiringSoon = function(daysAhead = 30) {
  if (this.status !== 'active') return false;
  
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + daysAhead);
  
  return this.endDate <= futureDate && this.endDate >= new Date();
};

// Instance method to check if contract is expired
contractSchema.methods.isExpired = function() {
  return this.endDate < new Date();
};

// Instance method to renew contract
contractSchema.methods.renewContract = function(newEndDate, updatedTerms = {}) {
  this.endDate = newEndDate;
  this.status = 'renewed';
  
  // Update terms if provided
  if (updatedTerms.commissionRate) {
    this.terms.commissionRate = { ...this.terms.commissionRate, ...updatedTerms.commissionRate };
  }
  if (updatedTerms.minimumHours !== undefined) {
    this.terms.minimumHours = updatedTerms.minimumHours;
  }
  if (updatedTerms.bonusStructure) {
    this.terms.bonusStructure = { ...this.terms.bonusStructure, ...updatedTerms.bonusStructure };
  }
  
  return this.save();
};

// Instance method to terminate contract
contractSchema.methods.terminateContract = function() {
  this.status = 'terminated';
  return this.save();
};

// Virtual for contract duration in days
contractSchema.virtual('durationDays').get(function() {
  const diffTime = Math.abs(this.endDate - this.startDate);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Virtual for remaining days
contractSchema.virtual('remainingDays').get(function() {
  if (this.status !== 'active') return 0;
  
  const now = new Date();
  if (this.endDate < now) return 0;
  
  const diffTime = this.endDate - now;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Virtual for contract age in days
contractSchema.virtual('ageDays').get(function() {
  const now = new Date();
  const diffTime = Math.abs(now - this.startDate);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Ensure virtual fields are serialized
contractSchema.set('toJSON', { virtuals: true });
contractSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Contract', contractSchema);