const mongoose = require('mongoose');

const payrollSchema = new mongoose.Schema({
  talentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Talent',
    required: [true, 'Talent ID is required']
  },
  period: {
    month: {
      type: Number,
      required: [true, 'Month is required'],
      min: [1, 'Month must be between 1 and 12'],
      max: [12, 'Month must be between 1 and 12']
    },
    year: {
      type: Number,
      required: [true, 'Year is required'],
      min: [2020, 'Year must be 2020 or later'],
      max: [2100, 'Year must be 2100 or earlier']
    }
  },
  components: {
    baseSalary: {
      type: Number,
      default: 0,
      min: [0, 'Base salary cannot be negative']
    },
    diamondCommission: {
      type: Number,
      default: 0,
      min: [0, 'Diamond commission cannot be negative']
    },
    affiliateCommission: {
      type: Number,
      default: 0,
      min: [0, 'Affiliate commission cannot be negative']
    },
    bonus: {
      type: Number,
      default: 0,
      min: [0, 'Bonus cannot be negative']
    },
    overtime: {
      type: Number,
      default: 0,
      min: [0, 'Overtime cannot be negative']
    },
    deductions: {
      tax: {
        type: Number,
        default: 0,
        min: [0, 'Tax deduction cannot be negative']
      },
      bpjs: {
        type: Number,
        default: 0,
        min: [0, 'BPJS deduction cannot be negative']
      },
      other: {
        type: Number,
        default: 0,
        min: [0, 'Other deductions cannot be negative']
      }
    }
  },
  totalGross: {
    type: Number,
    default: 0,
    min: [0, 'Total gross cannot be negative']
  },
  totalNet: {
    type: Number,
    default: 0,
    min: [0, 'Total net cannot be negative']
  },
  status: {
    type: String,
    enum: ['draft', 'approved', 'paid'],
    default: 'draft',
    required: [true, 'Payroll status is required']
  },
  paidDate: {
    type: Date
  },
  // Additional fields for payroll management
  workingHours: {
    type: Number,
    default: 0,
    min: [0, 'Working hours cannot be negative']
  },
  overtimeHours: {
    type: Number,
    default: 0,
    min: [0, 'Overtime hours cannot be negative']
  },
  hourlyRate: {
    type: Number,
    default: 0,
    min: [0, 'Hourly rate cannot be negative']
  },
  overtimeRate: {
    type: Number,
    default: 0,
    min: [0, 'Overtime rate cannot be negative']
  },
  // Calculation metadata
  calculationDetails: {
    diamondGiftsCount: {
      type: Number,
      default: 0
    },
    affiliateSalesCount: {
      type: Number,
      default: 0
    },
    performanceScore: {
      type: Number,
      default: 0,
      min: [0, 'Performance score cannot be negative'],
      max: [100, 'Performance score cannot exceed 100']
    },
    attendanceDays: {
      type: Number,
      default: 0,
      min: [0, 'Attendance days cannot be negative']
    }
  },
  // Adjustment fields for manual corrections
  adjustments: [{
    type: {
      type: String,
      enum: ['bonus', 'deduction', 'correction'],
      required: true
    },
    amount: {
      type: Number,
      required: true
    },
    description: {
      type: String,
      required: [true, 'Adjustment description is required'],
      trim: true,
      maxlength: [500, 'Adjustment description cannot exceed 500 characters']
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Created by user is required']
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: {
    type: Date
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
payrollSchema.index({ talentId: 1, 'period.year': 1, 'period.month': 1 }, { unique: true });
payrollSchema.index({ status: 1 });
payrollSchema.index({ 'period.year': 1, 'period.month': 1 });
payrollSchema.index({ createdAt: -1 });
payrollSchema.index({ paidDate: -1 });

// Update the updatedAt field before saving
payrollSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Calculate totals before saving
payrollSchema.pre('save', function(next) {
  try {
    // Calculate total gross salary
    this.totalGross = this.components.baseSalary + 
                     this.components.diamondCommission + 
                     this.components.affiliateCommission + 
                     this.components.bonus + 
                     this.components.overtime;
    
    // Add adjustments to gross
    if (this.adjustments && this.adjustments.length > 0) {
      const adjustmentTotal = this.adjustments.reduce((total, adj) => {
        if (adj.type === 'bonus' || adj.type === 'correction') {
          return total + adj.amount;
        } else if (adj.type === 'deduction') {
          return total - adj.amount;
        }
        return total;
      }, 0);
      this.totalGross += adjustmentTotal;
    }
    
    // Calculate total deductions
    const totalDeductions = this.components.deductions.tax + 
                           this.components.deductions.bpjs + 
                           this.components.deductions.other;
    
    // Calculate total net salary
    this.totalNet = Math.max(0, this.totalGross - totalDeductions);
    
    next();
  } catch (error) {
    next(error);
  }
});

// Validate talent exists and is active
payrollSchema.pre('save', async function(next) {
  try {
    if (this.isModified('talentId') || this.isNew) {
      const Talent = mongoose.model('Talent');
      const talent = await Talent.findById(this.talentId);
      
      if (!talent) {
        return next(new Error('Associated talent not found'));
      }
      
      if (talent.status === 'archived') {
        return next(new Error('Cannot create payroll for archived talent'));
      }
    }
    
    next();
  } catch (error) {
    next(error);
  }
});

// Validate period is not in the future
payrollSchema.pre('save', function(next) {
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth() + 1;
  
  if (this.period.year > currentYear || 
      (this.period.year === currentYear && this.period.month > currentMonth)) {
    return next(new Error('Cannot create payroll for future periods'));
  }
  
  next();
});

// Static method to calculate payroll for a talent and period
payrollSchema.statics.calculatePayrollForTalent = async function(talentId, year, month) {
  const Talent = mongoose.model('Talent');
  const Transaction = mongoose.model('Transaction');
  const Attendance = mongoose.model('Attendance');
  
  try {
    // Get talent information
    const talent = await Talent.findById(talentId);
    if (!talent) {
      throw new Error('Talent not found');
    }
    
    // Calculate period dates
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);
    
    // Get revenue transactions for the period
    const revenueTransactions = await Transaction.find({
      talentId: talentId,
      type: { $in: ['diamond_gift', 'affiliate_sale'] },
      status: 'completed',
      createdAt: { $gte: startDate, $lte: endDate }
    });
    
    // Calculate commissions
    let diamondCommission = 0;
    let affiliateCommission = 0;
    let diamondGiftsCount = 0;
    let affiliateSalesCount = 0;
    
    revenueTransactions.forEach(transaction => {
      if (transaction.type === 'diamond_gift') {
        diamondCommission += transaction.amount * talent.commissionRate.diamond;
        diamondGiftsCount++;
      } else if (transaction.type === 'affiliate_sale') {
        affiliateCommission += transaction.amount * talent.commissionRate.affiliate;
        affiliateSalesCount++;
      }
    });
    
    // Get attendance data for the period
    const attendanceRecords = await Attendance.find({
      talentId: talentId,
      date: { $gte: startDate, $lte: endDate },
      status: 'present'
    });
    
    const totalWorkingHours = attendanceRecords.reduce((total, record) => {
      return total + (record.totalHours || 0);
    }, 0);
    
    const attendanceDays = attendanceRecords.length;
    
    // Calculate base salary (if talent has hourly rate)
    const baseSalary = talent.hourlyRate ? (totalWorkingHours * talent.hourlyRate) : 0;
    
    // Calculate overtime (hours above 8 per day)
    const standardHoursPerDay = 8;
    const standardHours = attendanceDays * standardHoursPerDay;
    const overtimeHours = Math.max(0, totalWorkingHours - standardHours);
    const overtime = talent.overtimeRate ? (overtimeHours * talent.overtimeRate) : 0;
    
    // Calculate performance score (simplified)
    const performanceScore = Math.min(100, 
      (diamondGiftsCount * 2) + 
      (affiliateSalesCount * 3) + 
      (attendanceDays * 1)
    );
    
    // Calculate tax and BPJS (simplified Indonesian rates)
    const grossSalary = baseSalary + diamondCommission + affiliateCommission + overtime;
    const taxRate = grossSalary > 4500000 ? 0.05 : 0; // 5% tax if above 4.5M
    const bpjsRate = 0.01; // 1% BPJS
    
    const tax = grossSalary * taxRate;
    const bpjs = grossSalary * bpjsRate;
    
    return {
      components: {
        baseSalary: Math.round(baseSalary),
        diamondCommission: Math.round(diamondCommission),
        affiliateCommission: Math.round(affiliateCommission),
        bonus: 0,
        overtime: Math.round(overtime),
        deductions: {
          tax: Math.round(tax),
          bpjs: Math.round(bpjs),
          other: 0
        }
      },
      workingHours: totalWorkingHours,
      overtimeHours: overtimeHours,
      calculationDetails: {
        diamondGiftsCount,
        affiliateSalesCount,
        performanceScore,
        attendanceDays
      }
    };
  } catch (error) {
    throw new Error(`Failed to calculate payroll: ${error.message}`);
  }
};

// Static method to get payroll summary for a period
payrollSchema.statics.getPayrollSummary = async function(year, month) {
  const matchConditions = {
    'period.year': year,
    'period.month': month
  };
  
  const summary = await this.aggregate([
    { $match: matchConditions },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalGross: { $sum: '$totalGross' },
        totalNet: { $sum: '$totalNet' }
      }
    }
  ]);
  
  const result = {
    draft: { count: 0, totalGross: 0, totalNet: 0 },
    approved: { count: 0, totalGross: 0, totalNet: 0 },
    paid: { count: 0, totalGross: 0, totalNet: 0 },
    total: { count: 0, totalGross: 0, totalNet: 0 }
  };
  
  summary.forEach(item => {
    result[item._id] = {
      count: item.count,
      totalGross: item.totalGross,
      totalNet: item.totalNet
    };
    
    result.total.count += item.count;
    result.total.totalGross += item.totalGross;
    result.total.totalNet += item.totalNet;
  });
  
  return result;
};

// Static method to find payrolls by status
payrollSchema.statics.findByStatus = function(status) {
  return this.find({ status })
    .populate('talentId', 'name type status')
    .populate('createdBy', 'username')
    .populate('approvedBy', 'username')
    .sort({ 'period.year': -1, 'period.month': -1 });
};

// Static method to find payrolls for a specific period
payrollSchema.statics.findByPeriod = function(year, month) {
  return this.find({ 
    'period.year': year, 
    'period.month': month 
  })
    .populate('talentId', 'name type status')
    .populate('createdBy', 'username')
    .populate('approvedBy', 'username')
    .sort({ totalGross: -1 });
};

// Instance method to approve payroll
payrollSchema.methods.approve = function(approvedByUserId) {
  if (this.status !== 'draft') {
    throw new Error('Only draft payrolls can be approved');
  }
  
  this.status = 'approved';
  this.approvedBy = approvedByUserId;
  this.approvedAt = new Date();
  
  return this.save();
};

// Instance method to mark as paid
payrollSchema.methods.markAsPaid = function() {
  if (this.status !== 'approved') {
    throw new Error('Only approved payrolls can be marked as paid');
  }
  
  this.status = 'paid';
  this.paidDate = new Date();
  
  return this.save();
};

// Instance method to add adjustment
payrollSchema.methods.addAdjustment = function(type, amount, description, createdByUserId) {
  if (this.status === 'paid') {
    throw new Error('Cannot add adjustments to paid payrolls');
  }
  
  this.adjustments.push({
    type,
    amount,
    description,
    createdBy: createdByUserId
  });
  
  return this.save();
};

// Instance method to generate payslip data
payrollSchema.methods.generatePayslipData = async function() {
  await this.populate('talentId', 'name email phone bankAccount');
  await this.populate('createdBy', 'username');
  await this.populate('approvedBy', 'username');
  
  return {
    payrollId: this._id,
    talent: this.talentId,
    period: this.period,
    components: this.components,
    totalGross: this.totalGross,
    totalNet: this.totalNet,
    workingHours: this.workingHours,
    overtimeHours: this.overtimeHours,
    calculationDetails: this.calculationDetails,
    adjustments: this.adjustments,
    status: this.status,
    paidDate: this.paidDate,
    createdBy: this.createdBy,
    approvedBy: this.approvedBy,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt
  };
};

// Virtual for period string
payrollSchema.virtual('periodString').get(function() {
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  return `${months[this.period.month - 1]} ${this.period.year}`;
});

// Virtual for formatted gross amount
payrollSchema.virtual('formattedGross').get(function() {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR'
  }).format(this.totalGross);
});

// Virtual for formatted net amount
payrollSchema.virtual('formattedNet').get(function() {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR'
  }).format(this.totalNet);
});

// Virtual for total deductions
payrollSchema.virtual('totalDeductions').get(function() {
  return this.components.deductions.tax + 
         this.components.deductions.bpjs + 
         this.components.deductions.other;
});

// Virtual for adjustment total
payrollSchema.virtual('adjustmentTotal').get(function() {
  if (!this.adjustments || this.adjustments.length === 0) return 0;
  
  return this.adjustments.reduce((total, adj) => {
    if (adj.type === 'bonus' || adj.type === 'correction') {
      return total + adj.amount;
    } else if (adj.type === 'deduction') {
      return total - adj.amount;
    }
    return total;
  }, 0);
});

// Ensure virtual fields are serialized
payrollSchema.set('toJSON', { virtuals: true });
payrollSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Payroll', payrollSchema);