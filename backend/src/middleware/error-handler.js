import { getUserFriendlyMessage, AppError } from '../modules/errors.js';

/**
 * Error handler middleware
 * Centralized error handling with user-friendly messages
 */
export function errorHandler(err, req, res, next) {
  // Log error (exclude sensitive data)
  const logData = {
    code: err.code || 'UNKNOWN_ERROR',
    message: err.message,
    statusCode: err.statusCode || 500,
    path: req.path,
    method: req.method,
    ip: req.ip,
    timestamp: new Date().toISOString(),
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    hasLinkedInResponse: !!err.linkedinResponse
    // Never log: cookies, tokens, passwords
  };
  
  console.error('Error:', logData);
  
  // Use LinkedIn's error message if available, otherwise use user-friendly message
  let errorMessage = err.message;
  if (err.linkedinResponse) {
    // Prefer LinkedIn's error message
    errorMessage = err.linkedinResponse?.message || 
                   err.linkedinResponse?.error || 
                   err.message;
  } else {
    // Fall back to user-friendly message mapping
    errorMessage = getUserFriendlyMessage(err);
  }
  
  // Use the error's statusCode if available, otherwise default based on error type
  let statusCode = err.statusCode;
  if (!statusCode) {
    // Default status codes based on error type
    if (err.code === 'VALIDATION_ERROR') statusCode = 400;
    else if (err.code === 'AUTHENTICATION_ERROR') statusCode = 401;
    else if (err.code === 'NOT_FOUND') statusCode = 404;
    else if (err.code === 'RATE_LIMIT_ERROR') statusCode = 429;
    else if (err.code === 'NETWORK_ERROR') statusCode = 503;
    else statusCode = 500;
  }
  
  // Build response object
  const response = {
    success: false,
    error: err.code || 'UNKNOWN_ERROR',
    message: errorMessage
  };
  
  // Add retryAfter for rate limit errors
  if (err.retryAfter) {
    response.retryAfter = err.retryAfter;
  }
  
  // Include LinkedIn's error response if available (for debugging)
  if (err.linkedinResponse) {
    response.linkedinError = err.linkedinResponse;
  }
  
  // Send response
  res.status(statusCode).json(response);
}

/**
 * 404 handler
 */
export function notFoundHandler(req, res, next) {
  res.status(404).json({
    success: false,
    error: 'NOT_FOUND',
    message: 'Endpoint not found'
  });
}

