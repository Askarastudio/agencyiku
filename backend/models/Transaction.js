const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['diamond_gift', 'affiliate_sale', 'salary', 'shu', 'expense', 'bank_transfer', 'cash_in', 'cash_out'],
    required: [true, 'Transaction type is required']
  },
  category: {
    type: String,
    enum: ['kas_besar', 'kas_kecil', 'bank'],
    required: [true, 'Transaction category is required']
  },
  amount: {
    type: Number,
    required: [true, 'Transaction amount is required'],
    min: [0, 'Transaction amount cannot be negative']
  },
  description: {
    type: String,
    required: [true, 'Transaction description is required'],
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  talentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Talent',
    sparse: true // Allows null for non-talent transactions
  },
  bankAccount: {
    type: String,
    trim: true,
    maxlength: [100, 'Bank account cannot exceed 100 characters']
  },
  referenceNumber: {
    type: String,
    trim: true,
    maxlength: [50, 'Reference number cannot exceed 50 characters']
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'cancelled'],
    default: 'pending',
    required: [true, 'Transaction status is required']
  },
  metadata: {
    // For diamond_gift transactions
    diamondCount: {
      type: Number,
      min: [0, 'Diamond count cannot be negative']
    },
    diamondValue: {
      type: Number,
      min: [0, 'Diamond value cannot be negative']
    },
    // For affiliate_sale transactions
    productId: {
      type: String,
      trim: true
    },
    productName: {
      type: String,
      trim: true,
      maxlength: [200, 'Product name cannot exceed 200 characters']
    },
    saleQuantity: {
      type: Number,
      min: [1, 'Sale quantity must be at least 1'],
      default: 1
    },
    unitPrice: {
      type: Number,
      min: [0, 'Unit price cannot be negative']
    },
    // Commission calculation fields
    commissionRate: {
      type: Number,
      min: [0, 'Commission rate cannot be negative'],
      max: [1, 'Commission rate cannot exceed 100%']
    },
    commissionAmount: {
      type: Number,
      min: [0, 'Commission amount cannot be negative']
    },
    // For diamond to rupiah conversion
    conversionRate: {
      type: Number,
      min: [0, 'Conversion rate cannot be negative']
    },
    // Performance tracking for affiliate sales
    views: {
      type: Number,
      min: [0, 'Views cannot be negative'],
      default: 0
    },
    clicks: {
      type: Number,
      min: [0, 'Clicks cannot be negative'],
      default: 0
    },
    conversionRatePercent: {
      type: Number,
      min: [0, 'Conversion rate cannot be negative'],
      max: [100, 'Conversion rate cannot exceed 100%']
    },
    // For bank transfers
    sourceBankAccount: {
      type: String,
      trim: true
    },
    destinationBankAccount: {
      type: String,
      trim: true
    },
    // For cash transactions requiring approval
    approvalRequired: {
      type: Boolean,
      default: false
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    approvedAt: {
      type: Date
    },
    // Additional metadata for different transaction types
    notes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Notes cannot exceed 1000 characters']
    },
    // Live streaming session info for diamond gifts
    streamSessionId: {
      type: String,
      trim: true
    },
    streamDate: {
      type: Date
    },
    // Affiliate campaign tracking
    campaignId: {
      type: String,
      trim: true
    },
    campaignName: {
      type: String,
      trim: true,
      maxlength: [200, 'Campaign name cannot exceed 200 characters']
    }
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
transactionSchema.index({ type: 1, status: 1 });
transactionSchema.index({ category: 1, status: 1 });
transactionSchema.index({ talentId: 1, type: 1 });
transactionSchema.index({ createdAt: -1 });
transactionSchema.index({ bankAccount: 1 });
transactionSchema.index({ referenceNumber: 1 }, { sparse: true });
transactionSchema.index({ 'metadata.approvalRequired': 1, status: 1 });

// Update the updatedAt field before saving
transactionSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Validation for transaction type and category combinations
transactionSchema.pre('save', function(next) {
  try {
    // Bank transfers must have bank category
    if (this.type === 'bank_transfer' && this.category !== 'bank') {
      return next(new Error('Bank transfers must have bank category'));
    }
    
    // Cash transactions must have kas_besar or kas_kecil category
    if (['cash_in', 'cash_out', 'expense'].includes(this.type) && this.category === 'bank') {
      return next(new Error('Cash transactions cannot have bank category'));
    }
    
    // Diamond gifts and affiliate sales should have talent
    if (['diamond_gift', 'affiliate_sale'].includes(this.type) && !this.talentId) {
      return next(new Error('Diamond gifts and affiliate sales must have associated talent'));
    }
    
    // Bank transfers require bank account information
    if (this.type === 'bank_transfer' && !this.bankAccount) {
      return next(new Error('Bank transfers must specify bank account'));
    }
    
    // Diamond gifts require diamond count and conversion rate
    if (this.type === 'diamond_gift') {
      if (!this.metadata.diamondCount || this.metadata.diamondCount <= 0) {
        return next(new Error('Diamond gifts must have valid diamond count'));
      }
      if (!this.metadata.conversionRate || this.metadata.conversionRate <= 0) {
        return next(new Error('Diamond gifts must have valid conversion rate'));
      }
      
      // Calculate diamond value and commission automatically
      this.metadata.diamondValue = this.metadata.diamondCount * this.metadata.conversionRate;
      
      // Get talent commission rate from contract or default
      if (this.talentId && (!this.metadata.commissionRate || this.metadata.commissionRate === 0)) {
        // Will be populated from talent's contract in pre-save hook
      }
      
      // Calculate commission amount
      if (this.metadata.commissionRate) {
        this.metadata.commissionAmount = this.metadata.diamondValue * this.metadata.commissionRate;
        this.amount = this.metadata.commissionAmount; // Transaction amount is the commission
      }
    }
    
    // Affiliate sales require product information
    if (this.type === 'affiliate_sale') {
      if (!this.metadata.productId) {
        return next(new Error('Affiliate sales must have product ID'));
      }
      if (!this.metadata.unitPrice || this.metadata.unitPrice <= 0) {
        return next(new Error('Affiliate sales must have valid unit price'));
      }
      if (!this.metadata.saleQuantity || this.metadata.saleQuantity <= 0) {
        return next(new Error('Affiliate sales must have valid sale quantity'));
      }
      
      // Calculate total sale amount
      const totalSaleAmount = this.metadata.unitPrice * this.metadata.saleQuantity;
      
      // Calculate commission amount
      if (this.metadata.commissionRate) {
        this.metadata.commissionAmount = totalSaleAmount * this.metadata.commissionRate;
        this.amount = this.metadata.commissionAmount; // Transaction amount is the commission
      }
      
      // Calculate conversion rate if views are provided
      if (this.metadata.views > 0) {
        this.metadata.conversionRatePercent = (1 / this.metadata.views) * 100;
      }
    }
    
    // Cash transactions above certain limit require approval
    if (['cash_out', 'expense'].includes(this.type) && this.category === 'kas_kecil') {
      const SMALL_CASH_LIMIT = 1000000; // 1 million rupiah
      if (this.amount > SMALL_CASH_LIMIT) {
        this.metadata.approvalRequired = true;
      }
    }
    
    next();
  } catch (error) {
    next(error);
  }
});

// Validate talent exists and populate commission rates
transactionSchema.pre('save', async function(next) {
  try {
    if (this.talentId && (this.isModified('talentId') || this.isNew)) {
      const Talent = mongoose.model('Talent');
      const talent = await Talent.findById(this.talentId).populate('contractId');
      
      if (!talent) {
        return next(new Error('Associated talent not found'));
      }
      
      if (talent.status === 'archived') {
        return next(new Error('Cannot create transaction for archived talent'));
      }
      
      // Populate commission rates for diamond gifts and affiliate sales
      if (this.type === 'diamond_gift' && (!this.metadata.commissionRate || this.metadata.commissionRate === 0)) {
        // Get commission rate from contract or talent default
        if (talent.contractId && talent.contractId.terms && talent.contractId.terms.commissionRate) {
          this.metadata.commissionRate = talent.contractId.terms.commissionRate.diamond || talent.commissionRate.diamond || 0.5;
        } else {
          this.metadata.commissionRate = talent.commissionRate.diamond || 0.5;
        }
      }
      
      if (this.type === 'affiliate_sale' && (!this.metadata.commissionRate || this.metadata.commissionRate === 0)) {
        // First try to get from product, then from contract, then from talent default
        if (this.metadata.productId) {
          try {
            const Product = mongoose.model('Product');
            const product = await Product.findOne({ productId: this.metadata.productId });
            if (product) {
              this.metadata.commissionRate = product.commissionRate;
              this.metadata.productName = product.name;
            }
          } catch (productError) {
            // If Product model doesn't exist yet, fall back to talent rates
            if (talent.contractId && talent.contractId.terms && talent.contractId.terms.commissionRate) {
              this.metadata.commissionRate = talent.contractId.terms.commissionRate.affiliate || talent.commissionRate.affiliate || 0.3;
            } else {
              this.metadata.commissionRate = talent.commissionRate.affiliate || 0.3;
            }
          }
        } else {
          // Fall back to talent/contract rates
          if (talent.contractId && talent.contractId.terms && talent.contractId.terms.commissionRate) {
            this.metadata.commissionRate = talent.contractId.terms.commissionRate.affiliate || talent.commissionRate.affiliate || 0.3;
          } else {
            this.metadata.commissionRate = talent.commissionRate.affiliate || 0.3;
          }
        }
      }
    }
    
    next();
  } catch (error) {
    next(error);
  }
});

// Static method to calculate balance for a category
transactionSchema.statics.calculateBalance = async function(category, bankAccount = null) {
  const matchConditions = { 
    category,
    status: 'completed'
  };
  
  // For bank category, filter by specific bank account if provided
  if (category === 'bank' && bankAccount) {
    matchConditions.bankAccount = bankAccount;
  }
  
  const result = await this.aggregate([
    { $match: matchConditions },
    {
      $group: {
        _id: null,
        totalIn: {
          $sum: {
            $cond: [
              { $in: ['$type', ['cash_in', 'diamond_gift', 'affiliate_sale', 'bank_transfer']] },
              '$amount',
              0
            ]
          }
        },
        totalOut: {
          $sum: {
            $cond: [
              { $in: ['$type', ['cash_out', 'expense', 'salary', 'shu']] },
              '$amount',
              0
            ]
          }
        }
      }
    },
    {
      $project: {
        balance: { $subtract: ['$totalIn', '$totalOut'] },
        totalIn: 1,
        totalOut: 1
      }
    }
  ]);
  
  return result.length > 0 ? result[0] : { balance: 0, totalIn: 0, totalOut: 0 };
};

// Static method to get transactions by period
transactionSchema.statics.getTransactionsByPeriod = function(startDate, endDate, filters = {}) {
  const matchConditions = {
    createdAt: {
      $gte: startDate,
      $lte: endDate
    },
    ...filters
  };
  
  return this.find(matchConditions)
    .populate('talentId', 'name type')
    .populate('createdBy', 'username')
    .sort({ createdAt: -1 });
};

// Static method to find transactions requiring approval
transactionSchema.statics.findPendingApprovals = function() {
  return this.find({
    'metadata.approvalRequired': true,
    status: 'pending',
    'metadata.approvedBy': { $exists: false }
  })
    .populate('talentId', 'name type')
    .populate('createdBy', 'username')
    .sort({ createdAt: -1 });
};

// Static method to get revenue summary for talent
transactionSchema.statics.getTalentRevenueSummary = async function(talentId, startDate, endDate) {
  const matchConditions = {
    talentId: new mongoose.Types.ObjectId(talentId),
    type: { $in: ['diamond_gift', 'affiliate_sale'] },
    status: 'completed'
  };
  
  if (startDate && endDate) {
    matchConditions.createdAt = {
      $gte: startDate,
      $lte: endDate
    };
  }
  
  const result = await this.aggregate([
    { $match: matchConditions },
    {
      $group: {
        _id: '$type',
        totalAmount: { $sum: '$amount' },
        totalCommission: { $sum: '$metadata.commissionAmount' },
        totalCount: { $sum: 1 },
        totalDiamonds: {
          $sum: {
            $cond: [
              { $eq: ['$type', 'diamond_gift'] },
              '$metadata.diamondCount',
              0
            ]
          }
        },
        totalDiamondValue: {
          $sum: {
            $cond: [
              { $eq: ['$type', 'diamond_gift'] },
              '$metadata.diamondValue',
              0
            ]
          }
        },
        totalSaleQuantity: {
          $sum: {
            $cond: [
              { $eq: ['$type', 'affiliate_sale'] },
              '$metadata.saleQuantity',
              0
            ]
          }
        },
        totalSaleValue: {
          $sum: {
            $cond: [
              { $eq: ['$type', 'affiliate_sale'] },
              { $multiply: ['$metadata.unitPrice', '$metadata.saleQuantity'] },
              0
            ]
          }
        }
      }
    }
  ]);
  
  const summary = {
    diamond_gift: { 
      totalAmount: 0, 
      totalCommission: 0,
      totalCount: 0, 
      totalDiamonds: 0,
      totalDiamondValue: 0
    },
    affiliate_sale: { 
      totalAmount: 0, 
      totalCommission: 0,
      totalCount: 0,
      totalSaleQuantity: 0,
      totalSaleValue: 0
    }
  };
  
  result.forEach(item => {
    if (item._id === 'diamond_gift') {
      summary.diamond_gift = {
        totalAmount: item.totalAmount,
        totalCommission: item.totalCommission,
        totalCount: item.totalCount,
        totalDiamonds: item.totalDiamonds,
        totalDiamondValue: item.totalDiamondValue
      };
    } else if (item._id === 'affiliate_sale') {
      summary.affiliate_sale = {
        totalAmount: item.totalAmount,
        totalCommission: item.totalCommission,
        totalCount: item.totalCount,
        totalSaleQuantity: item.totalSaleQuantity,
        totalSaleValue: item.totalSaleValue
      };
    }
  });
  
  return summary;
};

// Static method to get diamond gift statistics
transactionSchema.statics.getDiamondGiftStats = async function(filters = {}) {
  const matchConditions = {
    type: 'diamond_gift',
    status: 'completed',
    ...filters
  };
  
  return await this.aggregate([
    { $match: matchConditions },
    {
      $group: {
        _id: {
          talentId: '$talentId',
          date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }
        },
        totalDiamonds: { $sum: '$metadata.diamondCount' },
        totalValue: { $sum: '$metadata.diamondValue' },
        totalCommission: { $sum: '$metadata.commissionAmount' },
        sessionCount: { $sum: 1 },
        avgDiamondsPerSession: { $avg: '$metadata.diamondCount' }
      }
    },
    {
      $lookup: {
        from: 'talents',
        localField: '_id.talentId',
        foreignField: '_id',
        as: 'talent'
      }
    },
    {
      $unwind: '$talent'
    },
    {
      $sort: { '_id.date': -1, 'totalValue': -1 }
    }
  ]);
};

// Static method to get affiliate sale statistics
transactionSchema.statics.getAffiliateSaleStats = async function(filters = {}) {
  const matchConditions = {
    type: 'affiliate_sale',
    status: 'completed',
    ...filters
  };
  
  return await this.aggregate([
    { $match: matchConditions },
    {
      $group: {
        _id: {
          productId: '$metadata.productId',
          talentId: '$talentId'
        },
        totalSales: { $sum: '$metadata.saleQuantity' },
        totalRevenue: { $sum: { $multiply: ['$metadata.unitPrice', '$metadata.saleQuantity'] } },
        totalCommission: { $sum: '$metadata.commissionAmount' },
        transactionCount: { $sum: 1 },
        avgCommissionRate: { $avg: '$metadata.commissionRate' },
        totalViews: { $sum: '$metadata.views' },
        totalClicks: { $sum: '$metadata.clicks' }
      }
    },
    {
      $lookup: {
        from: 'talents',
        localField: '_id.talentId',
        foreignField: '_id',
        as: 'talent'
      }
    },
    {
      $unwind: '$talent'
    },
    {
      $addFields: {
        conversionRate: {
          $cond: [
            { $gt: ['$totalViews', 0] },
            { $divide: ['$transactionCount', '$totalViews'] },
            0
          ]
        }
      }
    },
    {
      $sort: { 'totalRevenue': -1 }
    }
  ]);
};

// Static method to get revenue trends
transactionSchema.statics.getRevenueTrends = async function(period = 'daily', startDate, endDate) {
  const matchConditions = {
    type: { $in: ['diamond_gift', 'affiliate_sale'] },
    status: 'completed'
  };
  
  if (startDate && endDate) {
    matchConditions.createdAt = {
      $gte: startDate,
      $lte: endDate
    };
  }
  
  let dateFormat;
  switch (period) {
    case 'hourly':
      dateFormat = '%Y-%m-%d %H:00';
      break;
    case 'daily':
      dateFormat = '%Y-%m-%d';
      break;
    case 'weekly':
      dateFormat = '%Y-W%U';
      break;
    case 'monthly':
      dateFormat = '%Y-%m';
      break;
    default:
      dateFormat = '%Y-%m-%d';
  }
  
  return await this.aggregate([
    { $match: matchConditions },
    {
      $group: {
        _id: {
          period: { $dateToString: { format: dateFormat, date: '$createdAt' } },
          type: '$type'
        },
        totalRevenue: { $sum: '$metadata.commissionAmount' },
        totalCount: { $sum: 1 },
        totalDiamonds: {
          $sum: {
            $cond: [
              { $eq: ['$type', 'diamond_gift'] },
              '$metadata.diamondCount',
              0
            ]
          }
        },
        totalSales: {
          $sum: {
            $cond: [
              { $eq: ['$type', 'affiliate_sale'] },
              '$metadata.saleQuantity',
              0
            ]
          }
        }
      }
    },
    {
      $sort: { '_id.period': 1, '_id.type': 1 }
    }
  ]);
};

// Instance method to approve transaction
transactionSchema.methods.approve = function(approvedByUserId) {
  if (!this.metadata.approvalRequired) {
    throw new Error('This transaction does not require approval');
  }
  
  if (this.metadata.approvedBy) {
    throw new Error('Transaction has already been approved');
  }
  
  this.metadata.approvedBy = approvedByUserId;
  this.metadata.approvedAt = new Date();
  this.status = 'completed';
  
  return this.save();
};

// Instance method to reject transaction
transactionSchema.methods.reject = function() {
  if (!this.metadata.approvalRequired) {
    throw new Error('This transaction does not require approval');
  }
  
  this.status = 'cancelled';
  return this.save();
};

// Instance method to complete transaction
transactionSchema.methods.complete = function() {
  if (this.metadata.approvalRequired && !this.metadata.approvedBy) {
    throw new Error('Transaction requires approval before completion');
  }
  
  this.status = 'completed';
  return this.save();
};

// Virtual for formatted amount
transactionSchema.virtual('formattedAmount').get(function() {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR'
  }).format(this.amount);
});

// Virtual for transaction direction (in/out)
transactionSchema.virtual('direction').get(function() {
  const inTypes = ['cash_in', 'diamond_gift', 'affiliate_sale', 'bank_transfer'];
  return inTypes.includes(this.type) ? 'in' : 'out';
});

// Virtual for approval status
transactionSchema.virtual('approvalStatus').get(function() {
  if (!this.metadata.approvalRequired) return 'not_required';
  if (this.metadata.approvedBy) return 'approved';
  if (this.status === 'cancelled') return 'rejected';
  return 'pending';
});

// Virtual for formatted commission amount
transactionSchema.virtual('formattedCommissionAmount').get(function() {
  if (!this.metadata.commissionAmount) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR'
  }).format(this.metadata.commissionAmount);
});

// Virtual for formatted diamond value
transactionSchema.virtual('formattedDiamondValue').get(function() {
  if (!this.metadata.diamondValue) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR'
  }).format(this.metadata.diamondValue);
});

// Virtual for commission rate percentage
transactionSchema.virtual('commissionRatePercentage').get(function() {
  if (!this.metadata.commissionRate) return '0%';
  return (this.metadata.commissionRate * 100).toFixed(2) + '%';
});

// Virtual for total sale value (for affiliate sales)
transactionSchema.virtual('totalSaleValue').get(function() {
  if (this.type !== 'affiliate_sale' || !this.metadata.unitPrice || !this.metadata.saleQuantity) {
    return 0;
  }
  return this.metadata.unitPrice * this.metadata.saleQuantity;
});

// Virtual for formatted total sale value
transactionSchema.virtual('formattedTotalSaleValue').get(function() {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR'
  }).format(this.totalSaleValue);
});

// Ensure virtual fields are serialized
transactionSchema.set('toJSON', { virtuals: true });
transactionSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Transaction', transactionSchema);