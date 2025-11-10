/**
 * Base application error class
 */
export class AppError extends Error {
  constructor(code, message, statusCode = 500) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Authentication error
 */
export class AuthenticationError extends AppError {
  constructor(message = 'Authentication failed') {
    super('AUTHENTICATION_ERROR', message, 401);
  }
}

/**
 * Rate limit error
 */
export class RateLimitError extends AppError {
  constructor(message = 'Too many requests', retryAfter = 60, linkedinResponse = null) {
    super('RATE_LIMIT_ERROR', message, 429);
    this.retryAfter = retryAfter;
    this.linkedinResponse = linkedinResponse;
  }
}

/**
 * Not found error
 */
export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super('NOT_FOUND', message, 404);
  }
}

/**
 * Validation error
 */
export class ValidationError extends AppError {
  constructor(message = 'Invalid input') {
    super('VALIDATION_ERROR', message, 400);
  }
}

/**
 * Network error
 */
export class NetworkError extends AppError {
  constructor(message = 'Network error') {
    super('NETWORK_ERROR', message, 503);
  }
}

/**
 * Get user-friendly error message
 * @param {AppError} err - Error object
 * @returns {string} - User-friendly message
 */
export function getUserFriendlyMessage(err) {
  const messages = {
    'INVALID_COOKIES': 'The provided LinkedIn cookies are invalid. Please check and try again.',
    'COOKIES_EXPIRED': 'Your LinkedIn session has expired. Please login to LinkedIn and get fresh cookies.',
    'INVALID_LI_AT_FORMAT': 'The li_at cookie format is invalid. Please copy the complete cookie value.',
    'INVALID_JSESSIONID_FORMAT': 'The JSESSIONID cookie format is invalid. Please copy the complete cookie value including quotes.',
    'MISSING_CREDENTIALS': 'Both li_at and JSESSIONID cookies are required.',
    'RATE_LIMIT_ERROR': 'Too many requests. Please wait a moment and try again.',
    'NOT_FOUND': 'The requested profile was not found or is private.',
    'AUTHENTICATION_ERROR': 'Authentication failed. Please login again.',
    'AUTHENTICATION_FAILED': 'Unable to authenticate with LinkedIn. Please verify your cookies.',
    'NETWORK_ERROR': 'Unable to connect to LinkedIn. Please try again later.',
    'INVALID_SESSION': 'Your session has expired. Please login again.',
    'INVALID_PUBLIC_ID': 'Invalid LinkedIn profile ID format.',
    'INVALID_LIMIT': 'Post limit must be between 1 and 10.',
    'SYSTEM_ERROR': 'An unexpected error occurred. Please try again.'
  };
  
  // Check error code first
  if (messages[err.code]) {
    return messages[err.code];
  }
  
  // For ValidationError, check the message for specific error codes
  if (err.code === 'VALIDATION_ERROR' && messages[err.message]) {
    return messages[err.message];
  }
  
  return messages['SYSTEM_ERROR'];
}

