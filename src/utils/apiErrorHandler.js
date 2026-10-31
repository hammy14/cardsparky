/**
 * API Error Handler
 * Standardized error handling and user-friendly messaging for all API calls
 * Task 1764: Improve API Error Validation and User Messaging
 */

/**
 * User-friendly error messages for common API errors
 */
const ERROR_MESSAGES = {
  // Network errors
  'network-error': 'Unable to connect. Please check your internet connection.',
  'timeout': 'Request took too long. Please try again.',
  'no-response': 'No response from server. Please try again.',
  
  // HTTP status codes
  400: 'Invalid request. Please check your input.',
  401: 'You are not authorized. Please log in again.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource was not found.',
  429: 'Too many requests. Please wait a moment and try again.',
  500: 'Server error. Please try again later.',
  502: 'Bad gateway. Please try again.',
  503: 'Service unavailable. Please try again later.',
  504: 'Gateway timeout. Please try again.',
  
  // JSON parsing errors
  'json-parse-error': 'Received invalid data from server. Please try again.',
  'invalid-json': 'Server returned invalid data format.',
  
  // Data errors
  'missing-data': 'Required data is missing from response.',
  'invalid-data': 'Received invalid data format.',
  'no-results': 'No results found. Please try a different search.',
}

/**
 * Normalize an error into a structured format
 * @param {Error|string|object} error - The error to normalize
 * @returns {object} Normalized error object
 */
export function normalizeError(error) {
  // If already normalized
  if (error && typeof error === 'object' && error.code && error.message) {
    return error
  }
  
  // String error
  if (typeof error === 'string') {
    return {
      code: 'unknown-error',
      message: error,
      userMessage: error,
      status: null,
      originalError: error,
    }
  }
  
  // Error object
  if (error instanceof Error) {
    let code = 'unknown-error'
    if (error.message.includes('fetch')) code = 'network-error'
    if (error.message.includes('JSON')) code = 'json-parse-error'
    if (error.message.includes('timeout')) code = 'timeout'
    
    return {
      code,
      message: error.message,
      userMessage: ERROR_MESSAGES[code] || error.message,
      status: null,
      originalError: error,
    }
  }
  
  // Object with response
  if (error && typeof error === 'object') {
    const status = error.status || error.statusCode
    const message = error.message || error.msg || JSON.stringify(error)
    
    return {
      code: status ? `http-${status}` : 'unknown-error',
      message,
      userMessage: ERROR_MESSAGES[status] || ERROR_MESSAGES['unknown-error'] || message,
      status,
      originalError: error,
    }
  }
  
  return {
    code: 'unknown-error',
    message: 'An unknown error occurred',
    userMessage: 'An unexpected error occurred. Please try again.',
    status: null,
    originalError: error,
  }
}

/**
 * Get user-friendly error message
 * @param {Error|string|object} error - The error
 * @param {string} context - Optional context (e.g., "search", "save")
 * @returns {string} User-friendly message
 */
export function getUserMessage(error, context = '') {
  const normalized = normalizeError(error)
  const msg = normalized.userMessage
  
  if (context) {
    return `Failed to ${context}: ${msg}`
  }
  return msg
}

/**
 * Check if response is OK and has valid JSON
 * @param {Response} response - Fetch response object
 * @returns {Promise<object>} Parsed JSON if valid
 * @throws {object} Normalized error if response is not ok
 */
export async function validateResponse(response) {
  // Check if response is ok
  if (!response.ok) {
    let errorData = null
    try {
      errorData = await response.json()
    } catch {
      errorData = { message: response.statusText || 'Unknown error' }
    }
    
    throw {
      code: `http-${response.status}`,
      message: errorData.message || errorData.error || response.statusText,
      userMessage: ERROR_MESSAGES[response.status] || ERROR_MESSAGES['unknown-error'],
      status: response.status,
      originalError: errorData,
    }
  }
  
  // Try to parse JSON
  try {
    const data = await response.json()
    
    // Check for API-level errors (e.g., 200 status but error in body)
    if (data.error) {
      throw {
        code: 'api-error',
        message: data.error,
        userMessage: data.error,
        status: null,
        originalError: data,
      }
    }
    
    if (data['error-message']) {
      throw {
        code: 'api-error',
        message: data['error-message'],
        userMessage: data['error-message'],
        status: null,
        originalError: data,
      }
    }
    
    return data
  } catch (err) {
    if (err.code) {
      // Already normalized
      throw err
    }
    
    // JSON parse error
    throw {
      code: 'json-parse-error',
      message: err.message,
      userMessage: ERROR_MESSAGES['json-parse-error'],
      status: response.status || null,
      originalError: err,
    }
  }
}

/**
 * Wrap a fetch call with proper error handling
 * @param {string} url - API endpoint
 * @param {object} options - Fetch options
 * @param {string} context - Error context for messages
 * @returns {Promise<object>} Parsed response data
 */
export async function fetchWithErrorHandling(url, options = {}, context = 'API call') {
  try {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
      timeout: options.timeout || 30000,
    })
    
    return await validateResponse(response)
  } catch (error) {
    if (error.code) {
      // Already normalized error
      throw error
    }
    
    // Network or other errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw {
        code: 'network-error',
        message: error.message,
        userMessage: ERROR_MESSAGES['network-error'],
        status: null,
        originalError: error,
      }
    }
    
    // Unknown error
    throw {
      code: 'unknown-error',
      message: error.message || String(error),
      userMessage: ERROR_MESSAGES['unknown-error'],
      status: null,
      originalError: error,
    }
  }
}

/**
 * Log error for debugging
 * @param {object} error - Normalized error object
 * @param {string} context - Error context
 */
export function logError(error, context = '') {
  const normalized = normalizeError(error)
  
  console.error(`[${context}] Error (${normalized.code}):`, {
    message: normalized.message,
    status: normalized.status,
    original: normalized.originalError,
  })
}

/**
 * Standard error handler for async operations
 * @param {Error} err - The error
 * @param {function} onError - Callback to show user message (e.g., toast)
 * @param {string} context - Error context
 */
export function handleError(err, onError, context = 'Operation failed') {
  const normalized = normalizeError(err)
  logError(normalized, context)
  
  if (onError && typeof onError === 'function') {
    onError(normalized.userMessage)
  }
  
  return normalized
}

export default {
  normalizeError,
  getUserMessage,
  validateResponse,
  fetchWithErrorHandling,
  logError,
  handleError,
  ERROR_MESSAGES,
}
