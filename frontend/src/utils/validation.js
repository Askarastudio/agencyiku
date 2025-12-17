/**
 * Client-side Validation Utilities
 * Provides comprehensive form validation functions
 */

// Email validation
export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Phone validation (Indonesian format)
export const validatePhone = (phone) => {
  const phoneRegex = /^(\+62|62|0)[0-9]{9,13}$/;
  return phoneRegex.test(phone);
};

// Password validation
export const validatePassword = (password) => {
  const minLength = password.length >= 6;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  
  return {
    isValid: minLength && hasUpperCase && hasLowerCase && hasNumbers,
    errors: {
      minLength: !minLength ? 'Password must be at least 6 characters long' : null,
      hasUpperCase: !hasUpperCase ? 'Password must contain at least one uppercase letter' : null,
      hasLowerCase: !hasLowerCase ? 'Password must contain at least one lowercase letter' : null,
      hasNumbers: !hasNumbers ? 'Password must contain at least one number' : null
    }
  };
};

// Username validation
export const validateUsername = (username) => {
  const lengthValid = username.length >= 3 && username.length <= 30;
  const formatValid = /^[a-zA-Z0-9_]+$/.test(username);
  
  return {
    isValid: lengthValid && formatValid,
    errors: {
      length: !lengthValid ? 'Username must be between 3 and 30 characters' : null,
      format: !formatValid ? 'Username can only contain letters, numbers, and underscores' : null
    }
  };
};

// Required field validation
export const validateRequired = (value, fieldName = 'Field') => {
  const isValid = value !== null && value !== undefined && value.toString().trim() !== '';
  return {
    isValid,
    error: !isValid ? `${fieldName} is required` : null
  };
};

// Number validation
export const validateNumber = (value, min = null, max = null, fieldName = 'Number') => {
  const numValue = parseFloat(value);
  const isNumber = !isNaN(numValue);
  const minValid = min === null || numValue >= min;
  const maxValid = max === null || numValue <= max;
  
  return {
    isValid: isNumber && minValid && maxValid,
    errors: {
      isNumber: !isNumber ? `${fieldName} must be a valid number` : null,
      min: !minValid ? `${fieldName} must be at least ${min}` : null,
      max: !maxValid ? `${fieldName} must be at most ${max}` : null
    }
  };
};

// Date validation
export const validateDate = (dateString, fieldName = 'Date') => {
  const date = new Date(dateString);
  const isValid = !isNaN(date.getTime());
  
  return {
    isValid,
    error: !isValid ? `${fieldName} must be a valid date` : null
  };
};

// Date range validation
export const validateDateRange = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const startValid = !isNaN(start.getTime());
  const endValid = !isNaN(end.getTime());
  const rangeValid = startValid && endValid && end > start;
  
  return {
    isValid: startValid && endValid && rangeValid,
    errors: {
      startDate: !startValid ? 'Start date must be valid' : null,
      endDate: !endValid ? 'End date must be valid' : null,
      range: startValid && endValid && !rangeValid ? 'End date must be after start date' : null
    }
  };
};

// Commission rate validation (0-1)
export const validateCommissionRate = (rate, fieldName = 'Commission rate') => {
  const numRate = parseFloat(rate);
  const isNumber = !isNaN(numRate);
  const inRange = isNumber && numRate >= 0 && numRate <= 1;
  
  return {
    isValid: isNumber && inRange,
    errors: {
      isNumber: !isNumber ? `${fieldName} must be a valid number` : null,
      range: isNumber && !inRange ? `${fieldName} must be between 0 and 1` : null
    }
  };
};

// Bank account validation
export const validateBankAccount = (accountNumber) => {
  const isValid = /^[0-9]{10,20}$/.test(accountNumber);
  return {
    isValid,
    error: !isValid ? 'Bank account number must be 10-20 digits' : null
  };
};

// MongoDB ObjectId validation
export const validateObjectId = (id, fieldName = 'ID') => {
  const objectIdRegex = /^[0-9a-fA-F]{24}$/;
  const isValid = objectIdRegex.test(id);
  
  return {
    isValid,
    error: !isValid ? `${fieldName} must be a valid ID` : null
  };
};

// Form validation helper
export const validateForm = (formData, validationRules) => {
  const errors = {};
  let isValid = true;
  
  Object.keys(validationRules).forEach(field => {
    const rules = validationRules[field];
    const value = formData[field];
    
    rules.forEach(rule => {
      if (errors[field]) return; // Skip if field already has error
      
      const result = rule(value);
      if (!result.isValid) {
        errors[field] = result.error || result.errors;
        isValid = false;
      }
    });
  });
  
  return { isValid, errors };
};

// Talent validation rules
export const talentValidationRules = {
  name: [
    (value) => validateRequired(value, 'Name'),
    (value) => ({
      isValid: value && value.length >= 2 && value.length <= 100,
      error: value && (value.length < 2 || value.length > 100) ? 'Name must be between 2 and 100 characters' : null
    })
  ],
  email: [
    (value) => value ? { isValid: validateEmail(value), error: !validateEmail(value) ? 'Please enter a valid email address' : null } : { isValid: true }
  ],
  phone: [
    (value) => value ? { isValid: validatePhone(value), error: !validatePhone(value) ? 'Please enter a valid Indonesian phone number' : null } : { isValid: true }
  ],
  type: [
    (value) => validateRequired(value, 'Type'),
    (value) => ({
      isValid: ['individual', 'group'].includes(value),
      error: !['individual', 'group'].includes(value) ? 'Type must be either individual or group' : null
    })
  ]
};

// Contract validation rules
export const contractValidationRules = {
  talentId: [
    (value) => validateRequired(value, 'Talent'),
    (value) => validateObjectId(value, 'Talent ID')
  ],
  startDate: [
    (value) => validateRequired(value, 'Start date'),
    (value) => validateDate(value, 'Start date')
  ],
  endDate: [
    (value) => validateRequired(value, 'End date'),
    (value) => validateDate(value, 'End date')
  ]
};

// Transaction validation rules
export const transactionValidationRules = {
  type: [
    (value) => validateRequired(value, 'Transaction type'),
    (value) => ({
      isValid: ['diamond_gift', 'affiliate_sale', 'salary', 'shu', 'expense', 'bank_transfer', 'cash_in', 'cash_out'].includes(value),
      error: 'Invalid transaction type'
    })
  ],
  category: [
    (value) => validateRequired(value, 'Category'),
    (value) => ({
      isValid: ['kas_besar', 'kas_kecil', 'bank'].includes(value),
      error: 'Category must be kas_besar, kas_kecil, or bank'
    })
  ],
  amount: [
    (value) => validateRequired(value, 'Amount'),
    (value) => validateNumber(value, 0, null, 'Amount')
  ],
  description: [
    (value) => validateRequired(value, 'Description'),
    (value) => ({
      isValid: value && value.length >= 1 && value.length <= 500,
      error: value && (value.length < 1 || value.length > 500) ? 'Description must be between 1 and 500 characters' : null
    })
  ]
};

// Schedule validation rules
export const scheduleValidationRules = {
  title: [
    (value) => validateRequired(value, 'Title'),
    (value) => ({
      isValid: value && value.length >= 3 && value.length <= 200,
      error: value && (value.length < 3 || value.length > 200) ? 'Title must be between 3 and 200 characters' : null
    })
  ],
  type: [
    (value) => validateRequired(value, 'Type'),
    (value) => ({
      isValid: ['live_stream', 'event', 'meeting'].includes(value),
      error: 'Type must be live_stream, event, or meeting'
    })
  ],
  startTime: [
    (value) => validateRequired(value, 'Start time'),
    (value) => validateDate(value, 'Start time')
  ],
  endTime: [
    (value) => validateRequired(value, 'End time'),
    (value) => validateDate(value, 'End time')
  ]
};

// Payroll validation rules
export const payrollValidationRules = {
  talentId: [
    (value) => validateRequired(value, 'Talent'),
    (value) => validateObjectId(value, 'Talent ID')
  ],
  'period.month': [
    (value) => validateRequired(value, 'Month'),
    (value) => validateNumber(value, 1, 12, 'Month')
  ],
  'period.year': [
    (value) => validateRequired(value, 'Year'),
    (value) => validateNumber(value, 2020, 2030, 'Year')
  ]
};

export default {
  validateEmail,
  validatePhone,
  validatePassword,
  validateUsername,
  validateRequired,
  validateNumber,
  validateDate,
  validateDateRange,
  validateCommissionRate,
  validateBankAccount,
  validateObjectId,
  validateForm,
  talentValidationRules,
  contractValidationRules,
  transactionValidationRules,
  scheduleValidationRules,
  payrollValidationRules
};