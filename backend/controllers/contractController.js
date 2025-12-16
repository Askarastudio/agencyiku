const Contract = require('../models/Contract');
const Talent = require('../models/Talent');
const { validationResult } = require('express-validator');
const notificationService = require('../services/notificationService');

// @desc    Get all contracts
// @route   GET /api/contracts
// @access  Private
exports.getContracts = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 10, expiring } = req.query;
    
    // Build query object
    let query = {};
    
    // Filter by status if provided
    if (status && ['active', 'expired', 'renewed', 'terminated'].includes(status)) {
      query.status = status;
    }
    
    // Handle expiring contracts filter
    if (expiring === 'true') {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);
      query.status = 'active';
      query.endDate = { 
        $gte: new Date(),
        $lte: futureDate 
      };
    }
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Execute query with population
    let contractsQuery = Contract.find(query)
      .populate('talentId', 'name email type status')
      .populate('createdBy', 'username email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    // If search is provided, we need to do a more complex query
    if (search) {
      // First find talents matching the search
      const talents = await Talent.find({
        $or: [
          { name: new RegExp(search, 'i') },
          { email: new RegExp(search, 'i') }
        ]
      }).select('_id');
      
      const talentIds = talents.map(t => t._id);
      
      // Then find contracts by contract number or talent IDs
      query = {
        ...query,
        $or: [
          { contractNumber: new RegExp(search, 'i') },
          { talentId: { $in: talentIds } }
        ]
      };
      
      contractsQuery = Contract.find(query)
        .populate('talentId', 'name email type status')
        .populate('createdBy', 'username email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit));
    }
    
    const contracts = await contractsQuery;
    
    // Get total count for pagination
    const total = await Contract.countDocuments(query);
    
    res.status(200).json({
      success: true,
      count: contracts.length,
      total,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      },
      data: contracts
    });
    
  } catch (error) {
    console.error('Get contracts error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching contracts'
    });
  }
};

// @desc    Get single contract
// @route   GET /api/contracts/:id
// @access  Private
exports.getContract = async (req, res) => {
  try {
    const contract = await Contract.findById(req.params.id)
      .populate('talentId', 'name email type status phone bankAccount')
      .populate('createdBy', 'username email');
    
    if (!contract) {
      return res.status(404).json({
        success: false,
        error: 'Contract not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: contract
    });
    
  } catch (error) {
    console.error('Get contract error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Contract not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while fetching contract'
    });
  }
};

// @desc    Create new contract
// @route   POST /api/contracts
// @access  Private
exports.createContract = async (req, res) => {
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
    
    // Add the user who created the contract
    req.body.createdBy = req.user.id;
    
    const contract = await Contract.create(req.body);
    
    // Populate the created contract
    await contract.populate('talentId', 'name email type status');
    await contract.populate('createdBy', 'username email');
    
    res.status(201).json({
      success: true,
      data: contract
    });
    
  } catch (error) {
    console.error('Create contract error:', error);
    
    // Handle mongoose validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: messages
      });
    }
    
    // Handle duplicate key errors
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        error: 'Contract number already exists'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while creating contract'
    });
  }
};

// @desc    Update contract
// @route   PUT /api/contracts/:id
// @access  Private
exports.updateContract = async (req, res) => {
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
    
    let contract = await Contract.findById(req.params.id);
    
    if (!contract) {
      return res.status(404).json({
        success: false,
        error: 'Contract not found'
      });
    }
    
    // Prevent updating contract number
    if (req.body.contractNumber && req.body.contractNumber !== contract.contractNumber) {
      return res.status(400).json({
        success: false,
        error: 'Contract number cannot be modified'
      });
    }
    
    // Update contract
    contract = await Contract.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    ).populate('talentId', 'name email type status')
     .populate('createdBy', 'username email');
    
    res.status(200).json({
      success: true,
      data: contract
    });
    
  } catch (error) {
    console.error('Update contract error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Contract not found'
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
      error: 'Server error while updating contract'
    });
  }
};

// @desc    Delete contract
// @route   DELETE /api/contracts/:id
// @access  Private
exports.deleteContract = async (req, res) => {
  try {
    const contract = await Contract.findById(req.params.id);
    
    if (!contract) {
      return res.status(404).json({
        success: false,
        error: 'Contract not found'
      });
    }
    
    // Only allow deletion of terminated or expired contracts
    if (contract.status === 'active') {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete active contract. Terminate it first.'
      });
    }
    
    await Contract.findByIdAndDelete(req.params.id);
    
    res.status(200).json({
      success: true,
      message: 'Contract deleted successfully',
      data: {}
    });
    
  } catch (error) {
    console.error('Delete contract error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Contract not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while deleting contract'
    });
  }
};

// @desc    Renew contract
// @route   POST /api/contracts/:id/renew
// @access  Private
exports.renewContract = async (req, res) => {
  try {
    const { newEndDate, updatedTerms } = req.body;
    
    if (!newEndDate) {
      return res.status(400).json({
        success: false,
        error: 'New end date is required for contract renewal'
      });
    }
    
    const contract = await Contract.findById(req.params.id);
    
    if (!contract) {
      return res.status(404).json({
        success: false,
        error: 'Contract not found'
      });
    }
    
    if (contract.status !== 'active') {
      return res.status(400).json({
        success: false,
        error: 'Only active contracts can be renewed'
      });
    }
    
    // Validate new end date
    const newEnd = new Date(newEndDate);
    if (newEnd <= new Date()) {
      return res.status(400).json({
        success: false,
        error: 'New end date must be in the future'
      });
    }
    
    // Renew the contract
    await contract.renewContract(newEnd, updatedTerms);
    
    // Populate and return updated contract
    await contract.populate('talentId', 'name email type status');
    await contract.populate('createdBy', 'username email');
    
    res.status(200).json({
      success: true,
      message: 'Contract renewed successfully',
      data: contract
    });
    
  } catch (error) {
    console.error('Renew contract error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Contract not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while renewing contract'
    });
  }
};

// @desc    Terminate contract
// @route   POST /api/contracts/:id/terminate
// @access  Private
exports.terminateContract = async (req, res) => {
  try {
    const contract = await Contract.findById(req.params.id);
    
    if (!contract) {
      return res.status(404).json({
        success: false,
        error: 'Contract not found'
      });
    }
    
    if (contract.status !== 'active') {
      return res.status(400).json({
        success: false,
        error: 'Only active contracts can be terminated'
      });
    }
    
    // Terminate the contract
    await contract.terminateContract();
    
    // Remove contract reference from talent
    await Talent.findByIdAndUpdate(contract.talentId, { $unset: { contractId: 1 } });
    
    // Populate and return updated contract
    await contract.populate('talentId', 'name email type status');
    await contract.populate('createdBy', 'username email');
    
    res.status(200).json({
      success: true,
      message: 'Contract terminated successfully',
      data: contract
    });
    
  } catch (error) {
    console.error('Terminate contract error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Contract not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while terminating contract'
    });
  }
};

// @desc    Get expiring contracts
// @route   GET /api/contracts/expiring
// @access  Private
exports.getExpiringContracts = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const daysAhead = parseInt(days);
    
    if (daysAhead < 1 || daysAhead > 365) {
      return res.status(400).json({
        success: false,
        error: 'Days ahead must be between 1 and 365'
      });
    }
    
    const expiringContracts = await Contract.findExpiringContracts(daysAhead);
    
    res.status(200).json({
      success: true,
      count: expiringContracts.length,
      data: expiringContracts
    });
    
  } catch (error) {
    console.error('Get expiring contracts error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching expiring contracts'
    });
  }
};

// @desc    Search contracts
// @route   GET /api/contracts/search
// @access  Private
exports.searchContracts = async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Search query must be at least 2 characters long'
      });
    }
    
    // Search by contract number
    const contractResults = await Contract.searchContracts(q.trim());
    
    // Also search by talent name
    const talents = await Talent.find({
      name: new RegExp(q.trim(), 'i'),
      status: { $ne: 'archived' }
    }).select('_id');
    
    const talentIds = talents.map(t => t._id);
    const talentContractResults = await Contract.find({
      talentId: { $in: talentIds }
    }).populate('talentId', 'name email type status');
    
    // Combine and deduplicate results
    const allResults = [...contractResults, ...talentContractResults];
    const uniqueResults = allResults.filter((contract, index, self) => 
      index === self.findIndex(c => c._id.toString() === contract._id.toString())
    );
    
    res.status(200).json({
      success: true,
      count: uniqueResults.length,
      data: uniqueResults
    });
    
  } catch (error) {
    console.error('Search contracts error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while searching contracts'
    });
  }
};

// @desc    Get contract statistics
// @route   GET /api/contracts/stats
// @access  Private
exports.getContractStats = async (req, res) => {
  try {
    const stats = await Contract.aggregate([
      {
        $group: {
          _id: null,
          totalContracts: { $sum: 1 },
          activeContracts: {
            $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
          },
          expiredContracts: {
            $sum: { $cond: [{ $eq: ['$status', 'expired'] }, 1, 0] }
          },
          renewedContracts: {
            $sum: { $cond: [{ $eq: ['$status', 'renewed'] }, 1, 0] }
          },
          terminatedContracts: {
            $sum: { $cond: [{ $eq: ['$status', 'terminated'] }, 1, 0] }
          }
        }
      }
    ]);
    
    // Get expiring contracts count
    const expiringContracts = await Contract.findExpiringContracts(30);
    
    const result = stats[0] || {
      totalContracts: 0,
      activeContracts: 0,
      expiredContracts: 0,
      renewedContracts: 0,
      terminatedContracts: 0
    };
    
    result.expiringContracts = expiringContracts.length;
    
    res.status(200).json({
      success: true,
      data: result
    });
    
  } catch (error) {
    console.error('Get contract stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching contract statistics'
    });
  }
};

// @desc    Get contracts by talent
// @route   GET /api/contracts/talent/:talentId
// @access  Private
exports.getContractsByTalent = async (req, res) => {
  try {
    const { talentId } = req.params;
    
    // Verify talent exists
    const talent = await Talent.findById(talentId);
    if (!talent) {
      return res.status(404).json({
        success: false,
        error: 'Talent not found'
      });
    }
    
    const contracts = await Contract.find({ talentId })
      .populate('createdBy', 'username email')
      .sort({ createdAt: -1 });
    
    res.status(200).json({
      success: true,
      count: contracts.length,
      data: contracts
    });
    
  } catch (error) {
    console.error('Get contracts by talent error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Invalid talent ID'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while fetching contracts by talent'
    });
  }
};

// @desc    Update contract status (for batch operations)
// @route   PATCH /api/contracts/batch-status
// @access  Private
exports.updateContractStatus = async (req, res) => {
  try {
    const { contractIds, status } = req.body;
    
    if (!contractIds || !Array.isArray(contractIds) || contractIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Contract IDs array is required'
      });
    }
    
    if (!['active', 'expired', 'renewed', 'terminated'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status'
      });
    }
    
    const result = await Contract.updateMany(
      { _id: { $in: contractIds } },
      { status, updatedAt: new Date() }
    );
    
    res.status(200).json({
      success: true,
      message: `Updated ${result.modifiedCount} contracts`,
      data: {
        matchedCount: result.matchedCount,
        modifiedCount: result.modifiedCount
      }
    });
    
  } catch (error) {
    console.error('Update contract status error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while updating contract status'
    });
  }
};

// @desc    Get contract notifications
// @route   GET /api/contracts/notifications
// @access  Private
exports.getContractNotifications = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const daysAhead = parseInt(days);
    
    if (daysAhead < 1 || daysAhead > 365) {
      return res.status(400).json({
        success: false,
        error: 'Days ahead must be between 1 and 365'
      });
    }
    
    const notifications = await notificationService.getAllContractNotifications(daysAhead);
    
    res.status(200).json({
      success: true,
      data: notifications
    });
    
  } catch (error) {
    console.error('Get contract notifications error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching contract notifications'
    });
  }
};

// @desc    Get notification summary
// @route   GET /api/contracts/notifications/summary
// @access  Private
exports.getNotificationSummary = async (req, res) => {
  try {
    const summary = await notificationService.getNotificationSummary();
    
    res.status(200).json({
      success: true,
      data: summary
    });
    
  } catch (error) {
    console.error('Get notification summary error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching notification summary'
    });
  }
};

// @desc    Update expired contract statuses
// @route   POST /api/contracts/update-expired
// @access  Private (Admin only)
exports.updateExpiredStatuses = async (req, res) => {
  try {
    const result = await notificationService.updateExpiredContractStatuses();
    
    res.status(200).json({
      success: true,
      message: `Updated ${result.modifiedCount} expired contracts`,
      data: result
    });
    
  } catch (error) {
    console.error('Update expired statuses error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while updating expired contract statuses'
    });
  }
};