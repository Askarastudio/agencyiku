const SHU = require('../models/SHU');
const Talent = require('../models/Talent');
const Transaction = require('../models/Transaction');
const { validationResult } = require('express-validator');

// @desc    Get all SHU records
// @route   GET /api/shu
// @access  Private
exports.getSHUs = async (req, res) => {
  try {
    const { 
      status, 
      year, 
      month, 
      periodType = 'monthly',
      page = 1, 
      limit = 10 
    } = req.query;
    
    // Build query object
    let query = {};
    
    // Filter by status if provided
    if (status && ['calculated', 'approved', 'distributed'].includes(status)) {
      query.status = status;
    }
    
    // Filter by period type
    query['period.type'] = periodType;
    
    // Filter by year if provided
    if (year) {
      query['period.year'] = parseInt(year);
    }
    
    // Filter by month if provided (only for monthly type)
    if (month && periodType === 'monthly') {
      query['period.month'] = parseInt(month);
    }
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Execute query with population
    const shus = await SHU.find(query)
      .populate('distributions.talentId', 'name type status email')
      .populate('createdBy', 'username')
      .populate('approvedBy', 'username')
      .populate('distributedBy', 'username')
      .sort({ 'period.year': -1, 'period.month': -1, createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    // Get total count for pagination
    const total = await SHU.countDocuments(query);
    
    res.status(200).json({
      success: true,
      count: shus.length,
      total,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      },
      data: shus
    });
    
  } catch (error) {
    console.error('Get SHUs error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching SHU records'
    });
  }
};

// @desc    Get single SHU record
// @route   GET /api/shu/:id
// @access  Private
exports.getSHU = async (req, res) => {
  try {
    const shu = await SHU.findById(req.params.id)
      .populate('distributions.talentId', 'name type email phone bankAccount commissionRate')
      .populate('createdBy', 'username email')
      .populate('approvedBy', 'username email')
      .populate('distributedBy', 'username email');
    
    if (!shu) {
      return res.status(404).json({
        success: false,
        error: 'SHU record not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: shu
    });
    
  } catch (error) {
    console.error('Get SHU error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'SHU record not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while fetching SHU record'
    });
  }
};

// @desc    Calculate SHU for a period
// @route   POST /api/shu/calculate
// @access  Private
exports.calculateSHU = async (req, res) => {
  try {
    const { periodType, year, month, distributionRate } = req.body;
    
    if (!periodType || !year) {
      return res.status(400).json({
        success: false,
        error: 'Period type and year are required'
      });
    }
    
    if (periodType === 'monthly' && !month) {
      return res.status(400).json({
        success: false,
        error: 'Month is required for monthly SHU calculation'
      });
    }
    
    // Check if SHU already exists for this period
    const existingQuery = {
      'period.type': periodType,
      'period.year': year
    };
    
    if (periodType === 'monthly') {
      existingQuery['period.month'] = month;
    }
    
    const existingSHU = await SHU.findOne(existingQuery);
    
    if (existingSHU) {
      return res.status(400).json({
        success: false,
        error: 'SHU already exists for this period'
      });
    }
    
    // Calculate SHU using model method
    const calculationData = await SHU.calculateSHUForPeriod(periodType, year, month);
    
    // Override distribution rate if provided
    if (distributionRate !== undefined) {
      calculationData.distributionRate = distributionRate;
    }
    
    // Create SHU with calculated data
    const shuData = {
      ...calculationData,
      createdBy: req.user.id
    };
    
    // Calculate distribution amounts based on percentages
    const totalDistribution = Math.max(0, calculationData.netProfit * (distributionRate || 0.6));
    shuData.distributions = shuData.distributions.map(dist => ({
      ...dist,
      amount: Math.round(totalDistribution * dist.percentage)
    }));
    
    const shu = await SHU.create(shuData);
    
    // Populate the created SHU
    await shu.populate('distributions.talentId', 'name type status');
    await shu.populate('createdBy', 'username');
    
    res.status(201).json({
      success: true,
      message: 'SHU calculated and created successfully',
      data: shu
    });
    
  } catch (error) {
    console.error('Calculate SHU error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server error while calculating SHU'
    });
  }
};

// @desc    Create new SHU record manually
// @route   POST /api/shu
// @access  Private
exports.createSHU = async (req, res) => {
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
    
    const { periodType, year, month } = req.body.period;
    
    // Check if SHU already exists for this period
    const existingQuery = {
      'period.type': periodType,
      'period.year': year
    };
    
    if (periodType === 'monthly') {
      existingQuery['period.month'] = month;
    }
    
    const existingSHU = await SHU.findOne(existingQuery);
    
    if (existingSHU) {
      return res.status(400).json({
        success: false,
        error: 'SHU already exists for this period'
      });
    }
    
    // Add created by user
    req.body.createdBy = req.user.id;
    
    const shu = await SHU.create(req.body);
    
    // Populate the created SHU
    await shu.populate('distributions.talentId', 'name type status');
    await shu.populate('createdBy', 'username');
    
    res.status(201).json({
      success: true,
      data: shu
    });
    
  } catch (error) {
    console.error('Create SHU error:', error);
    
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
      error: 'Server error while creating SHU record'
    });
  }
};

// @desc    Update SHU record
// @route   PUT /api/shu/:id
// @access  Private
exports.updateSHU = async (req, res) => {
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
    
    let shu = await SHU.findById(req.params.id);
    
    if (!shu) {
      return res.status(404).json({
        success: false,
        error: 'SHU record not found'
      });
    }
    
    // Check if SHU can be updated
    if (shu.status === 'distributed') {
      return res.status(400).json({
        success: false,
        error: 'Cannot update distributed SHU'
      });
    }
    
    // Update SHU
    shu = await SHU.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    ).populate('distributions.talentId', 'name type status')
     .populate('createdBy', 'username')
     .populate('approvedBy', 'username')
     .populate('distributedBy', 'username');
    
    res.status(200).json({
      success: true,
      data: shu
    });
    
  } catch (error) {
    console.error('Update SHU error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'SHU record not found'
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
      error: 'Server error while updating SHU record'
    });
  }
};

// @desc    Delete SHU record
// @route   DELETE /api/shu/:id
// @access  Private
exports.deleteSHU = async (req, res) => {
  try {
    const shu = await SHU.findById(req.params.id);
    
    if (!shu) {
      return res.status(404).json({
        success: false,
        error: 'SHU record not found'
      });
    }
    
    // Check if SHU can be deleted
    if (shu.status === 'distributed') {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete distributed SHU'
      });
    }
    
    await SHU.findByIdAndDelete(req.params.id);
    
    res.status(200).json({
      success: true,
      message: 'SHU record deleted successfully',
      data: {}
    });
    
  } catch (error) {
    console.error('Delete SHU error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'SHU record not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while deleting SHU record'
    });
  }
};

// @desc    Approve SHU
// @route   POST /api/shu/:id/approve
// @access  Private
exports.approveSHU = async (req, res) => {
  try {
    const shu = await SHU.findById(req.params.id);
    
    if (!shu) {
      return res.status(404).json({
        success: false,
        error: 'SHU record not found'
      });
    }
    
    await shu.approve(req.user.id);
    
    // Populate and return updated SHU
    await shu.populate('distributions.talentId', 'name type');
    await shu.populate('createdBy', 'username');
    await shu.populate('approvedBy', 'username');
    
    res.status(200).json({
      success: true,
      message: 'SHU approved successfully',
      data: shu
    });
    
  } catch (error) {
    console.error('Approve SHU error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'SHU record not found'
      });
    }
    
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Distribute SHU
// @route   POST /api/shu/:id/distribute
// @access  Private
exports.distributeSHU = async (req, res) => {
  try {
    const shu = await SHU.findById(req.params.id);
    
    if (!shu) {
      return res.status(404).json({
        success: false,
        error: 'SHU record not found'
      });
    }
    
    await shu.distribute(req.user.id);
    
    // Populate and return updated SHU
    await shu.populate('distributions.talentId', 'name type');
    await shu.populate('createdBy', 'username');
    await shu.populate('approvedBy', 'username');
    await shu.populate('distributedBy', 'username');
    
    res.status(200).json({
      success: true,
      message: 'SHU distributed successfully',
      data: shu
    });
    
  } catch (error) {
    console.error('Distribute SHU error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'SHU record not found'
      });
    }
    
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Recalculate SHU distributions
// @route   POST /api/shu/:id/recalculate
// @access  Private
exports.recalculateSHU = async (req, res) => {
  try {
    const shu = await SHU.findById(req.params.id);
    
    if (!shu) {
      return res.status(404).json({
        success: false,
        error: 'SHU record not found'
      });
    }
    
    await shu.recalculateDistributions();
    
    // Populate and return updated SHU
    await shu.populate('distributions.talentId', 'name type');
    
    res.status(200).json({
      success: true,
      message: 'SHU distributions recalculated successfully',
      data: shu
    });
    
  } catch (error) {
    console.error('Recalculate SHU error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'SHU record not found'
      });
    }
    
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get SHU summary for year
// @route   GET /api/shu/summary/:year
// @access  Private
exports.getSHUSummary = async (req, res) => {
  try {
    const { year } = req.params;
    const { periodType = 'monthly' } = req.query;
    
    const summary = await SHU.getSHUSummary(parseInt(year), periodType);
    
    res.status(200).json({
      success: true,
      data: {
        year: parseInt(year),
        periodType,
        summary
      }
    });
    
  } catch (error) {
    console.error('Get SHU summary error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching SHU summary'
    });
  }
};

// @desc    Get SHU records by period
// @route   GET /api/shu/period/:year/:month?
// @access  Private
exports.getSHUByPeriod = async (req, res) => {
  try {
    const { year, month } = req.params;
    const { periodType = 'monthly' } = req.query;
    
    const shus = await SHU.findByPeriod(
      parseInt(year), 
      month ? parseInt(month) : null, 
      periodType
    );
    
    res.status(200).json({
      success: true,
      count: shus.length,
      data: shus
    });
    
  } catch (error) {
    console.error('Get SHU by period error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching SHU records by period'
    });
  }
};

// @desc    Get talent SHU history
// @route   GET /api/shu/talent/:talentId/history
// @access  Private
exports.getTalentSHUHistory = async (req, res) => {
  try {
    const { talentId } = req.params;
    const { limit = 12 } = req.query; // Default to last 12 records
    
    // Validate talent exists
    const talent = await Talent.findById(talentId);
    if (!talent) {
      return res.status(404).json({
        success: false,
        error: 'Talent not found'
      });
    }
    
    const shus = await SHU.getTalentSHUHistory(talentId);
    
    // Limit results
    const limitedSHUs = shus.slice(0, parseInt(limit));
    
    // Calculate summary statistics
    const talentDistributions = limitedSHUs.map(shu => {
      const distribution = shu.distributions.find(d => d.talentId.toString() === talentId);
      return {
        shuId: shu._id,
        period: shu.period,
        periodString: shu.periodString,
        status: shu.status,
        performanceScore: distribution ? distribution.performanceScore : 0,
        percentage: distribution ? distribution.percentage : 0,
        amount: distribution ? distribution.amount : 0,
        totalDistribution: shu.totalDistribution,
        netProfit: shu.netProfit,
        createdAt: shu.createdAt
      };
    });
    
    const summary = {
      totalSHUs: talentDistributions.length,
      totalEarnings: talentDistributions.reduce((sum, d) => sum + d.amount, 0),
      averageEarnings: talentDistributions.length > 0 ? 
        talentDistributions.reduce((sum, d) => sum + d.amount, 0) / talentDistributions.length : 0,
      averagePerformanceScore: talentDistributions.length > 0 ?
        talentDistributions.reduce((sum, d) => sum + d.performanceScore, 0) / talentDistributions.length : 0,
      distributedSHUs: talentDistributions.filter(d => d.status === 'distributed').length,
      pendingSHUs: talentDistributions.filter(d => d.status !== 'distributed').length
    };
    
    res.status(200).json({
      success: true,
      data: {
        talent: {
          id: talent._id,
          name: talent.name,
          type: talent.type
        },
        summary,
        distributions: talentDistributions
      }
    });
    
  } catch (error) {
    console.error('Get talent SHU history error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Talent not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while fetching talent SHU history'
    });
  }
};

// @desc    Get SHU projection for current period
// @route   GET /api/shu/projection/:year/:month?
// @access  Private
exports.getSHUProjection = async (req, res) => {
  try {
    const { year, month } = req.params;
    const { periodType = 'monthly' } = req.query;
    
    // Calculate current period progress
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1;
    
    let periodProgress = 1; // Default to 100% for past periods
    
    if (parseInt(year) === currentYear) {
      if (periodType === 'monthly' && month) {
        const targetMonth = parseInt(month);
        if (targetMonth === currentMonth) {
          // Calculate progress within current month
          const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
          const currentDay = currentDate.getDate();
          periodProgress = currentDay / daysInMonth;
        } else if (targetMonth > currentMonth) {
          periodProgress = 0; // Future month
        }
      } else if (periodType === 'yearly') {
        // Calculate progress within current year
        const startOfYear = new Date(currentYear, 0, 1);
        const endOfYear = new Date(currentYear, 11, 31, 23, 59, 59);
        const daysPassed = (currentDate - startOfYear) / (1000 * 60 * 60 * 24);
        const totalDays = (endOfYear - startOfYear) / (1000 * 60 * 60 * 24);
        periodProgress = daysPassed / totalDays;
      }
    }
    
    // Get actual data for the period so far
    const calculationData = await SHU.calculateSHUForPeriod(periodType, parseInt(year), month ? parseInt(month) : null);
    
    // Project full period based on current progress
    const projectedRevenue = periodProgress > 0 ? calculationData.totalRevenue / periodProgress : calculationData.totalRevenue;
    const projectedExpense = periodProgress > 0 ? calculationData.totalExpense / periodProgress : calculationData.totalExpense;
    const projectedNetProfit = projectedRevenue - projectedExpense;
    const projectedDistribution = Math.max(0, projectedNetProfit * (calculationData.distributionRate || 0.6));
    
    // Calculate projected distributions for talents
    const projectedDistributions = calculationData.distributions.map(dist => ({
      talentId: dist.talentId,
      performanceScore: dist.performanceScore,
      percentage: dist.percentage,
      currentAmount: dist.amount,
      projectedAmount: Math.round(projectedDistribution * dist.percentage)
    }));
    
    res.status(200).json({
      success: true,
      data: {
        period: {
          type: periodType,
          year: parseInt(year),
          month: month ? parseInt(month) : undefined
        },
        periodProgress: Math.round(periodProgress * 10000) / 100, // Percentage with 2 decimal places
        current: {
          revenue: calculationData.totalRevenue,
          expense: calculationData.totalExpense,
          netProfit: calculationData.netProfit,
          distribution: Math.max(0, calculationData.netProfit * (calculationData.distributionRate || 0.6))
        },
        projected: {
          revenue: Math.round(projectedRevenue),
          expense: Math.round(projectedExpense),
          netProfit: Math.round(projectedNetProfit),
          distribution: Math.round(projectedDistribution)
        },
        distributions: projectedDistributions,
        calculationDetails: calculationData.calculationDetails
      }
    });
    
  } catch (error) {
    console.error('Get SHU projection error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server error while calculating SHU projection'
    });
  }
};

// @desc    Get SHU report with detailed breakdown
// @route   GET /api/shu/:id/report
// @access  Private
exports.getSHUReport = async (req, res) => {
  try {
    const shu = await SHU.findById(req.params.id)
      .populate('distributions.talentId', 'name type email phone bankAccount')
      .populate('createdBy', 'username email')
      .populate('approvedBy', 'username email')
      .populate('distributedBy', 'username email');
    
    if (!shu) {
      return res.status(404).json({
        success: false,
        error: 'SHU record not found'
      });
    }
    
    // Get related transactions for transparency
    let startDate, endDate;
    
    if (shu.period.type === 'monthly') {
      startDate = new Date(shu.period.year, shu.period.month - 1, 1);
      endDate = new Date(shu.period.year, shu.period.month, 0, 23, 59, 59);
    } else {
      startDate = new Date(shu.period.year, 0, 1);
      endDate = new Date(shu.period.year, 11, 31, 23, 59, 59);
    }
    
    // Get revenue transactions
    const revenueTransactions = await Transaction.find({
      type: { $in: ['diamond_gift', 'affiliate_sale'] },
      status: 'completed',
      createdAt: { $gte: startDate, $lte: endDate }
    }).populate('talentId', 'name type');
    
    // Get expense transactions
    const expenseTransactions = await Transaction.find({
      type: { $in: ['expense', 'salary'] },
      status: 'completed',
      createdAt: { $gte: startDate, $lte: endDate }
    }).populate('talentId', 'name type');
    
    // Get SHU distribution transactions if distributed
    let distributionTransactions = [];
    if (shu.status === 'distributed') {
      distributionTransactions = await Transaction.find({
        type: 'shu',
        'metadata.shuId': shu._id,
        status: 'completed'
      }).populate('talentId', 'name type');
    }
    
    const report = {
      shu,
      period: {
        startDate,
        endDate,
        periodString: shu.periodString
      },
      transactions: {
        revenue: revenueTransactions,
        expense: expenseTransactions,
        distributions: distributionTransactions
      },
      summary: {
        totalRevenue: shu.totalRevenue,
        totalExpense: shu.totalExpense,
        netProfit: shu.netProfit,
        profitMargin: shu.profitMargin,
        distributionRate: shu.distributionRate,
        totalDistribution: shu.totalDistribution,
        eligibleTalents: shu.distributions.length,
        averageDistribution: shu.distributions.length > 0 ? 
          shu.totalDistribution / shu.distributions.length : 0
      }
    };
    
    res.status(200).json({
      success: true,
      data: report
    });
    
  } catch (error) {
    console.error('Get SHU report error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'SHU record not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while generating SHU report'
    });
  }
};