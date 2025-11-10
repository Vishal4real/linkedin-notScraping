import express from 'express';
import { ValidationError } from '../modules/errors.js';
import { validatePublicIdFormat } from '../utils/validation.js';
import { getPosts } from '../modules/posts.js';
import { authMiddleware } from '../middleware/auth.js';
import { rateLimitMiddleware } from '../modules/rate-limiter.js';

const router = express.Router();

/**
 * GET /api/v1/profile/:publicId/posts
 * Get user's most recent posts
 */
router.get('/:publicId/posts', authMiddleware, rateLimitMiddleware, async (req, res, next) => {
  try {
    const { publicId } = req.params;
    const limit = parseInt(req.query.limit) || 5;
    const sessionToken = req.sessionToken;
    
    // Validate publicId format
    if (!validatePublicIdFormat(publicId)) {
      throw new ValidationError('INVALID_PUBLIC_ID');
    }
    
    // Validate limit
    if (limit < 1 || limit > 10) {
      throw new ValidationError('INVALID_LIMIT');
    }
    
    const posts = await getPosts(publicId, sessionToken, limit);
    
    res.json({
      success: true,
      posts
    });
  } catch (error) {
    next(error);
  }
});

export default router;

