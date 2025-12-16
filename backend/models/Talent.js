const mongoose = require('mongoose');

const talentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Talent name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters long'],
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  email: {
    type: String,
    unique: true,
    sparse: true, // Allows multiple null values
    lowercase: true,
    trim: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please enter a valid email address'
    ]
  },
  phone: {
    type: String,
    trim: true,
    match: [
      /^(\+62|62|0)[0-9]{9,13}$/,
      'Please enter a valid Indonesian phone number'
    ]
  },
  type: {
    type: String,
    enum: ['individual', 'group'],
    required: [true, 'Talent type is required']
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'archived'],
    default: 'active',
    required: [true, 'Status is required']
  },
  joinDate: {
    type: Date,
    default: Date.now,
    required: [true, 'Join date is required']
  },
  contractId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contract'
  },
  // For group type talents - array of individual talent IDs
  groupMembers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Talent',
    validate: {
      validator: function(members) {
        // Only group type talents can have group members
        if (this.type === 'individual' && members && members.length > 0) {
          return false;
        }
        return true;
      },
      message: 'Individual talents cannot have group members'
    }
  }],
  // For individual talents that are part of a group
  parentGroup: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Talent',
    validate: {
      validator: function(parentGroup) {
        // Only individual type talents can have a parent group
        if (this.type === 'group' && parentGroup) {
          return false;
        }
        return true;
      },
      message: 'Group talents cannot have a parent group'
    }
  },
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
  bankAccount: {
    accountNumber: {
      type: String,
      trim: true,
      match: [
        /^[0-9]{10,20}$/,
        'Please enter a valid bank account number'
      ]
    },
    bankName: {
      type: String,
      trim: true,
      maxlength: [50, 'Bank name cannot exceed 50 characters']
    },
    accountHolder: {
      type: String,
      trim: true,
      maxlength: [100, 'Account holder name cannot exceed 100 characters']
    }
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
talentSchema.index({ type: 1, status: 1 });
talentSchema.index({ email: 1 }, { sparse: true });
talentSchema.index({ parentGroup: 1 });
talentSchema.index({ name: 'text' }); // Text search index

// Update the updatedAt field before saving
talentSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Validation for group relationships
talentSchema.pre('save', async function(next) {
  try {
    // If this is a group talent with members, validate that all members are individual talents
    if (this.type === 'group' && this.groupMembers && this.groupMembers.length > 0) {
      const members = await this.constructor.find({
        _id: { $in: this.groupMembers },
        type: 'individual'
      });
      
      if (members.length !== this.groupMembers.length) {
        return next(new Error('All group members must be individual talents'));
      }
    }
    
    // If this is an individual talent with a parent group, validate that parent is a group talent
    if (this.type === 'individual' && this.parentGroup) {
      const parentGroup = await this.constructor.findById(this.parentGroup);
      if (!parentGroup || parentGroup.type !== 'group') {
        return next(new Error('Parent group must be a group type talent'));
      }
    }
    
    next();
  } catch (error) {
    next(error);
  }
});

// Post-save middleware to update parent group's members array
talentSchema.post('save', async function(doc) {
  try {
    // If this individual talent has a parent group, ensure it's in the group's members array
    if (doc.type === 'individual' && doc.parentGroup) {
      await this.constructor.findByIdAndUpdate(
        doc.parentGroup,
        { $addToSet: { groupMembers: doc._id } }
      );
    }
    
    // If this is a group talent, ensure all members have this group as their parent
    if (doc.type === 'group' && doc.groupMembers && doc.groupMembers.length > 0) {
      await this.constructor.updateMany(
        { _id: { $in: doc.groupMembers } },
        { parentGroup: doc._id }
      );
    }
  } catch (error) {
    console.error('Error updating group relationships:', error);
  }
});

// Static method to find active talents
talentSchema.statics.findActive = function() {
  return this.find({ status: 'active' });
};

// Static method to find talents by type
talentSchema.statics.findByType = function(type) {
  return this.find({ type, status: { $ne: 'archived' } });
};

// Static method to find individual talents without a group
talentSchema.statics.findIndividualsWithoutGroup = function() {
  return this.find({ 
    type: 'individual', 
    parentGroup: { $exists: false },
    status: { $ne: 'archived' }
  });
};

// Instance method to get group members (for group talents)
talentSchema.methods.getGroupMembers = function() {
  if (this.type !== 'group') {
    throw new Error('Only group talents can get group members');
  }
  return this.constructor.find({ 
    _id: { $in: this.groupMembers },
    status: { $ne: 'archived' }
  });
};

// Instance method to get parent group info (for individual talents)
talentSchema.methods.getParentGroup = function() {
  if (this.type !== 'individual') {
    throw new Error('Only individual talents can get parent group');
  }
  return this.constructor.findById(this.parentGroup);
};

// Instance method for soft delete (archive)
talentSchema.methods.archive = function() {
  this.status = 'archived';
  return this.save();
};

// Virtual for full bank account info
talentSchema.virtual('fullBankAccount').get(function() {
  if (!this.bankAccount.accountNumber) return null;
  return `${this.bankAccount.bankName} - ${this.bankAccount.accountNumber} (${this.bankAccount.accountHolder})`;
});

// Ensure virtual fields are serialized
talentSchema.set('toJSON', { virtuals: true });
talentSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Talent', talentSchema);