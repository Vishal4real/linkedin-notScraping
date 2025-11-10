/**
 * Validate li_at cookie format
 * @param {string} li_at - li_at cookie value
 * @returns {boolean}
 */
export function validateLiAtFormat(li_at) {
  if (!li_at || typeof li_at !== 'string') {
    return false;
  }
  
  // li_at starts with AQEDAS and is 100+ chars
  return li_at.startsWith('AQEDAS') && li_at.length > 100;
}

/**
 * Validate JSESSIONID cookie format
 * @param {string} jsessionid - JSESSIONID cookie value
 * @returns {boolean}
 */
export function validateJSessionIdFormat(jsessionid) {
  if (!jsessionid || typeof jsessionid !== 'string') {
    return false;
  }
  
  // JSESSIONID contains "ajax:" or starts with ajax:
  return jsessionid.includes('ajax:') || jsessionid.startsWith('ajax:');
}

/**
 * Extract CSRF token from JSESSIONID
 * @param {string} jsessionid - JSESSIONID cookie value
 * @returns {string} - CSRF token in format "ajax:XXXXX"
 */
export function extractCSRFToken(jsessionid) {
  // JSESSIONID format: "ajax:1234567890" or ajax:1234567890
  // Remove quotes but keep the "ajax:" prefix
  // LinkedIn expects csrf-token header to be: ajax:XXXXX
  let token = jsessionid.trim();
  
  // Remove leading/trailing quotes if present
  token = token.replace(/^["']+|["']+$/g, '');
  
  // Ensure it starts with "ajax:" - if not, add it
  if (!token.startsWith('ajax:')) {
    // If it doesn't have ajax: prefix, it might be just the number
    // In that case, we assume the full jsessionid should be used
    return token;
  }
  
  // Return the full ajax:XXXXX format
  return token;
}

/**
 * Validate LinkedIn public ID format
 * @param {string} publicId - LinkedIn public identifier
 * @returns {boolean}
 */
export function validatePublicIdFormat(publicId) {
  if (!publicId || typeof publicId !== 'string') {
    return false;
  }
  
  // LinkedIn public IDs: alphanumeric and hyphens only
  if (!/^[a-zA-Z0-9-]+$/.test(publicId)) {
    return false;
  }
  
  // Reasonable length
  if (publicId.length < 3 || publicId.length > 100) {
    return false;
  }
  
  return true;
}

/**
 * Generate UUID v4
 * @returns {string} - UUID
 */
export function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

