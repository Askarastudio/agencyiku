const Talent = require('../models/Talent');
const { validationResult } = require('express-validator');

// @desc    Get all talents
// @route   GET /api/talents
// @access  Private
exports.getTalents = async (req, res) => {
  try {
    const { type, status, search, page = 1, limit = 10 } = req.query;
    
    // Build query object
    let query = {};
    
    // Filter by type if provided
    if (type && ['individual', 'group'].includes(type)) {
      query.type = type;
    }
    
    // Filter by status if provided
    if (status && ['active', 'inactive', 'archived'].includes(status)) {
      query.status = status;
    } else {
      // By default, exclude archived talents
      query.status = { $ne: 'archived' };
    }
    
    // Search by name if provided
    if (search) {
      query.$text = { $search: search };
    }
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Execute query with population
    const talents = await Talent.find(query)
      .populate('parentGroup', 'name type')
      .populate('groupMembers', 'name email phone status')
      .populate('contractId', 'contractNumber status startDate endDate')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    // Get total count for pagination
    const total = await Talent.countDocuments(query);
    
    res.status(200).json({
      success: true,
      count: talents.length,
      total,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      },
      data: talents
    });
    
  } catch (error) {
    console.error('Get talents error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching talents'
    });
  }
};

// @desc    Get single talent
// @route   GET /api/talents/:id
// @access  Private
exports.getTalent = async (req, res) => {
  try {
    const talent = await Talent.findById(req.params.id)
      .populate('parentGroup', 'name type')
      .populate('groupMembers', 'name email phone status')
      .populate('contractId', 'contractNumber status startDate endDate');
    
    if (!talent) {
      return res.status(404).json({
        success: false,
        error: 'Talent not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: talent
    });
    
  } catch (error) {
    console.error('Get talent error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Talent not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while fetching talent'
    });
  }
};

// @desc    Create new talent
// @route   POST /api/talents
// @access  Private
exports.createTalent = async (req, res) => {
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
    
    const talent = await Talent.create(req.body);
    
    // Populate the created talent
    await talent.populate('parentGroup', 'name type');
    await talent.populate('groupMembers', 'name email phone status');
    
    res.status(201).json({
      success: true,
      data: talent
    });
    
  } catch (error) {
    console.error('Create talent error:', error);
    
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
      const field = Object.keys(error.keyValue)[0];
      return res.status(400).json({
        success: false,
        error: `Talent with this ${field} already exists`
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while creating talent'
    });
  }
};

// @desc    Update talent
// @route   PUT /api/talents/:id
// @access  Private
exports.updateTalent = async (req, res) => {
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
    
    let talent = await Talent.findById(req.params.id);
    
    if (!talent) {
      return res.status(404).json({
        success: false,
        error: 'Talent not found'
      });
    }
    
    // Update talent
    talent = await Talent.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    ).populate('parentGroup', 'name type')
     .populate('groupMembers', 'name email phone status')
     .populate('contractId', 'contractNumber status startDate endDate');
    
    res.status(200).json({
      success: true,
      data: talent
    });
    
  } catch (error) {
    console.error('Update talent error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Talent not found'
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
    
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue)[0];
      return res.status(400).json({
        success: false,
        error: `Talent with this ${field} already exists`
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while updating talent'
    });
  }
};

// @desc    Delete talent (soft delete - archive)
// @route   DELETE /api/talents/:id
// @access  Private
exports.deleteTalent = async (req, res) => {
  try {
    const talent = await Talent.findById(req.params.id);
    
    if (!talent) {
      return res.status(404).json({
        success: false,
        error: 'Talent not found'
      });
    }
    
    // Soft delete by archiving
    await talent.archive();
    
    res.status(200).json({
      success: true,
      message: 'Talent archived successfully',
      data: {}
    });
    
  } catch (error) {
    console.error('Delete talent error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Talent not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while archiving talent'
    });
  }
};

// @desc    Get talents by type
// @route   GET /api/talents/type/:type
// @access  Private
exports.getTalentsByType = async (req, res) => {
  try {
    const { type } = req.params;
    
    if (!['individual', 'group'].includes(type)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid talent type. Must be individual or group'
      });
    }
    
    const talents = await Talent.findByType(type)
      .populate('parentGroup', 'name type')
      .populate('groupMembers', 'name email phone status')
      .sort({ name: 1 });
    
    res.status(200).json({
      success: true,
      count: talents.length,
      data: talents
    });
    
  } catch (error) {
    console.error('Get talents by type error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching talents by type'
    });
  }
};

// @desc    Get individual talents without group
// @route   GET /api/talents/individuals/ungrouped
// @access  Private
exports.getUngroupedIndividuals = async (req, res) => {
  try {
    const talents = await Talent.findIndividualsWithoutGroup()
      .sort({ name: 1 });
    
    res.status(200).json({
      success: true,
      count: talents.length,
      data: talents
    });
    
  } catch (error) {
    console.error('Get ungrouped individuals error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching ungrouped individuals'
    });
  }
};

// @desc    Add member to group
// @route   POST /api/talents/:groupId/members
// @access  Private
exports.addGroupMember = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { memberId } = req.body;
    
    if (!memberId) {
      return res.status(400).json({
        success: false,
        error: 'Member ID is required'
      });
    }
    
    // Find the group talent
    const group = await Talent.findById(groupId);
    if (!group || group.type !== 'group') {
      return res.status(404).json({
        success: false,
        error: 'Group talent not found'
      });
    }
    
    // Find the individual talent
    const member = await Talent.findById(memberId);
    if (!member || member.type !== 'individual') {
      return res.status(404).json({
        success: false,
        error: 'Individual talent not found'
      });
    }
    
    // Check if member is already in a group
    if (member.parentGroup) {
      return res.status(400).json({
        success: false,
        error: 'Talent is already a member of another group'
      });
    }
    
    // Add member to group
    if (!group.groupMembers.includes(memberId)) {
      group.groupMembers.push(memberId);
      await group.save();
    }
    
    // Update member's parent group
    member.parentGroup = groupId;
    await member.save();
    
    // Return updated group with populated members
    const updatedGroup = await Talent.findById(groupId)
      .populate('groupMembers', 'name email phone status');
    
    res.status(200).json({
      success: true,
      message: 'Member added to group successfully',
      data: updatedGroup
    });
    
  } catch (error) {
    console.error('Add group member error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Invalid talent ID'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while adding group member'
    });
  }
};

// @desc    Remove member from group
// @route   DELETE /api/talents/:groupId/members/:memberId
// @access  Private
exports.removeGroupMember = async (req, res) => {
  try {
    const { groupId, memberId } = req.params;
    
    // Find the group talent
    const group = await Talent.findById(groupId);
    if (!group || group.type !== 'group') {
      return res.status(404).json({
        success: false,
        error: 'Group talent not found'
      });
    }
    
    // Find the individual talent
    const member = await Talent.findById(memberId);
    if (!member || member.type !== 'individual') {
      return res.status(404).json({
        success: false,
        error: 'Individual talent not found'
      });
    }
    
    // Remove member from group
    group.groupMembers = group.groupMembers.filter(
      id => id.toString() !== memberId
    );
    await group.save();
    
    // Remove parent group from member
    member.parentGroup = undefined;
    await member.save();
    
    // Return updated group with populated members
    const updatedGroup = await Talent.findById(groupId)
      .populate('groupMembers', 'name email phone status');
    
    res.status(200).json({
      success: true,
      message: 'Member removed from group successfully',
      data: updatedGroup
    });
    
  } catch (error) {
    console.error('Remove group member error:', error);
    
    if (error.name === 'CastError') {
      return res.status(404).json({
        success: false,
        error: 'Invalid talent ID'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Server error while removing group member'
    });
  }
};

// @desc    Get talent statistics
// @route   GET /api/talents/stats
// @access  Private
exports.getTalentStats = async (req, res) => {
  try {
    const stats = await Talent.aggregate([
      {
        $group: {
          _id: null,
          totalTalents: { $sum: 1 },
          activeTalents: {
            $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
          },
          inactiveTalents: {
            $sum: { $cond: [{ $eq: ['$status', 'inactive'] }, 1, 0] }
          },
          archivedTalents: {
            $sum: { $cond: [{ $eq: ['$status', 'archived'] }, 1, 0] }
          },
          individualTalents: {
            $sum: { $cond: [{ $eq: ['$type', 'individual'] }, 1, 0] }
          },
          groupTalents: {
            $sum: { $cond: [{ $eq: ['$type', 'group'] }, 1, 0] }
          }
        }
      }
    ]);
    
    const result = stats[0] || {
      totalTalents: 0,
      activeTalents: 0,
      inactiveTalents: 0,
      archivedTalents: 0,
      individualTalents: 0,
      groupTalents: 0
    };
    
    res.status(200).json({
      success: true,
      data: result
    });
    
  } catch (error) {
    console.error('Get talent stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching talent statistics'
    });
  }
};