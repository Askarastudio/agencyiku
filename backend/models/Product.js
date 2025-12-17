const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  productId: {
    type: String,
    required: [true, 'Product ID is required'],
    unique: true,
    trim: true,
    maxlength: [50, 'Product ID cannot exceed 50 characters']
  },
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
    maxlength: [200, 'Product name cannot exceed 200 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Product description cannot exceed 1000 characters']
  },
  category: {
    type: String,
    required: [true, 'Product category is required'],
    trim: true,
    maxlength: [100, 'Product category cannot exceed 100 characters']
  },
  price: {
    type: Number,
    required: [true, 'Product price is required'],
    min: [0, 'Product price cannot be negative']
  },
  commissionRate: {
    type: Number,
    required: [true, 'Commission rate is required'],
    min: [0, 'Commission rate cannot be negative'],
    max: [1, 'Commission rate cannot exceed 100%']
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'discontinued'],
    default: 'active',
    required: [true, 'Product status is required']
  },
  supplier: {
    name: {
      type: String,
      trim: true,
      maxlength: [200, 'Supplier name cannot exceed 200 characters']
    },
    contact: {
      type: String,
      trim: true,
      maxlength: [100, 'Supplier contact cannot exceed 100 characters']
    }
  },
  metadata: {
    // Additional product information
    sku: {
      type: String,
      trim: true,
      maxlength: [50, 'SKU cannot exceed 50 characters']
    },
    weight: {
      type: Number,
      min: [0, 'Weight cannot be negative']
    },
    dimensions: {
      length: Number,
      width: Number,
      height: Number
    },
    tags: [{
      type: String,
      trim: true,
      maxlength: [50, 'Tag cannot exceed 50 characters']
    }],
    imageUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'Image URL cannot exceed 500 characters']
    }
  },
  // Performance tracking
  stats: {
    totalSales: {
      type: Number,
      default: 0,
      min: [0, 'Total sales cannot be negative']
    },
    totalRevenue: {
      type: Number,
      default: 0,
      min: [0, 'Total revenue cannot be negative']
    },
    totalCommission: {
      type: Number,
      default: 0,
      min: [0, 'Total commission cannot be negative']
    },
    averageConversionRate: {
      type: Number,
      default: 0,
      min: [0, 'Average conversion rate cannot be negative'],
      max: [1, 'Average conversion rate cannot exceed 100%']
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
productSchema.index({ productId: 1 }, { unique: true });
productSchema.index({ name: 1 });
productSchema.index({ category: 1, status: 1 });
productSchema.index({ status: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ 'stats.totalSales': -1 });
productSchema.index({ 'stats.totalRevenue': -1 });

// Update the updatedAt field before saving
productSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Validation for commission rate
productSchema.pre('save', function(next) {
  if (this.commissionRate < 0 || this.commissionRate > 1) {
    return next(new Error('Commission rate must be between 0 and 1 (0% to 100%)'));
  }
  next();
});

// Static method to get active products
productSchema.statics.getActiveProducts = function() {
  return this.find({ status: 'active' })
    .sort({ name: 1 });
};

// Static method to get products by category
productSchema.statics.getProductsByCategory = function(category) {
  return this.find({ 
    category: new RegExp(category, 'i'),
    status: 'active'
  })
    .sort({ name: 1 });
};

// Static method to get top performing products
productSchema.statics.getTopPerformingProducts = function(limit = 10) {
  return this.find({ status: 'active' })
    .sort({ 'stats.totalRevenue': -1 })
    .limit(limit);
};

// Static method to search products
productSchema.statics.searchProducts = function(searchTerm) {
  const searchRegex = new RegExp(searchTerm, 'i');
  return this.find({
    $and: [
      { status: 'active' },
      {
        $or: [
          { name: searchRegex },
          { description: searchRegex },
          { category: searchRegex },
          { productId: searchRegex },
          { 'metadata.sku': searchRegex },
          { 'metadata.tags': { $in: [searchRegex] } }
        ]
      }
    ]
  })
    .sort({ name: 1 });
};

// Instance method to update stats
productSchema.methods.updateStats = async function(saleAmount, commissionAmount) {
  this.stats.totalSales += 1;
  this.stats.totalRevenue += saleAmount;
  this.stats.totalCommission += commissionAmount;
  
  // Recalculate average conversion rate based on all transactions
  const Transaction = mongoose.model('Transaction');
  const conversionStats = await Transaction.aggregate([
    {
      $match: {
        'metadata.productId': this.productId,
        type: 'affiliate_sale',
        status: 'completed'
      }
    },
    {
      $group: {
        _id: '$talentId',
        totalSales: { $sum: 1 },
        totalViews: { $sum: { $ifNull: ['$metadata.views', 1] } } // Default to 1 if views not tracked
      }
    },
    {
      $group: {
        _id: null,
        avgConversionRate: {
          $avg: { $divide: ['$totalSales', '$totalViews'] }
        }
      }
    }
  ]);
  
  if (conversionStats.length > 0) {
    this.stats.averageConversionRate = conversionStats[0].avgConversionRate || 0;
  }
  
  return this.save();
};

// Instance method to calculate commission for a sale
productSchema.methods.calculateCommission = function(saleAmount) {
  return saleAmount * this.commissionRate;
};

// Virtual for formatted price
productSchema.virtual('formattedPrice').get(function() {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR'
  }).format(this.price);
});

// Virtual for commission percentage
productSchema.virtual('commissionPercentage').get(function() {
  return (this.commissionRate * 100).toFixed(2) + '%';
});

// Virtual for formatted total revenue
productSchema.virtual('formattedTotalRevenue').get(function() {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR'
  }).format(this.stats.totalRevenue);
});

// Virtual for formatted total commission
productSchema.virtual('formattedTotalCommission').get(function() {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR'
  }).format(this.stats.totalCommission);
});

// Ensure virtual fields are serialized
productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Product', productSchema);