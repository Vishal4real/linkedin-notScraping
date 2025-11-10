import axios from 'axios';
import { getDecryptedLiAt } from './session-manager.js';
import { generateUUID } from '../utils/validation.js';
import { AuthenticationError, RateLimitError, NotFoundError, NetworkError } from './errors.js';
import * as sessionManager from './session-manager.js';

/**
 * Build Voyager API headers
 * @param {Object} session - Session object
 * @param {string} li_at - Decrypted li_at cookie
 * @returns {Object} - Headers object
 */
function buildVoyagerHeaders(session, li_at) {
  let { jsessionid, csrf_token } = session;
  
  // Ensure JSESSIONID doesn't have quotes (sanitize if needed)
  // It should be in format: ajax:1234567890
  jsessionid = jsessionid.trim().replace(/^['"]+|['"]+$/g, '');
  
  // Generate page instance UUID
  const pageInstanceUuid = generateUUID();
  
  // Get timezone offset (default to 0 if not available)
  const timezoneOffset = new Date().getTimezoneOffset() / -60; // Convert to hours
  
  return {
    // Cookies - both required
    // LinkedIn expects JSESSIONID with quotes in Cookie header
    'Cookie': `li_at=${li_at}; JSESSIONID="${jsessionid}";`,
    
    // CSRF token from JSESSIONID - should be in format "ajax:XXXXX"
    'csrf-token': csrf_token,
    
    // LinkedIn protocol version
    'x-restli-protocol-version': '2.0.0',
    
    // Language
    'x-li-lang': 'en_US',
    
    // Client tracking data - matching exact format from requirements
    'x-li-track': JSON.stringify({
      'clientVersion': '1.2.*',
      'osName': 'web',
      'timezoneOffset': timezoneOffset,
      'deviceFormFactor': 'DESKTOP'
    }),
    
    // Page instance (random UUID for each request)
    'x-li-page-instance': `urn:li:page:d_flagship3_profile_view_base;${pageInstanceUuid}`,
    
    // Standard browser headers - exact format as specified
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    'Accept': 'application/json',
    'accept-language': 'en-US,en;q=0.9',
    'referer': 'https://www.linkedin.com/',
    'sec-fetch-dest': 'empty',
    'sec-fetch-mode': 'cors',
    'sec-fetch-site': 'same-origin'
  };
}

/**
 * Log headers in table format
 * @param {Object} headers - Headers object
 * @param {string} li_at - li_at cookie value (masked)
 * @param {string} jsessionid - JSESSIONID value (masked)
 */
function logHeadersTable(headers, li_at, jsessionid) {
  // Show actual cookie values for debugging (user is providing these)
  const cookieValue = `li_at=${li_at}; JSESSIONID="${jsessionid}";`;
  const csrfToken = headers['csrf-token'];
  const protocolVersion = headers['x-restli-protocol-version'];
  const lang = headers['x-li-lang'];
  const track = headers['x-li-track'];
  const pageInstance = headers['x-li-page-instance'];
  const userAgent = headers['User-Agent'];
  const accept = headers['Accept'];
  
  console.log('\n' + '='.repeat(120));
  console.log('REQUEST HEADERS:');
  console.log('='.repeat(120));
  console.log('| Key                         | Value                                                                                        |');
  console.log('| --------------------------- | -------------------------------------------------------------------------------------------- |');
  
  // Format Cookie header - truncate if too long for display
  const cookieDisplay = cookieValue.length > 100 ? cookieValue.substring(0, 97) + '...' : cookieValue;
  console.log(`| Cookie                      | ${cookieDisplay.padEnd(88)} |`);
  
  // Format other headers
  const csrfDisplay = csrfToken.length > 88 ? csrfToken.substring(0, 85) + '...' : csrfToken;
  console.log(`| csrf-token                  | ${csrfDisplay.padEnd(88)} |`);
  console.log(`| x-restli-protocol-version   | ${protocolVersion.padEnd(88)} |`);
  console.log(`| x-li-lang                   | ${lang.padEnd(88)} |`);
  
  // Format x-li-track (JSON string)
  const trackDisplay = track.length > 88 ? track.substring(0, 85) + '...' : track;
  console.log(`| x-li-track                  | ${trackDisplay.padEnd(88)} |`);
  
  // Format x-li-page-instance (UUID)
  const pageInstanceDisplay = pageInstance.length > 88 ? pageInstance.substring(0, 85) + '...' : pageInstance;
  console.log(`| x-li-page-instance          | ${pageInstanceDisplay.padEnd(88)} |`);
  
  // Format User-Agent
  const userAgentDisplay = userAgent.length > 88 ? userAgent.substring(0, 85) + '...' : userAgent;
  console.log(`| User-Agent                  | ${userAgentDisplay.padEnd(88)} |`);
  
  // Format Accept
  const acceptDisplay = accept.length > 88 ? accept.substring(0, 85) + '...' : accept;
  console.log(`| Accept                      | ${acceptDisplay.padEnd(88)} |`);
  
  console.log('='.repeat(120) + '\n');
}

/**
 * Fetch from LinkedIn Voyager API
 * @param {string} endpoint - API endpoint (e.g., '/identity/profiles/me')
 * @param {Object} session - Session object
 * @param {Object} options - Request options (method, body, etc.)
 * @returns {Promise<Object>} - Response data
 */
export async function fetchVoyagerAPI(endpoint, session, options = {}) {
  const url = `https://www.linkedin.com/voyager/api${endpoint}`;
  
  // Decrypt li_at if encrypted
  const li_at = getDecryptedLiAt(session);
  
  const headers = buildVoyagerHeaders(session, li_at);
  
  // Log headers in table format
  logHeadersTable(headers, li_at, session.jsessionid);
  
  // Log request details
  console.log(`LinkedIn API Request: ${options.method || 'GET'} ${url}\n`);
  
  try {
    const response = await axios({
      method: options.method || 'GET',
      url,
      headers,
      data: options.body,
      maxRedirects: 5,
      timeout: 30000,
      validateStatus: (status) => status < 500 // Don't throw on 4xx
    });
    
    console.log(`LinkedIn API Response: ${response.status} ${response.statusText}`);
    if (response.data && typeof response.data === 'object') {
      console.log('Response data keys:', Object.keys(response.data));
    }
    console.log('');
    
    // Handle rate limiting
    if (response.status === 429) {
      const retryAfter = parseInt(response.headers['retry-after']) || 60;
      const errorMessage = response.data?.message || 'Rate limit exceeded';
      throw new RateLimitError(errorMessage, retryAfter, response.data);
    }
    
    // Handle authentication errors
    if (response.status === 401 || response.status === 403) {
      console.error('LinkedIn API Auth Error:');
      console.error('Status:', response.status, response.statusText);
      console.error('Response:', JSON.stringify(response.data, null, 2));
      console.error('');
      
      if (session.sessionToken && session.sessionToken !== 'temp') {
        await sessionManager.deleteSession(session.sessionToken);
      }
      
      const errorMessage = response.data?.message || 
                          response.data?.error || 
                          'Session expired or invalid';
      const error = new AuthenticationError(errorMessage);
      error.linkedinResponse = response.data;
      error.statusCode = response.status;
      throw error;
    }
    
    // Handle not found
    if (response.status === 404) {
      const errorMessage = response.data?.message || 'Resource not found';
      const error = new NotFoundError(errorMessage);
      error.linkedinResponse = response.data;
      throw error;
    }
    
    // Throw error for other 4xx/5xx
    if (response.status >= 400) {
      console.error('LinkedIn API Error:');
      console.error('Status:', response.status, response.statusText);
      console.error('Response:', JSON.stringify(response.data, null, 2));
      console.error('');
      
      const errorMessage = response.data?.message || 
                          response.data?.error || 
                          `LinkedIn API returned status ${response.status}: ${response.statusText}`;
      const error = new NetworkError(errorMessage);
      error.linkedinResponse = response.data;
      error.statusCode = response.status;
      throw error;
    }
    
    return response.data;
    
  } catch (error) {
    // Re-throw our custom errors (they already have LinkedIn response data)
    if (error instanceof AuthenticationError || 
        error instanceof RateLimitError || 
        error instanceof NotFoundError || 
        error instanceof NetworkError) {
      throw error;
    }
    
    // Handle axios errors
    if (error.response) {
      const status = error.response.status;
      const responseData = error.response.data;
      
      console.error('LinkedIn API Error (from axios):');
      console.error('Status:', status, error.response.statusText);
      console.error('Response:', JSON.stringify(responseData, null, 2));
      console.error('');
      
      if (status === 429) {
        const retryAfter = parseInt(error.response.headers['retry-after']) || 60;
        const errorMessage = responseData?.message || 'Rate limit exceeded';
        const rateLimitError = new RateLimitError(errorMessage, retryAfter, responseData);
        rateLimitError.linkedinResponse = responseData;
        throw rateLimitError;
      }
      
      if (status === 401 || status === 403) {
        if (session.sessionToken && session.sessionToken !== 'temp') {
          await sessionManager.deleteSession(session.sessionToken);
        }
        const errorMessage = responseData?.message || 
                            responseData?.error || 
                            'Session expired or invalid';
        const authError = new AuthenticationError(errorMessage);
        authError.linkedinResponse = responseData;
        authError.statusCode = status;
        throw authError;
      }
      
      if (status === 404) {
        const errorMessage = responseData?.message || 'Resource not found';
        const notFoundError = new NotFoundError(errorMessage);
        notFoundError.linkedinResponse = responseData;
        throw notFoundError;
      }
      
      // Other 4xx/5xx errors
      const errorMessage = responseData?.message || 
                          responseData?.error || 
                          `LinkedIn API returned status ${status}`;
      const networkError = new NetworkError(errorMessage);
      networkError.linkedinResponse = responseData;
      networkError.statusCode = status;
      throw networkError;
    }
    
    // Network/timeout errors
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      console.error('Request timeout:', error.message);
      throw new NetworkError('Request timeout - LinkedIn may be slow or unavailable');
    }
    
    if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
      console.error('Connection error:', error.message);
      throw new NetworkError('Failed to connect to LinkedIn');
    }
    
    console.error('Unknown error:', error.message);
    throw new NetworkError('Failed to connect to LinkedIn');
  }
}

export default {
  fetchVoyagerAPI
};

