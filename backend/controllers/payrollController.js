const Payroll = require('../models/Payroll');
const Talent = require('../models/Talent');
const Transaction = require('../models/Transaction');
const { validationResult } = require('express-validator');

// @desc    Get all payrolls
// @route   GET /api/payroll
// @access  Private
exports.getPayrolls = async (req, res) => {
  try {
    const { 
      status, 
      year, 
      month, 
      talentId, 
      page = 1, 
      limit = 10 
    } = req.query;
    
    // Build query object
    let query = {};
    
    // Filter by status if provided
    if (status && ['draft', 'approved', 'paid'].includes(status)) {
      query.status = status;
    }
    
    // Filter by period if provided
    if (year) {
      query['period.year'] = parseInt(year);
    }
    if (month) {
      query['period.month'] = parseInt(month);
    }
    
    // Filter by talent if provided
    if (talentId) {
      query.talentId = talentId;
    }
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Execute query with population
    const payrolls = await Payroll.find(query)
      .populate('talentId', 'name type status email')
      .populate('createdBy', 'username')
      .populate('approvedBy', 'username')
      .sort({ 'period.year': -1, 'period.month': -1, createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    // Get total count for pagination
    const total = await Payroll.countDocuments(query);
    
    res.status(200).json({
      success: true,
      count: payrolls.length,
      total,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      },
      data: payrolls
    });
    
  } catch (error) {
    console.error('Get payrolls error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching payrolls'
    });
  }
};

// @desc    Get single payroll
// @route   GET /api/payroll/:id
// @access  Private
exports.getPayroll = async (req, res) => {
  try {
    const payroll = await Payroll.findById(req.params.id)
      .populate('talentId', 'name type email phone bankAccount commissionRate')
      .populate('createdBy', 'username email')
      .populate('approvedBy', 'username email')
      .populate('adjustments.createdBy', 'username');
    
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: payroll
    });
    
  } catch (error) {
    console.error('Get payroll error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while fetching payroll'
    });
  }
};

// @desc    Create new payroll
// @route   POST /api/payroll
// @access  Private
exports.createPayroll = async (req, res) => {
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
    
    const { talentId, year, month } = req.body;
    
    // Check if payroll already exists for this talent and period
    const existingPayroll = await Payroll.findOne({
      talentId,
      'period.year': year,
      'period.month': month
    });
    
    if (existingPayroll) {
      return res.status(400).json({
        success: false,
        error: 'Payroll already exists for this talent and period'
      });
    }
    
    // Add created by user
    req.body.createdBy = req.user.id;
    req.body.period = { year, month };
    
    const payroll = await Payroll.create(req.body);
    
    // Populate the created payroll
    await payroll.populate('talentId', 'name type status');
    await payroll.populate('createdBy', 'username');
    
    res.status(201).json({
      success: true,
      data: payroll
    });
    
  } catch (error) {
    console.error('Create payroll error:', error);
    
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
      error: 'Server error while creating payroll'
    });
  }
};

// @desc    Calculate payroll for talent and period
// @route   POST /api/payroll/calculate
// @access  Private
exports.calculatePayroll = async (req, res) => {
  try {
    const { talentId, year, month } = req.body;
    
    if (!talentId || !year || !month) {
      return res.status(400).json({
        success: false,
        error: 'Talent ID, year, and month are required'
      });
    }
    
    // Check if payroll already exists
    const existingPayroll = await Payroll.findOne({
      talentId,
      'period.year': year,
      'period.month': month
    });
    
    if (existingPayroll) {
      return res.status(400).json({
        success: false,
        error: 'Payroll already exists for this talent and period'
      });
    }
    
    // Calculate payroll using model method
    const calculationData = await Payroll.calculatePayrollForTalent(talentId, year, month);
    
    // Create payroll with calculated data
    const payrollData = {
      talentId,
      period: { year, month },
      ...calculationData,
      createdBy: req.user.id
    };
    
    const payroll = await Payroll.create(payrollData);
    
    // Populate the created payroll
    await payroll.populate('talentId', 'name type status');
    await payroll.populate('createdBy', 'username');
    
    res.status(201).json({
      success: true,
      message: 'Payroll calculated and created successfully',
      data: payroll
    });
    
  } catch (error) {
    console.error('Calculate payroll error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server error while calculating payroll'
    });
  }
};

// @desc    Bulk calculate payrolls for all active talents
// @route   POST /api/payroll/bulk-calculate
// @access  Private
exports.bulkCalculatePayroll = async (req, res) => {
  try {
    const { year, month } = req.body;
    
    if (!year || !month) {
      return res.status(400).json({
        success: false,
        error: 'Year and month are required'
      });
    }
    
    // Get all active talents
    const talents = await Talent.findActive();
    
    const results = {
      success: [],
      errors: [],
      skipped: []
    };
    
    // Process each talent
    for (const talent of talents) {
      try {
        // Check if payroll already exists
        const existingPayroll = await Payroll.findOne({
          talentId: talent._id,
          'period.year': year,
          'period.month': month
        });
        
        if (existingPayroll) {
          results.skipped.push({
            talentId: talent._id,
            talentName: talent.name,
            reason: 'Payroll already exists'
          });
          continue;
        }
        
        // Calculate and create payroll
        const calculationData = await Payroll.calculatePayrollForTalent(talent._id, year, month);
        
        const payrollData = {
          talentId: talent._id,
          period: { year, month },
          ...calculationData,
          createdBy: req.user.id
        };
        
        const payroll = await Payroll.create(payrollData);
        
        results.success.push({
          talentId: talent._id,
          talentName: talent.name,
          payrollId: payroll._id,
          totalNet: payroll.totalNet
        });
        
      } catch (error) {
        results.errors.push({
          talentId: talent._id,
          talentName: talent.name,
          error: error.message
        });
      }
    }
    
    res.status(200).json({
      success: true,
      message: 'Bulk payroll calculation completed',
      data: {
        summary: {
          total: talents.length,
          successful: results.success.length,
          errors: results.errors.length,
          skipped: results.skipped.length
        },
        results
      }
    });
    
  } catch (error) {
    console.error('Bulk calculate payroll error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while bulk calculating payrolls'
    });
  }
};

// @desc    Update payroll
// @route   PUT /api/payroll/:id
// @access  Private
exports.updatePayroll = async (req, res) => {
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
    
    let payroll = await Payroll.findById(req.params.id);
    
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    // Check if payroll can be updated
    if (payroll.status === 'paid') {
      return res.status(400).json({
        success: false,
        error: 'Cannot update paid payroll'
      });
    }
    
    // Update payroll
    payroll = await Payroll.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    ).populate('talentId', 'name type status')
     .populate('createdBy', 'username')
     .populate('approvedBy', 'username');
    
    res.status(200).json({
      success: true,
      data: payroll
    });
    
  } catch (error) {
    console.error('Update payroll error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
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
      error: 'Server error while updating payroll'
    });
  }
};

// @desc    Delete payroll
// @route   DELETE /api/payroll/:id
// @access  Private
exports.deletePayroll = async (req, res) => {
  try {
    const payroll = await Payroll.findById(req.params.id);
    
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    // Check if payroll can be deleted
    if (payroll.status === 'paid') {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete paid payroll'
      });
    }
    
    await Payroll.findByIdAndDelete(req.params.id);
    
    res.status(200).json({
      success: true,
      message: 'Payroll deleted successfully',
      data: {}
    });
    
  } catch (error) {
    console.error('Delete payroll error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while deleting payroll'
    });
  }
};

// @desc    Approve payroll
// @route   POST /api/payroll/:id/approve
// @access  Private
exports.approvePayroll = async (req, res) => {
  try {
    const payroll = await Payroll.findById(req.params.id);
    
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    await payroll.approve(req.user.id);
    
    // Populate and return updated payroll
    await payroll.populate('talentId', 'name type');
    await payroll.populate('createdBy', 'username');
    await payroll.populate('approvedBy', 'username');
    
    res.status(200).json({
      success: true,
      message: 'Payroll approved successfully',
      data: payroll
    });
    
  } catch (error) {
    console.error('Approve payroll error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Mark payroll as paid
// @route   POST /api/payroll/:id/pay
// @access  Private
exports.markAsPaid = async (req, res) => {
  try {
    const payroll = await Payroll.findById(req.params.id);
    
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    await payroll.markAsPaid();
    
    // Create salary transaction
    await Transaction.create({
      type: 'salary',
      category: 'kas_besar',
      amount: payroll.totalNet,
      description: `Salary payment for ${payroll.talentId.name} - ${payroll.periodString}`,
      talentId: payroll.talentId._id,
      status: 'completed',
      metadata: {
        payrollId: payroll._id,
        period: payroll.period
      },
      createdBy: req.user.id
    });
    
    // Populate and return updated payroll
    await payroll.populate('talentId', 'name type');
    await payroll.populate('createdBy', 'username');
    await payroll.populate('approvedBy', 'username');
    
    res.status(200).json({
      success: true,
      message: 'Payroll marked as paid successfully',
      data: payroll
    });
    
  } catch (error) {
    console.error('Mark as paid error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Add adjustment to payroll
// @route   POST /api/payroll/:id/adjustments
// @access  Private
exports.addAdjustment = async (req, res) => {
  try {
    const { type, amount, description } = req.body;
    
    if (!type || !amount || !description) {
      return res.status(400).json({
        success: false,
        error: 'Type, amount, and description are required'
      });
    }
    
    if (!['bonus', 'deduction', 'correction'].includes(type)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid adjustment type'
      });
    }
    
    const payroll = await Payroll.findById(req.params.id);
    
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    await payroll.addAdjustment(type, amount, description, req.user.id);
    
    // Populate and return updated payroll
    await payroll.populate('talentId', 'name type');
    await payroll.populate('adjustments.createdBy', 'username');
    
    res.status(200).json({
      success: true,
      message: 'Adjustment added successfully',
      data: payroll
    });
    
  } catch (error) {
    console.error('Add adjustment error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get payroll summary for period
// @route   GET /api/payroll/summary/:year/:month
// @access  Private
exports.getPayrollSummary = async (req, res) => {
  try {
    const { year, month } = req.params;
    
    const summary = await Payroll.getPayrollSummary(parseInt(year), parseInt(month));
    
    res.status(200).json({
      success: true,
      data: {
        period: {
          year: parseInt(year),
          month: parseInt(month)
        },
        summary
      }
    });
    
  } catch (error) {
    console.error('Get payroll summary error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching payroll summary'
    });
  }
};

// @desc    Get payrolls by status
// @route   GET /api/payroll/status/:status
// @access  Private
exports.getPayrollsByStatus = async (req, res) => {
  try {
    const { status } = req.params;
    
    if (!['draft', 'approved', 'paid'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status'
      });
    }
    
    const payrolls = await Payroll.findByStatus(status);
    
    res.status(200).json({
      success: true,
      count: payrolls.length,
      data: payrolls
    });
    
  } catch (error) {
    console.error('Get payrolls by status error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching payrolls by status'
    });
  }
};

// @desc    Get payrolls for period
// @route   GET /api/payroll/period/:year/:month
// @access  Private
exports.getPayrollsForPeriod = async (req, res) => {
  try {
    const { year, month } = req.params;
    
    const payrolls = await Payroll.findByPeriod(parseInt(year), parseInt(month));
    
    res.status(200).json({
      success: true,
      count: payrolls.length,
      data: payrolls
    });
    
  } catch (error) {
    console.error('Get payrolls for period error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching payrolls for period'
    });
  }
};

// @desc    Generate payslip
// @route   GET /api/payroll/:id/payslip
// @access  Private
exports.generatePayslip = async (req, res) => {
  try {
    const payroll = await Payroll.findById(req.params.id);
    
    if (!payroll) {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    const payslipData = await payroll.generatePayslipData();
    
    res.status(200).json({
      success: true,
      data: payslipData
    });
    
  } catch (error) {
    console.error('Generate payslip error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Payroll not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while generating payslip'
    });
  }
};

// @desc    Get talent payroll history
// @route   GET /api/payroll/talent/:talentId/history
// @access  Private
exports.getTalentPayrollHistory = async (req, res) => {
  try {
    const { talentId } = req.params;
    const { limit = 12 } = req.query; // Default to last 12 months
    
    // Validate talent exists
    const talent = await Talent.findById(talentId);
    if (!talent) {
      return res.status(404).json({
        success: false,
        error: 'Talent not found'
      });
    }
    
    const payrolls = await Payroll.find({ talentId })
      .populate('createdBy', 'username')
      .populate('approvedBy', 'username')
      .sort({ 'period.year': -1, 'period.month': -1 })
      .limit(parseInt(limit));
    
    // Calculate summary statistics
    const summary = {
      totalPayrolls: payrolls.length,
      totalEarnings: payrolls.reduce((sum, p) => sum + p.totalNet, 0),
      averageEarnings: payrolls.length > 0 ? payrolls.reduce((sum, p) => sum + p.totalNet, 0) / payrolls.length : 0,
      paidPayrolls: payrolls.filter(p => p.status === 'paid').length,
      pendingPayrolls: payrolls.filter(p => p.status !== 'paid').length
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
        payrolls
      }
    });
    
  } catch (error) {
    console.error('Get talent payroll history error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Talent not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while fetching talent payroll history'
    });
  }
};