import { AuthenticationError } from '../modules/errors.js';
import * as sessionManager from '../modules/session-manager.js';

/**
 * Extract session token from request
 * @param {Object} req - Express request object
 * @returns {string|null} - Session token or null
 */
export function extractSessionToken(req) {
  const authHeader = req.headers.authorization;
  
  if (!authHeader) return null;
  
  // Format: "Bearer <token>"
  const parts = authHeader.split(' ');
  
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }
  
  return parts[1];
}

/**
 * Authentication middleware
 * Validates session token and attaches session to request
 */
export async function authMiddleware(req, res, next) {
  try {
    console.log("authMiddleware reached here-----------")
    const sessionToken = extractSessionToken(req);
    console.log("sessionToken ----------- request reached here", sessionToken)
    if (!sessionToken) {
      throw new AuthenticationError('No session token provided');
    }
    
    const isValid = await sessionManager.validateSession(sessionToken);
    
    if (!isValid) {
      throw new AuthenticationError('Invalid or expired session');
    }
    
    // Attach session token to request
    req.sessionToken = sessionToken;
    next();
    
  } catch (error) {
    next(error);
  }
}

