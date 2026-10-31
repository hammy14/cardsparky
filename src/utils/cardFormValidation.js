/**
 * Card Form Validation Utilities
 * Provides comprehensive validation for card forms
 */

export const VALIDATION_RULES = {
  Sport: {
    required: true,
    message: 'Sport is required',
  },
  Year: {
    required: true,
    min: 1900,
    max: new Date().getFullYear() + 1,
    message: 'Year is required and must be between 1900 and current year',
  },
  Card: {
    required: true,
    minLength: 2,
    maxLength: 150,
    message: 'Card set name is required (2-150 characters)',
  },
  Name: {
    required: true,
    minLength: 2,
    maxLength: 150,
    message: 'Player/subject name is required (2-150 characters)',
  },
  Number: {
    maxLength: 50,
    message: 'Card number must be 50 characters or less',
  },
  Type: {
    maxLength: 50,
    message: 'Type must be 50 characters or less',
  },
  SerielNumbered: {
    min: 0,
    message: 'Serial numbered value must be 0 or greater',
  },
  SerialNumber: {
    min: 0,
    message: 'Serial number must be 0 or greater',
  },
  Qty: {
    required: true,
    min: 1,
    message: 'Quantity must be at least 1',
  },
  UngradedPrice: {
    min: 0,
    message: 'Price must be 0 or greater',
  },
  Cost: {
    min: 0,
    message: 'Cost must be 0 or greater',
  },
  ProductType: {
    maxLength: 150,
    message: 'Product type must be 150 characters or less',
  },
  PurchaseName: {
    maxLength: 25,
    message: 'Purchase name must be 25 characters or less',
  },
  ImageUrl: {
    maxLength: 500,
    message: 'Image URL must be 500 characters or less',
  },
  GradingCompany: {
    maxLength: 50,
    message: 'Grading company must be 50 characters or less',
  },
  Grade: {
    maxLength: 10,
    message: 'Grade must be 10 characters or less',
  },
}

/**
 * Validate a single field
 * @param {string} field - Field name
 * @param {any} value - Field value
 * @returns {string|null} Error message or null if valid
 */
export function validateField(field, value) {
  const rules = VALIDATION_RULES[field]
  if (!rules) return null

  // Check required
  if (rules.required && !value) {
    return rules.message || `${field} is required`
  }

  // Skip further validation if empty and not required
  if (!value) return null

  // Convert to string for length checks
  const strValue = String(value)

  // Check min length
  if (rules.minLength && strValue.length < rules.minLength) {
    return rules.message || `${field} must be at least ${rules.minLength} characters`
  }

  // Check max length
  if (rules.maxLength && strValue.length > rules.maxLength) {
    return rules.message || `${field} must be at most ${rules.maxLength} characters`
  }

  // Check numeric min
  if (rules.min !== undefined) {
    const numValue = Number(value)
    if (isNaN(numValue) || numValue < rules.min) {
      return rules.message || `${field} must be at least ${rules.min}`
    }
  }

  // Check numeric max
  if (rules.max !== undefined) {
    const numValue = Number(value)
    if (isNaN(numValue) || numValue > rules.max) {
      return rules.message || `${field} must be at most ${rules.max}`
    }
  }

  return null
}

/**
 * Validate entire form
 * @param {Object} form - Form data
 * @returns {Object} Errors object with field names as keys
 */
export function validateForm(form) {
  const errors = {}

  // Validate required fields
  const requiredFields = Object.keys(VALIDATION_RULES).filter(
    f => VALIDATION_RULES[f].required
  )

  for (const field of requiredFields) {
    const error = validateField(field, form[field])
    if (error) {
      errors[field] = error
    }
  }

  // Cross-field validation
  // If SerielNumbered is set, SerialNumber is required
  if (Number(form.SerielNumbered) > 0 && !form.SerialNumber) {
    errors.SerialNumber = 'Serial number is required when card is serial numbered'
  }

  // If SerialNumber is set, SerielNumbered must be set
  if (form.SerialNumber && !Number(form.SerielNumbered)) {
    errors.SerielNumbered = 'Serial numbered value is required when serial number is set'
  }

  return errors
}

/**
 * Check if form has any errors
 * @param {Object} errors - Errors object
 * @returns {boolean} True if there are errors
 */
export function hasErrors(errors) {
  return Object.keys(errors).length > 0
}

/**
 * Get error message for a field
 * @param {Object} errors - Errors object
 * @param {string} field - Field name
 * @returns {string|null} Error message or null
 */
export function getFieldError(errors, field) {
  return errors[field] || null
}

/**
 * Clear error for a field
 * @param {Object} errors - Errors object
 * @param {string} field - Field name
 * @returns {Object} New errors object
 */
export function clearFieldError(errors, field) {
  const newErrors = { ...errors }
  delete newErrors[field]
  return newErrors
}

export default {
  VALIDATION_RULES,
  validateField,
  validateForm,
  hasErrors,
  getFieldError,
  clearFieldError,
}
