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

// Validation rules for creating transaction
exports.validateCreateTransaction = [
  body('type')
    .isIn(['diamond_gift', 'affiliate_sale', 'salary', 'shu', 'expense', 'bank_transfer', 'cash_in', 'cash_out'])
    .withMessage('Type must be one of: diamond_gift, affiliate_sale, salary, shu, expense, bank_transfer, cash_in, cash_out'),
  
  body('category')
    .isIn(['kas_besar', 'kas_kecil', 'bank'])
    .withMessage('Category must be one of: kas_besar, kas_kecil, bank'),
  
  body('amount')
    .isFloat({ min: 0 })
    .withMessage('Amount must be a positive number'),
  
  body('description')
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Description must be between 1 and 500 characters'),
  
  body('talentId')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('Talent ID must be a valid ID'),
  
  body('bankAccount')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Bank account cannot exceed 100 characters'),
  
  body('referenceNumber')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 50 })
    .withMessage('Reference number cannot exceed 50 characters'),
  
  body('status')
    .optional()
    .isIn(['pending', 'completed', 'failed', 'cancelled'])
    .withMessage('Status must be one of: pending, completed, failed, cancelled'),
  
  body('metadata.diamondCount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Diamond count must be a positive number'),
  
  body('metadata.productId')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 1 })
    .withMessage('Product ID cannot be empty'),
  
  body('metadata.productName')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 200 })
    .withMessage('Product name cannot exceed 200 characters'),
  
  body('metadata.conversionRate')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Conversion rate must be a positive number'),
  
  body('metadata.sourceBankAccount')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 1 })
    .withMessage('Source bank account cannot be empty'),
  
  body('metadata.destinationBankAccount')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 1 })
    .withMessage('Destination bank account cannot be empty'),
  
  body('metadata.notes')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters')
];

// Validation rules for updating transaction
exports.validateUpdateTransaction = [
  body('type')
    .optional()
    .isIn(['diamond_gift', 'affiliate_sale', 'salary', 'shu', 'expense', 'bank_transfer', 'cash_in', 'cash_out'])
    .withMessage('Type must be one of: diamond_gift, affiliate_sale, salary, shu, expense, bank_transfer, cash_in, cash_out'),
  
  body('category')
    .optional()
    .isIn(['kas_besar', 'kas_kecil', 'bank'])
    .withMessage('Category must be one of: kas_besar, kas_kecil, bank'),
  
  body('amount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Amount must be a positive number'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Description must be between 1 and 500 characters'),
  
  body('talentId')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('Talent ID must be a valid ID'),
  
  body('bankAccount')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Bank account cannot exceed 100 characters'),
  
  body('referenceNumber')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 50 })
    .withMessage('Reference number cannot exceed 50 characters'),
  
  body('status')
    .optional()
    .isIn(['pending', 'completed', 'failed', 'cancelled'])
    .withMessage('Status must be one of: pending, completed, failed, cancelled'),
  
  body('metadata.diamondCount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Diamond count must be a positive number'),
  
  body('metadata.productId')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 1 })
    .withMessage('Product ID cannot be empty'),
  
  body('metadata.productName')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 200 })
    .withMessage('Product name cannot exceed 200 characters'),
  
  body('metadata.conversionRate')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Conversion rate must be a positive number'),
  
  body('metadata.sourceBankAccount')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 1 })
    .withMessage('Source bank account cannot be empty'),
  
  body('metadata.destinationBankAccount')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 1 })
    .withMessage('Destination bank account cannot be empty'),
  
  body('metadata.notes')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes cannot exceed 1000 characters')
];

// Validation rules for bank transfer
exports.validateBankTransfer = [
  body('amount')
    .isFloat({ min: 0 })
    .withMessage('Amount must be a positive number'),
  
  body('description')
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Description must be between 1 and 500 characters'),
  
  body('sourceBankAccount')
    .trim()
    .isLength({ min: 1 })
    .withMessage('Source bank account is required'),
  
  body('destinationBankAccount')
    .trim()
    .isLength({ min: 1 })
    .withMessage('Destination bank account is required')
    .custom((value, { req }) => {
      if (value === req.body.sourceBankAccount) {
        throw new Error('Source and destination bank accounts cannot be the same');
      }
      return true;
    }),
  
  body('referenceNumber')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 50 })
    .withMessage('Reference number cannot exceed 50 characters')
];

// Validation rules for creating schedule
exports.validateSchedule = [
  body('title')
    .trim()
    .isLength({ min: 3, max: 200 })
    .withMessage('Title must be between 3 and 200 characters'),
  
  body('type')
    .isIn(['live_stream', 'event', 'meeting'])
    .withMessage('Type must be one of: live_stream, event, meeting'),
  
  body('talentIds')
    .isArray({ min: 1 })
    .withMessage('At least one talent must be assigned'),
  
  body('talentIds.*')
    .isMongoId()
    .withMessage('Each talent ID must be valid'),
  
  body('startTime')
    .isISO8601()
    .withMessage('Start time must be a valid date'),
  
  body('endTime')
    .isISO8601()
    .withMessage('End time must be a valid date')
    .custom((value, { req }) => {
      if (new Date(value) <= new Date(req.body.startTime)) {
        throw new Error('End time must be after start time');
      }
      return true;
    }),
  
  body('description')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  
  body('status')
    .optional()
    .isIn(['scheduled', 'ongoing', 'completed', 'cancelled'])
    .withMessage('Status must be one of: scheduled, ongoing, completed, cancelled'),
  
  body('targetMetrics.expectedViewers')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Expected viewers must be a non-negative integer'),
  
  body('targetMetrics.targetDiamonds')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Target diamonds must be a non-negative integer')
];

// Validation rules for updating schedule
exports.validateScheduleUpdate = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 200 })
    .withMessage('Title must be between 3 and 200 characters'),
  
  body('type')
    .optional()
    .isIn(['live_stream', 'event', 'meeting'])
    .withMessage('Type must be one of: live_stream, event, meeting'),
  
  body('talentIds')
    .optional()
    .isArray({ min: 1 })
    .withMessage('At least one talent must be assigned'),
  
  body('talentIds.*')
    .optional()
    .isMongoId()
    .withMessage('Each talent ID must be valid'),
  
  body('startTime')
    .optional()
    .isISO8601()
    .withMessage('Start time must be a valid date'),
  
  body('endTime')
    .optional()
    .isISO8601()
    .withMessage('End time must be a valid date')
    .custom((value, { req }) => {
      const startTime = req.body.startTime || req.schedule?.startTime;
      if (startTime && new Date(value) <= new Date(startTime)) {
        throw new Error('End time must be after start time');
      }
      return true;
    }),
  
  body('description')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  
  body('status')
    .optional()
    .isIn(['scheduled', 'ongoing', 'completed', 'cancelled'])
    .withMessage('Status must be one of: scheduled, ongoing, completed, cancelled'),
  
  body('targetMetrics.expectedViewers')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Expected viewers must be a non-negative integer'),
  
  body('targetMetrics.targetDiamonds')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Target diamonds must be a non-negative integer')
];

// Validation rules for attendance check-in/out
exports.validateAttendance = [
  body('talentId')
    .isMongoId()
    .withMessage('Talent ID must be a valid ID'),
  
  body('date')
    .optional()
    .isISO8601()
    .withMessage('Date must be a valid date'),
  
  body('checkIn')
    .optional()
    .isISO8601()
    .withMessage('Check-in time must be a valid date'),
  
  body('checkOut')
    .optional()
    .isISO8601()
    .withMessage('Check-out time must be a valid date')
    .custom((value, { req }) => {
      if (req.body.checkIn && new Date(value) <= new Date(req.body.checkIn)) {
        throw new Error('Check-out time must be after check-in time');
      }
      return true;
    }),
  
  body('status')
    .optional()
    .isIn(['present', 'absent', 'late', 'early_leave'])
    .withMessage('Status must be one of: present, absent, late, early_leave'),
  
  body('notes')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters')
];

// Validation rules for payroll creation
exports.validatePayroll = [
  body('talentId')
    .isMongoId()
    .withMessage('Talent ID must be a valid ID'),
  
  body('period.month')
    .isInt({ min: 1, max: 12 })
    .withMessage('Month must be between 1 and 12'),
  
  body('period.year')
    .isInt({ min: 2020, max: 2030 })
    .withMessage('Year must be between 2020 and 2030'),
  
  body('components.baseSalary')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Base salary must be a positive number'),
  
  body('components.diamondCommission')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Diamond commission must be a positive number'),
  
  body('components.affiliateCommission')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Affiliate commission must be a positive number'),
  
  body('components.bonus')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Bonus must be a positive number'),
  
  body('components.overtime')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Overtime must be a positive number'),
  
  body('components.deductions.tax')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Tax deduction must be a positive number'),
  
  body('components.deductions.bpjs')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('BPJS deduction must be a positive number'),
  
  body('components.deductions.other')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Other deductions must be a positive number'),
  
  body('status')
    .optional()
    .isIn(['draft', 'approved', 'paid'])
    .withMessage('Status must be one of: draft, approved, paid')
];

// Validation rules for SHU creation
exports.validateSHU = [
  body('period.type')
    .isIn(['monthly', 'yearly'])
    .withMessage('Period type must be either monthly or yearly'),
  
  body('period.month')
    .optional()
    .isInt({ min: 1, max: 12 })
    .withMessage('Month must be between 1 and 12'),
  
  body('period.year')
    .isInt({ min: 2020, max: 2030 })
    .withMessage('Year must be between 2020 and 2030'),
  
  body('totalRevenue')
    .isFloat({ min: 0 })
    .withMessage('Total revenue must be a positive number'),
  
  body('totalExpense')
    .isFloat({ min: 0 })
    .withMessage('Total expense must be a positive number'),
  
  body('distributionRate')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Distribution rate must be between 0 and 1'),
  
  body('distributions')
    .optional()
    .isArray()
    .withMessage('Distributions must be an array'),
  
  body('distributions.*.talentId')
    .optional()
    .isMongoId()
    .withMessage('Talent ID must be valid'),
  
  body('distributions.*.performanceScore')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Performance score must be a positive number'),
  
  body('distributions.*.percentage')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Percentage must be between 0 and 1'),
  
  body('distributions.*.amount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Amount must be a positive number'),
  
  body('status')
    .optional()
    .isIn(['calculated', 'approved', 'distributed'])
    .withMessage('Status must be one of: calculated, approved, distributed')
];

// Validation rules for product creation
exports.validateProduct = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 200 })
    .withMessage('Product name must be between 2 and 200 characters'),
  
  body('description')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters'),
  
  body('price')
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  
  body('commissionRate')
    .isFloat({ min: 0, max: 1 })
    .withMessage('Commission rate must be between 0 and 1'),
  
  body('category')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Category cannot exceed 100 characters'),
  
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean value'),
  
  body('metadata.supplier')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 200 })
    .withMessage('Supplier cannot exceed 200 characters'),
  
  body('metadata.sku')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 50 })
    .withMessage('SKU cannot exceed 50 characters'),
  
  body('metadata.weight')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Weight must be a positive number'),
  
  body('metadata.dimensions')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Dimensions cannot exceed 100 characters')
];

// Validation rules for diamond gift recording
exports.validateDiamondGift = [
  body('talentId')
    .isMongoId()
    .withMessage('Talent ID must be a valid ID'),
  
  body('diamondCount')
    .isInt({ min: 1 })
    .withMessage('Diamond count must be a positive integer'),
  
  body('conversionRate')
    .isFloat({ min: 0 })
    .withMessage('Conversion rate must be a positive number'),
  
  body('viewerName')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Viewer name cannot exceed 100 characters'),
  
  body('streamTitle')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 200 })
    .withMessage('Stream title cannot exceed 200 characters'),
  
  body('notes')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters')
];

// Validation rules for affiliate sale recording
exports.validateAffiliateSale = [
  body('talentId')
    .isMongoId()
    .withMessage('Talent ID must be a valid ID'),
  
  body('productId')
    .trim()
    .isLength({ min: 1 })
    .withMessage('Product ID is required'),
  
  body('productName')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Product name must be between 1 and 200 characters'),
  
  body('quantity')
    .isInt({ min: 1 })
    .withMessage('Quantity must be a positive integer'),
  
  body('unitPrice')
    .isFloat({ min: 0 })
    .withMessage('Unit price must be a positive number'),
  
  body('commissionRate')
    .isFloat({ min: 0, max: 1 })
    .withMessage('Commission rate must be between 0 and 1'),
  
  body('customerInfo.name')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Customer name cannot exceed 100 characters'),
  
  body('customerInfo.phone')
    .optional({ nullable: true, checkFalsy: true })
    .matches(/^(\+62|62|0)[0-9]{9,13}$/)
    .withMessage('Please enter a valid Indonesian phone number'),
  
  body('customerInfo.address')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Customer address cannot exceed 500 characters'),
  
  body('notes')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters')
];

// Validation rules for report generation
exports.validateReportRequest = [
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
  
  body('reportType')
    .isIn(['financial', 'attendance-payroll', 'performance-revenue', 'dashboard', 'shu'])
    .withMessage('Report type must be one of: financial, attendance-payroll, performance-revenue, dashboard, shu'),
  
  body('category')
    .optional({ nullable: true, checkFalsy: true })
    .isIn(['kas_besar', 'kas_kecil', 'bank'])
    .withMessage('Category must be one of: kas_besar, kas_kecil, bank'),
  
  body('talentId')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('Talent ID must be a valid ID'),
  
  body('includeIndividual')
    .optional()
    .isBoolean()
    .withMessage('includeIndividual must be a boolean value'),
  
  body('includeGroup')
    .optional()
    .isBoolean()
    .withMessage('includeGroup must be a boolean value')
];

// Validation rules for date range queries
exports.validateDateRange = [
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
    })
];

// Validation rules for pagination
exports.validatePagination = [
  body('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  body('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  
  body('sortBy')
    .optional()
    .trim()
    .isLength({ min: 1 })
    .withMessage('Sort field cannot be empty'),
  
  body('sortOrder')
    .optional()
    .isIn(['asc', 'desc', '1', '-1'])
    .withMessage('Sort order must be asc, desc, 1, or -1')
];

// Validation rules for search queries
exports.validateSearch = [
  body('query')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Search query must be between 1 and 100 characters'),
  
  body('fields')
    .optional()
    .isArray()
    .withMessage('Search fields must be an array'),
  
  body('fields.*')
    .optional()
    .trim()
    .isLength({ min: 1 })
    .withMessage('Search field cannot be empty')
];