import express from 'express';
import { ValidationError, AuthenticationError } from '../modules/errors.js';
import { validateLiAtFormat, validateJSessionIdFormat, extractCSRFToken } from '../utils/validation.js';
import * as sessionManager from '../modules/session-manager.js';
import { fetchVoyagerAPI } from '../modules/voyager-proxy.js';
import { authMiddleware, extractSessionToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * POST /api/v1/auth/login
 * Authenticate user with LinkedIn cookies
 */
router.post('/login', async (req, res, next) => {
  try {
    let { li_at, jsessionid } = req.body;
    
    // Debug logging (remove sensitive data in production)
    console.log('Login attempt:', {
      hasLiAt: !!li_at,
      hasJSessionId: !!jsessionid,
      liAtLength: li_at?.length || 0,
      jsessionIdLength: jsessionid?.length || 0,
      jsessionIdFirstChars: jsessionid?.substring(0, 20)
    });
    
    // 1. Validate input
    if (!li_at || !jsessionid) {
      console.log('Validation failed: Missing credentials');
      throw new ValidationError('MISSING_CREDENTIALS');
    }
    
    // 2. Sanitize cookies - remove leading/trailing quotes and whitespace
    li_at = li_at.trim();
    jsessionid = jsessionid.trim().replace(/^['"]+|['"]+$/g, ''); // Remove quotes from JSESSIONID
    
    console.log('After sanitization:', {
      jsessionIdLength: jsessionid?.length,
      jsessionIdFirstChars: jsessionid?.substring(0, 20)
    });
    
    // 3. Validate cookie formats
    if (!validateLiAtFormat(li_at)) {
      console.log('Validation failed: Invalid li_at format', {
        startsWithAQEDAS: li_at?.startsWith('AQEDAS'),
        length: li_at?.length
      });
      throw new ValidationError('INVALID_LI_AT_FORMAT');
    }
    
    if (!validateJSessionIdFormat(jsessionid)) {
      console.log('Validation failed: Invalid JSESSIONID format', {
        includesAjax: jsessionid?.includes('ajax:'),
        startsWithAjax: jsessionid?.startsWith('ajax:'),
        value: jsessionid?.substring(0, 30)
      });
      throw new ValidationError('INVALID_JSESSIONID_FORMAT');
    }
    
    // 4. Extract CSRF token
    const csrfToken = extractCSRFToken(jsessionid);
    console.log('Extracted CSRF token:', csrfToken?.substring(0, 10) + '...');
    
    // 5. Validate cookies by fetching user profile
    // Create temporary session object for validation
    const tempSession = {
      li_at,
      jsessionid,
      csrf_token: csrfToken,
      sessionToken: 'temp'
    };
    
    let profileData;
    try {
      console.log('Attempting to fetch profile from LinkedIn...');
      
      try {
        profileData = await fetchVoyagerAPI('/me', tempSession);
        console.log('Profile fetch successful from /me', profileData);
      } catch (firstError) {
        // If that fails, try alternative endpoint
        console.log("/me failed")

      }
    } catch (error) {
      console.error('Error fetching profile:', {
        errorName: error.constructor.name,
        errorMessage: error.message,
        errorCode: error.code,
        status: error.response?.status || error.statusCode,
        statusText: error.response?.statusText,
        hasLinkedInResponse: !!error.linkedinResponse,
        linkedinResponse: error.linkedinResponse
      });
      
      // If it's an AuthenticationError from LinkedIn, preserve the LinkedIn response
      if (error instanceof AuthenticationError) {
        // Create a ValidationError but preserve LinkedIn's error details
        const validationError = new ValidationError('INVALID_COOKIES');
        validationError.linkedinResponse = error.linkedinResponse;
        validationError.statusCode = error.statusCode || 401;
        throw validationError;
      }
      
      // Handle axios response errors
      if (error.response?.status === 401 || error.response?.status === 403) {
        const validationError = new ValidationError('INVALID_COOKIES');
        validationError.linkedinResponse = error.response?.data;
        validationError.statusCode = error.response?.status;
        throw validationError;
      }
      
      // For other errors, preserve LinkedIn response if available
      const validationError = new ValidationError('AUTHENTICATION_FAILED');
      if (error.linkedinResponse) {
        validationError.linkedinResponse = error.linkedinResponse;
      }
      if (error.statusCode) {
        validationError.statusCode = error.statusCode;
      }
      throw validationError;
    }
    
    // Extract profile ID from response - handle different response structures
    console.log('Profile data structure:', {
      hasProfile: !!profileData?.miniProfile,
      hasPublicIdentifier: !!profileData?.miniProfile?.publicIdentifier,
      hasId: !!profileData?.plainId,
      topLevelKeys: profileData ? Object.keys(profileData) : []
    });
    
    const profileId = profileData?.profile?.publicIdentifier || 
                     profileData?.profile?.id ||
                     profileData?.publicIdentifier ||
                     profileData?.plainId ||
                     profileData?.data?.publicIdentifier ||
                     profileData?.data?.id;
    
    if (!profileId) {
      console.error('Could not extract profile ID from response:', JSON.stringify(profileData).substring(0, 500));
      throw new ValidationError('AUTHENTICATION_FAILED');
    }
    
    console.log('Extracted profile ID:', profileId);
    
    // 5. Create session
    const sessionToken = await sessionManager.createSession(
      li_at,
      jsessionid,
      profileId
    );
    
    // 6. Return success

    res.json({
      success: true,
      sessionToken,
      message: 'Login successful'
    });
    
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/v1/auth/validate
 * Validate existing session
 */
router.post('/validate', async (req, res, next) => {
  try {
    const { sessionToken } = req.body;
    
    if (!sessionToken) {
      return res.json({
        valid: false,
        expiresIn: 0
      });
    }
    
    const isValid = await sessionManager.validateSession(sessionToken);
    
    if (!isValid) {
      return res.json({
        valid: false,
        expiresIn: 0
      });
    }
    
    const session = await sessionManager.getSession(sessionToken);
    const expiresIn = Math.floor((session.expiresAt - Date.now()) / 1000);
    
    res.json({
      valid: true,
      expiresIn
    });
    
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/v1/auth/logout
 * Logout and destroy session
 */
router.post('/logout', authMiddleware, async (req, res, next) => {
  try {
    const sessionToken = extractSessionToken(req);
    
    if (sessionToken) {
      await sessionManager.deleteSession(sessionToken);
    }
    
    res.json({
      success: true,
      message: 'Logged out successfully'
    });
    
  } catch (error) {
    next(error);
  }
});

export default router;

