const mongoose = require('mongoose');

const shuSchema = new mongoose.Schema({
  period: {
    type: {
      type: String,
      enum: ['monthly', 'yearly'],
      required: [true, 'Period type is required']
    },
    month: {
      type: Number,
      min: [1, 'Month must be between 1 and 12'],
      max: [12, 'Month must be between 1 and 12'],
      validate: {
        validator: function(month) {
          // Month is required for monthly type, optional for yearly
          if (this.period.type === 'monthly' && !month) {
            return false;
          }
          return true;
        },
        message: 'Month is required for monthly SHU periods'
      }
    },
    year: {
      type: Number,
      required: [true, 'Year is required'],
      min: [2020, 'Year must be 2020 or later'],
      max: [2100, 'Year must be 2100 or earlier']
    }
  },
  totalRevenue: {
    type: Number,
    required: [true, 'Total revenue is required'],
    min: [0, 'Total revenue cannot be negative']
  },
  totalExpense: {
    type: Number,
    required: [true, 'Total expense is required'],
    min: [0, 'Total expense cannot be negative']
  },
  netProfit: {
    type: Number,
    required: [true, 'Net profit is required']
  },
  distributionRate: {
    type: Number,
    default: 0.6,
    min: [0, 'Distribution rate cannot be negative'],
    max: [1, 'Distribution rate cannot exceed 100%'],
    required: [true, 'Distribution rate is required']
  },
  totalDistribution: {
    type: Number,
    default: 0,
    min: [0, 'Total distribution cannot be negative']
  },
  distributions: [{
    talentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Talent',
      required: [true, 'Talent ID is required for distribution']
    },
    performanceScore: {
      type: Number,
      required: [true, 'Performance score is required'],
      min: [0, 'Performance score cannot be negative'],
      max: [100, 'Performance score cannot exceed 100']
    },
    percentage: {
      type: Number,
      required: [true, 'Distribution percentage is required'],
      min: [0, 'Distribution percentage cannot be negative'],
      max: [1, 'Distribution percentage cannot exceed 100%']
    },
    amount: {
      type: Number,
      required: [true, 'Distribution amount is required'],
      min: [0, 'Distribution amount cannot be negative']
    }
  }],
  status: {
    type: String,
    enum: ['calculated', 'approved', 'distributed'],
    default: 'calculated',
    required: [true, 'SHU status is required']
  },
  // Calculation metadata for transparency
  calculationDetails: {
    totalPerformanceScore: {
      type: Number,
      default: 0
    },
    eligibleTalentsCount: {
      type: Number,
      default: 0
    },
    averagePerformanceScore: {
      type: Number,
      default: 0
    },
    calculationMethod: {
      type: String,
      default: 'performance_weighted',
      enum: ['performance_weighted', 'equal_distribution', 'custom']
    },
    revenueBreakdown: {
      diamondGifts: {
        type: Number,
        default: 0
      },
      affiliateSales: {
        type: Number,
        default: 0
      },
      other: {
        type: Number,
        default: 0
      }
    },
    expenseBreakdown: {
      salaries: {
        type: Number,
        default: 0
      },
      operational: {
        type: Number,
        default: 0
      },
      other: {
        type: Number,
        default: 0
      }
    }
  },
  // Approval tracking
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: {
    type: Date
  },
  distributedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  distributedAt: {
    type: Date
  },
  // Notes and comments
  notes: {
    type: String,
    trim: true,
    maxlength: [1000, 'Notes cannot exceed 1000 characters']
  },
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
shuSchema.index({ 'period.type': 1, 'period.year': 1, 'period.month': 1 }, { unique: true });
shuSchema.index({ status: 1 });
shuSchema.index({ 'period.year': -1, 'period.month': -1 });
shuSchema.index({ createdAt: -1 });
shuSchema.index({ 'distributions.talentId': 1 });

// Update the updatedAt field before saving
shuSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Calculate net profit and total distribution before saving
shuSchema.pre('save', function(next) {
  try {
    // Calculate net profit
    this.netProfit = this.totalRevenue - this.totalExpense;
    
    // Calculate total distribution amount
    this.totalDistribution = Math.max(0, this.netProfit * this.distributionRate);
    
    // Update calculation details
    if (this.distributions && this.distributions.length > 0) {
      this.calculationDetails.eligibleTalentsCount = this.distributions.length;
      this.calculationDetails.totalPerformanceScore = this.distributions.reduce((sum, dist) => sum + dist.performanceScore, 0);
      this.calculationDetails.averagePerformanceScore = this.calculationDetails.totalPerformanceScore / this.distributions.length;
    }
    
    next();
  } catch (error) {
    next(error);
  }
});

// Validate period is not in the future
shuSchema.pre('save', function(next) {
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth() + 1;
  
  if (this.period.type === 'yearly') {
    if (this.period.year > currentYear) {
      return next(new Error('Cannot create SHU for future years'));
    }
  } else if (this.period.type === 'monthly') {
    if (this.period.year > currentYear || 
        (this.period.year === currentYear && this.period.month > currentMonth)) {
      return next(new Error('Cannot create SHU for future periods'));
    }
  }
  
  next();
});

// Validate distributions sum to 100%
shuSchema.pre('save', function(next) {
  if (this.distributions && this.distributions.length > 0) {
    const totalPercentage = this.distributions.reduce((sum, dist) => sum + dist.percentage, 0);
    const tolerance = 0.0001; // Allow small floating point differences
    
    if (Math.abs(totalPercentage - 1) > tolerance) {
      return next(new Error('Distribution percentages must sum to 100%'));
    }
    
    // Validate that distribution amounts match percentages
    const expectedTotalAmount = this.totalDistribution;
    const actualTotalAmount = this.distributions.reduce((sum, dist) => sum + dist.amount, 0);
    
    if (Math.abs(actualTotalAmount - expectedTotalAmount) > 1) { // Allow 1 rupiah difference for rounding
      return next(new Error('Distribution amounts do not match total distribution'));
    }
  }
  
  next();
});

// Static method to calculate SHU for a period
shuSchema.statics.calculateSHUForPeriod = async function(periodType, year, month = null) {
  const Transaction = mongoose.model('Transaction');
  const Payroll = mongoose.model('Payroll');
  const Talent = mongoose.model('Talent');
  
  try {
    // Calculate period dates
    let startDate, endDate;
    
    if (periodType === 'monthly') {
      if (!month) {
        throw new Error('Month is required for monthly SHU calculation');
      }
      startDate = new Date(year, month - 1, 1);
      endDate = new Date(year, month, 0, 23, 59, 59);
    } else if (periodType === 'yearly') {
      startDate = new Date(year, 0, 1);
      endDate = new Date(year, 11, 31, 23, 59, 59);
    } else {
      throw new Error('Invalid period type');
    }
    
    // Calculate total revenue from completed transactions
    const revenueTransactions = await Transaction.find({
      type: { $in: ['diamond_gift', 'affiliate_sale'] },
      status: 'completed',
      createdAt: { $gte: startDate, $lte: endDate }
    });
    
    const revenueBreakdown = {
      diamondGifts: 0,
      affiliateSales: 0,
      other: 0
    };
    
    let totalRevenue = 0;
    revenueTransactions.forEach(transaction => {
      totalRevenue += transaction.amount;
      if (transaction.type === 'diamond_gift') {
        revenueBreakdown.diamondGifts += transaction.amount;
      } else if (transaction.type === 'affiliate_sale') {
        revenueBreakdown.affiliateSales += transaction.amount;
      } else {
        revenueBreakdown.other += transaction.amount;
      }
    });
    
    // Calculate total expenses
    const expenseTransactions = await Transaction.find({
      type: { $in: ['expense', 'salary'] },
      status: 'completed',
      createdAt: { $gte: startDate, $lte: endDate }
    });
    
    const expenseBreakdown = {
      salaries: 0,
      operational: 0,
      other: 0
    };
    
    let totalExpense = 0;
    expenseTransactions.forEach(transaction => {
      totalExpense += transaction.amount;
      if (transaction.type === 'salary') {
        expenseBreakdown.salaries += transaction.amount;
      } else {
        expenseBreakdown.operational += transaction.amount;
      }
    });
    
    // Add payroll expenses
    const payrollQuery = periodType === 'monthly' 
      ? { 'period.year': year, 'period.month': month, status: 'paid' }
      : { 'period.year': year, status: 'paid' };
    
    const payrolls = await Payroll.find(payrollQuery);
    const payrollExpense = payrolls.reduce((sum, payroll) => sum + payroll.totalNet, 0);
    
    totalExpense += payrollExpense;
    expenseBreakdown.salaries += payrollExpense;
    
    // Get active talents for performance calculation
    const activeTalents = await Talent.find({ 
      status: 'active',
      type: 'individual' // Only individual talents get SHU
    });
    
    // Calculate performance scores for each talent
    const talentPerformances = await Promise.all(
      activeTalents.map(async (talent) => {
        // Get talent's revenue for the period
        const talentRevenue = await Transaction.find({
          talentId: talent._id,
          type: { $in: ['diamond_gift', 'affiliate_sale'] },
          status: 'completed',
          createdAt: { $gte: startDate, $lte: endDate }
        });
        
        const diamondCount = talentRevenue
          .filter(t => t.type === 'diamond_gift')
          .reduce((sum, t) => sum + (t.metadata.diamondCount || 0), 0);
        
        const affiliateCount = talentRevenue
          .filter(t => t.type === 'affiliate_sale')
          .length;
        
        const totalRevenue = talentRevenue.reduce((sum, t) => sum + t.amount, 0);
        
        // Get attendance data
        const Attendance = mongoose.model('Attendance');
        const attendanceRecords = await Attendance.find({
          talentId: talent._id,
          date: { $gte: startDate, $lte: endDate },
          status: 'present'
        });
        
        const attendanceDays = attendanceRecords.length;
        const totalHours = attendanceRecords.reduce((sum, record) => sum + (record.totalHours || 0), 0);
        
        // Calculate performance score (0-100)
        // Formula: (revenue weight * 40) + (attendance weight * 30) + (diamond weight * 20) + (affiliate weight * 10)
        const maxRevenue = Math.max(...activeTalents.map(t => 
          revenueTransactions
            .filter(rt => rt.talentId && rt.talentId.toString() === t._id.toString())
            .reduce((sum, rt) => sum + rt.amount, 0)
        ), 1);
        
        const revenueScore = (totalRevenue / maxRevenue) * 40;
        const attendanceScore = Math.min(attendanceDays * 2, 30); // Max 30 points for attendance
        const diamondScore = Math.min(diamondCount * 0.1, 20); // Max 20 points for diamonds
        const affiliateScore = Math.min(affiliateCount * 2, 10); // Max 10 points for affiliate sales
        
        const performanceScore = Math.min(100, revenueScore + attendanceScore + diamondScore + affiliateScore);
        
        return {
          talentId: talent._id,
          performanceScore: Math.round(performanceScore * 100) / 100, // Round to 2 decimal places
          totalRevenue,
          attendanceDays,
          diamondCount,
          affiliateCount
        };
      })
    );
    
    // Filter out talents with zero performance
    const eligibleTalents = talentPerformances.filter(tp => tp.performanceScore > 0);
    
    if (eligibleTalents.length === 0) {
      throw new Error('No eligible talents found for SHU distribution');
    }
    
    // Calculate distribution percentages based on performance scores
    const totalPerformanceScore = eligibleTalents.reduce((sum, tp) => sum + tp.performanceScore, 0);
    
    const distributions = eligibleTalents.map(tp => {
      const percentage = tp.performanceScore / totalPerformanceScore;
      return {
        talentId: tp.talentId,
        performanceScore: tp.performanceScore,
        percentage: Math.round(percentage * 10000) / 10000, // Round to 4 decimal places
        amount: 0 // Will be calculated in pre-save hook
      };
    });
    
    return {
      period: {
        type: periodType,
        year,
        month: periodType === 'monthly' ? month : undefined
      },
      totalRevenue,
      totalExpense,
      distributions,
      calculationDetails: {
        revenueBreakdown,
        expenseBreakdown,
        calculationMethod: 'performance_weighted'
      }
    };
  } catch (error) {
    throw new Error(`Failed to calculate SHU: ${error.message}`);
  }
};

// Static method to get SHU summary for multiple periods
shuSchema.statics.getSHUSummary = async function(year, periodType = 'monthly') {
  const matchConditions = {
    'period.year': year,
    'period.type': periodType
  };
  
  const summary = await this.aggregate([
    { $match: matchConditions },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalRevenue: { $sum: '$totalRevenue' },
        totalExpense: { $sum: '$totalExpense' },
        totalNetProfit: { $sum: '$netProfit' },
        totalDistribution: { $sum: '$totalDistribution' }
      }
    }
  ]);
  
  const result = {
    calculated: { count: 0, totalRevenue: 0, totalExpense: 0, totalNetProfit: 0, totalDistribution: 0 },
    approved: { count: 0, totalRevenue: 0, totalExpense: 0, totalNetProfit: 0, totalDistribution: 0 },
    distributed: { count: 0, totalRevenue: 0, totalExpense: 0, totalNetProfit: 0, totalDistribution: 0 },
    total: { count: 0, totalRevenue: 0, totalExpense: 0, totalNetProfit: 0, totalDistribution: 0 }
  };
  
  summary.forEach(item => {
    result[item._id] = {
      count: item.count,
      totalRevenue: item.totalRevenue,
      totalExpense: item.totalExpense,
      totalNetProfit: item.totalNetProfit,
      totalDistribution: item.totalDistribution
    };
    
    result.total.count += item.count;
    result.total.totalRevenue += item.totalRevenue;
    result.total.totalExpense += item.totalExpense;
    result.total.totalNetProfit += item.totalNetProfit;
    result.total.totalDistribution += item.totalDistribution;
  });
  
  return result;
};

// Static method to find SHU by period
shuSchema.statics.findByPeriod = function(year, month = null, periodType = 'monthly') {
  const query = {
    'period.year': year,
    'period.type': periodType
  };
  
  if (periodType === 'monthly' && month) {
    query['period.month'] = month;
  }
  
  return this.find(query)
    .populate('distributions.talentId', 'name type status')
    .populate('createdBy', 'username')
    .populate('approvedBy', 'username')
    .populate('distributedBy', 'username')
    .sort({ 'period.year': -1, 'period.month': -1 });
};

// Static method to get talent SHU history
shuSchema.statics.getTalentSHUHistory = function(talentId) {
  return this.find({
    'distributions.talentId': talentId,
    status: { $in: ['approved', 'distributed'] }
  })
    .populate('createdBy', 'username')
    .populate('approvedBy', 'username')
    .sort({ 'period.year': -1, 'period.month': -1 });
};

// Instance method to approve SHU
shuSchema.methods.approve = function(approvedByUserId) {
  if (this.status !== 'calculated') {
    throw new Error('Only calculated SHU can be approved');
  }
  
  this.status = 'approved';
  this.approvedBy = approvedByUserId;
  this.approvedAt = new Date();
  
  return this.save();
};

// Instance method to distribute SHU
shuSchema.methods.distribute = async function(distributedByUserId) {
  if (this.status !== 'approved') {
    throw new Error('Only approved SHU can be distributed');
  }
  
  const Transaction = mongoose.model('Transaction');
  
  try {
    // Create SHU transactions for each talent
    const shuTransactions = this.distributions.map(distribution => ({
      type: 'shu',
      category: 'bank', // SHU is typically paid via bank transfer
      amount: distribution.amount,
      description: `SHU Distribution - ${this.periodString}`,
      talentId: distribution.talentId,
      status: 'completed',
      metadata: {
        shuId: this._id,
        performanceScore: distribution.performanceScore,
        distributionPercentage: distribution.percentage,
        notes: `Performance-based SHU distribution for ${this.periodString}`
      },
      createdBy: distributedByUserId
    }));
    
    // Create all transactions
    await Transaction.insertMany(shuTransactions);
    
    // Update SHU status
    this.status = 'distributed';
    this.distributedBy = distributedByUserId;
    this.distributedAt = new Date();
    
    return this.save();
  } catch (error) {
    throw new Error(`Failed to distribute SHU: ${error.message}`);
  }
};

// Instance method to recalculate distributions
shuSchema.methods.recalculateDistributions = function() {
  if (this.status !== 'calculated') {
    throw new Error('Only calculated SHU can be recalculated');
  }
  
  if (!this.distributions || this.distributions.length === 0) {
    throw new Error('No distributions found to recalculate');
  }
  
  // Recalculate amounts based on current total distribution and percentages
  this.distributions.forEach(distribution => {
    distribution.amount = Math.round(this.totalDistribution * distribution.percentage);
  });
  
  return this.save();
};

// Virtual for period string
shuSchema.virtual('periodString').get(function() {
  if (this.period.type === 'yearly') {
    return `Tahun ${this.period.year}`;
  } else {
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    return `${months[this.period.month - 1]} ${this.period.year}`;
  }
});

// Virtual for formatted amounts
shuSchema.virtual('formattedRevenue').get(function() {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR'
  }).format(this.totalRevenue);
});

shuSchema.virtual('formattedExpense').get(function() {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR'
  }).format(this.totalExpense);
});

shuSchema.virtual('formattedNetProfit').get(function() {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR'
  }).format(this.netProfit);
});

shuSchema.virtual('formattedTotalDistribution').get(function() {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR'
  }).format(this.totalDistribution);
});

// Virtual for profit margin
shuSchema.virtual('profitMargin').get(function() {
  if (this.totalRevenue === 0) return 0;
  return Math.round((this.netProfit / this.totalRevenue) * 10000) / 100; // Percentage with 2 decimal places
});

// Ensure virtual fields are serialized
shuSchema.set('toJSON', { virtuals: true });
shuSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('SHU', shuSchema);