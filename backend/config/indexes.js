/**
 * Database Indexes Configuration
 * Defines indexes for optimal query performance
 */

const mongoose = require('mongoose');

/**
 * Create database indexes for optimal performance
 */
const createIndexes = async () => {
  try {
    console.log('Creating database indexes...');

    // User indexes
    const User = mongoose.model('User');
    await User.createIndexes([
      { email: 1 }, // Unique index for login
      { username: 1 }, // Unique index for username lookup
      { role: 1 }, // Index for role-based queries
      { isActive: 1 }, // Index for active user queries
      { lastLogin: -1 }, // Index for recent login queries
      { createdAt: -1 } // Index for user creation date
    ]);

    // Talent indexes
    const Talent = mongoose.model('Talent');
    await Talent.createIndexes([
      { email: 1 }, // Unique sparse index for email
      { type: 1 }, // Index for individual/group filtering
      { status: 1 }, // Index for active/inactive filtering
      { parentGroup: 1 }, // Index for group member queries
      { joinDate: -1 }, // Index for join date sorting
      { 'commissionRate.diamond': 1 }, // Index for commission queries
      { 'commissionRate.affiliate': 1 },
      { createdAt: -1 }, // Index for creation date
      { name: 'text' } // Text index for name search
    ]);

    // Contract indexes
    const Contract = mongoose.model('Contract');
    await Contract.createIndexes([
      { contractNumber: 1 }, // Unique index for contract number
      { talentId: 1 }, // Index for talent contracts
      { status: 1 }, // Index for contract status
      { startDate: 1 }, // Index for date range queries
      { endDate: 1 },
      { endDate: 1, status: 1 }, // Compound index for expiry notifications
      { createdAt: -1 }, // Index for creation date
      { createdBy: 1 } // Index for creator queries
    ]);

    // Attendance indexes
    const Attendance = mongoose.model('Attendance');
    await Attendance.createIndexes([
      { talentId: 1, date: -1 }, // Compound index for talent attendance history
      { date: -1 }, // Index for date-based queries
      { status: 1 }, // Index for status filtering
      { talentId: 1, date: 1, status: 1 }, // Compound index for attendance reports
      { createdAt: -1 } // Index for creation date
    ]);

    // Transaction indexes
    const Transaction = mongoose.model('Transaction');
    await Transaction.createIndexes([
      { type: 1 }, // Index for transaction type
      { category: 1 }, // Index for category filtering
      { talentId: 1 }, // Index for talent transactions
      { status: 1 }, // Index for status filtering
      { createdAt: -1 }, // Index for date sorting
      { talentId: 1, createdAt: -1 }, // Compound index for talent transaction history
      { type: 1, createdAt: -1 }, // Compound index for type-based queries
      { category: 1, createdAt: -1 }, // Compound index for category reports
      { createdAt: 1, type: 1, category: 1 }, // Compound index for financial reports
      { referenceNumber: 1 }, // Index for reference number lookup
      { bankAccount: 1 }, // Index for bank account queries
      { 'metadata.productId': 1 }, // Index for product-based queries
      { amount: -1 } // Index for amount-based sorting
    ]);

    // Schedule indexes
    const Schedule = mongoose.model('Schedule');
    await Schedule.createIndexes([
      { startTime: 1 }, // Index for time-based queries
      { endTime: 1 },
      { talentIds: 1 }, // Index for talent schedule queries
      { type: 1 }, // Index for schedule type
      { status: 1 }, // Index for status filtering
      { startTime: 1, endTime: 1 }, // Compound index for time range queries
      { talentIds: 1, startTime: 1 }, // Compound index for conflict detection
      { createdAt: -1 }, // Index for creation date
      { title: 'text', description: 'text' } // Text index for search
    ]);

    // Payroll indexes
    const Payroll = mongoose.model('Payroll');
    await Payroll.createIndexes([
      { talentId: 1 }, // Index for talent payroll
      { 'period.year': 1, 'period.month': 1 }, // Compound index for period queries
      { status: 1 }, // Index for status filtering
      { talentId: 1, 'period.year': -1, 'period.month': -1 }, // Compound index for talent payroll history
      { paidDate: -1 }, // Index for payment date
      { createdAt: -1 }, // Index for creation date
      { totalNet: -1 }, // Index for salary amount sorting
      { createdBy: 1 } // Index for creator queries
    ]);

    // SHU indexes
    const SHU = mongoose.model('SHU');
    await SHU.createIndexes([
      { 'period.year': 1, 'period.month': 1, 'period.type': 1 }, // Compound index for period queries
      { status: 1 }, // Index for status filtering
      { 'distributions.talentId': 1 }, // Index for talent SHU queries
      { createdAt: -1 }, // Index for creation date
      { approvedBy: 1 }, // Index for approver queries
      { totalDistribution: -1 } // Index for distribution amount sorting
    ]);

    // Product indexes (if Product model exists)
    try {
      const Product = mongoose.model('Product');
      await Product.createIndexes([
        { name: 'text', description: 'text' }, // Text index for product search
        { category: 1 }, // Index for category filtering
        { isActive: 1 }, // Index for active products
        { price: 1 }, // Index for price sorting
        { commissionRate: -1 }, // Index for commission rate sorting
        { createdAt: -1 }, // Index for creation date
        { 'metadata.sku': 1 } // Index for SKU lookup
      ]);
    } catch (error) {
      console.log('Product model not found, skipping product indexes');
    }

    console.log('Database indexes created successfully');

  } catch (error) {
    console.error('Error creating database indexes:', error);
    throw error;
  }
};

/**
 * Drop all indexes (useful for development/testing)
 */
const dropIndexes = async () => {
  try {
    console.log('Dropping database indexes...');

    const models = [
      'User', 'Talent', 'Contract', 'Attendance', 
      'Transaction', 'Schedule', 'Payroll', 'SHU'
    ];

    for (const modelName of models) {
      try {
        const Model = mongoose.model(modelName);
        await Model.collection.dropIndexes();
        console.log(`Dropped indexes for ${modelName}`);
      } catch (error) {
        console.log(`No indexes to drop for ${modelName} or model not found`);
      }
    }

    console.log('Database indexes dropped successfully');

  } catch (error) {
    console.error('Error dropping database indexes:', error);
    throw error;
  }
};

/**
 * Get index information for all collections
 */
const getIndexInfo = async () => {
  try {
    const models = [
      'User', 'Talent', 'Contract', 'Attendance', 
      'Transaction', 'Schedule', 'Payroll', 'SHU'
    ];

    const indexInfo = {};

    for (const modelName of models) {
      try {
        const Model = mongoose.model(modelName);
        const indexes = await Model.collection.getIndexes();
        indexInfo[modelName] = indexes;
      } catch (error) {
        indexInfo[modelName] = `Error: ${error.message}`;
      }
    }

    return indexInfo;

  } catch (error) {
    console.error('Error getting index information:', error);
    throw error;
  }
};

/**
 * Analyze query performance
 */
const analyzeQuery = async (Model, query, options = {}) => {
  try {
    const explain = await Model.find(query, null, options).explain('executionStats');
    
    return {
      executionTimeMillis: explain.executionStats.executionTimeMillis,
      totalDocsExamined: explain.executionStats.totalDocsExamined,
      totalDocsReturned: explain.executionStats.totalDocsReturned,
      indexesUsed: explain.executionStats.executionStages?.indexName || 'No index used',
      isEfficient: explain.executionStats.totalDocsExamined <= explain.executionStats.totalDocsReturned * 2
    };

  } catch (error) {
    console.error('Error analyzing query:', error);
    throw error;
  }
};

module.exports = {
  createIndexes,
  dropIndexes,
  getIndexInfo,
  analyzeQuery
};