import express from 'express';
import { ValidationError } from '../modules/errors.js';
import { validatePublicIdFormat } from '../utils/validation.js';
import { getProfile } from '../modules/profile.js';
import * as sessionManager from '../modules/session-manager.js';
import { authMiddleware } from '../middleware/auth.js';
import { rateLimitMiddleware } from '../modules/rate-limiter.js';

const router = express.Router();

/**
 * GET /api/v1/profile/me
 * Get logged-in user's profile
 */
router.get('/me', authMiddleware, rateLimitMiddleware, async (req, res, next) => {
  try {
    console.log("request reached here-----------")
    const sessionToken = req.sessionToken;
    const session = await sessionManager.getSession(sessionToken);
    
    if (!session) {
      throw new ValidationError('INVALID_SESSION');
    }
    console.log("session.profileId ----------- request reached here", session.profileId)
    const profile = await getProfile(session.profileId, sessionToken);
    
    res.json({
      success: true,
      profile
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/v1/profile/:publicId
 * Get any user's profile by public ID
 */
router.get('/:publicId', authMiddleware, rateLimitMiddleware, async (req, res, next) => {
  try {
    const { publicId } = req.params;
    const sessionToken = req.sessionToken;
    
    // Validate publicId format
    if (!validatePublicIdFormat(publicId)) {
      throw new ValidationError('INVALID_PUBLIC_ID');
    }
    
    const profile = await getProfile(publicId, sessionToken);
    
    res.json({
      success: true,
      profile
    });
  } catch (error) {
    next(error);
  }
});

export default router;

