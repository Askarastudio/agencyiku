const { body } = require('express-validator');

// Validation rules for user registration
exports.validateRegister = [
  body('username')
    .trim()
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must be between 3 and 30 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores'),
  
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email address'),
  
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  
  body('role')
    .optional()
    .isIn(['admin', 'finance', 'hr', 'manager'])
    .withMessage('Role must be one of: admin, finance, hr, manager')
];

// Validation rules for user login
exports.validateLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email address'),
  
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

// Validation rules for updating user details
exports.validateUpdateDetails = [
  body('username')
    .optional()
    .trim()
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must be between 3 and 30 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores'),
  
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email address')
];

// Validation rules for updating password
exports.validateUpdatePassword = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('New password must contain at least one uppercase letter, one lowercase letter, and one number'),
  
  body('confirmPassword')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('Password confirmation does not match new password');
      }
      return true;
    })
];

// Validation rules for creating talent
exports.validateCreateTalent = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  
  body('email')
    .optional({ nullable: true, checkFalsy: true })
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email address'),
  
  body('phone')
    .optional({ nullable: true, checkFalsy: true })
    .matches(/^(\+62|62|0)[0-9]{9,13}$/)
    .withMessage('Please enter a valid Indonesian phone number'),
  
  body('type')
    .isIn(['individual', 'group'])
    .withMessage('Type must be either individual or group'),
  
  body('status')
    .optional()
    .isIn(['active', 'inactive', 'archived'])
    .withMessage('Status must be one of: active, inactive, archived'),
  
  body('joinDate')
    .optional()
    .isISO8601()
    .withMessage('Join date must be a valid date'),
  
  body('parentGroup')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('Parent group must be a valid ID'),
  
  body('groupMembers')
    .optional()
    .isArray()
    .withMessage('Group members must be an array'),
  
  body('groupMembers.*')
    .optional()
    .isMongoId()
    .withMessage('Each group member must be a valid ID'),
  
  body('commissionRate.diamond')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Diamond commission rate must be between 0 and 1'),
  
  body('commissionRate.affiliate')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Affiliate commission rate must be between 0 and 1'),
  
  body('bankAccount.accountNumber')
    .optional({ nullable: true, checkFalsy: true })
    .matches(/^[0-9]{10,20}$/)
    .withMessage('Bank account number must be 10-20 digits'),
  
  body('bankAccount.bankName')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 50 })
    .withMessage('Bank name cannot exceed 50 characters'),
  
  body('bankAccount.accountHolder')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Account holder name cannot exceed 100 characters')
];

// Validation rules for updating talent
exports.validateUpdateTalent = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  
  body('email')
    .optional({ nullable: true, checkFalsy: true })
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email address'),
  
  body('phone')
    .optional({ nullable: true, checkFalsy: true })
    .matches(/^(\+62|62|0)[0-9]{9,13}$/)
    .withMessage('Please enter a valid Indonesian phone number'),
  
  body('type')
    .optional()
    .isIn(['individual', 'group'])
    .withMessage('Type must be either individual or group'),
  
  body('status')
    .optional()
    .isIn(['active', 'inactive', 'archived'])
    .withMessage('Status must be one of: active, inactive, archived'),
  
  body('joinDate')
    .optional()
    .isISO8601()
    .withMessage('Join date must be a valid date'),
  
  body('parentGroup')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('Parent group must be a valid ID'),
  
  body('groupMembers')
    .optional()
    .isArray()
    .withMessage('Group members must be an array'),
  
  body('groupMembers.*')
    .optional()
    .isMongoId()
    .withMessage('Each group member must be a valid ID'),
  
  body('commissionRate.diamond')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Diamond commission rate must be between 0 and 1'),
  
  body('commissionRate.affiliate')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Affiliate commission rate must be between 0 and 1'),
  
  body('bankAccount.accountNumber')
    .optional({ nullable: true, checkFalsy: true })
    .matches(/^[0-9]{10,20}$/)
    .withMessage('Bank account number must be 10-20 digits'),
  
  body('bankAccount.bankName')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 50 })
    .withMessage('Bank name cannot exceed 50 characters'),
  
  body('bankAccount.accountHolder')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Account holder name cannot exceed 100 characters')
];

// Validation rules for adding group member
exports.validateAddGroupMember = [
  body('memberId')
    .isMongoId()
    .withMessage('Member ID must be a valid ID')
];

// Validation rules for creating contract
exports.validateContract = [
  body('talentId')
    .isMongoId()
    .withMessage('Talent ID must be a valid ID'),
  
  body('startDate')
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  
  body('endDate')
    .isISO8601()
    .withMessage('End date must be a valid date')
    .custom((value, { req }) => {
      if (new Date(value) <= new Date(req.body.startDate)) {
        throw new Error('End date must be after start date');
      }
      return true;
    }),
  
  body('status')
    .optional()
    .isIn(['active', 'expired', 'renewed', 'terminated'])
    .withMessage('Status must be one of: active, expired, renewed, terminated'),
  
  body('terms.commissionRate.diamond')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Diamond commission rate must be between 0 and 1'),
  
  body('terms.commissionRate.affiliate')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Affiliate commission rate must be between 0 and 1'),
  
  body('terms.minimumHours')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Minimum hours must be a positive number'),
  
  body('documents')
    .optional()
    .isArray()
    .withMessage('Documents must be an array'),
  
  body('documents.*')
    .optional()
    .trim()
    .isLength({ min: 1 })
    .withMessage('Document path cannot be empty')
];

// Validation rules for updating contract
exports.validateContractUpdate = [
  body('talentId')
    .optional()
    .isMongoId()
    .withMessage('Talent ID must be a valid ID'),
  
  body('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  
  body('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid date')
    .custom((value, { req }) => {
      if (req.body.startDate && new Date(value) <= new Date(req.body.startDate)) {
        throw new Error('End date must be after start date');
      }
      return true;
    }),
  
  body('status')
    .optional()
    .isIn(['active', 'expired', 'renewed', 'terminated'])
    .withMessage('Status must be one of: active, expired, renewed, terminated'),
  
  body('terms.commissionRate.diamond')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Diamond commission rate must be between 0 and 1'),
  
  body('terms.commissionRate.affiliate')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Affiliate commission rate must be between 0 and 1'),
  
  body('terms.minimumHours')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Minimum hours must be a positive number'),
  
  body('documents')
    .optional()
    .isArray()
    .withMessage('Documents must be an array'),
  
  body('documents.*')
    .optional()
    .trim()
    .isLength({ min: 1 })
    .withMessage('Document path cannot be empty')
];