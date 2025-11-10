import { encrypt, decrypt } from '../utils/encryption.js';
import { extractCSRFToken, generateUUID } from '../utils/validation.js';

// In-memory session storage (development)
const sessions = new Map();

const SESSION_TTL = parseInt(process.env.SESSION_TTL) || (24 * 60 * 60 * 1000); // 24 hours

/**
 * Create a new session
 * @param {string} li_at - LinkedIn authentication cookie
 * @param {string} jsessionid - LinkedIn session cookie
 * @param {string} profileId - User's LinkedIn public identifier
 * @returns {Promise<string>} - Session token
 */
export async function createSession(li_at, jsessionid, profileId) {
  const sessionToken = generateUUID();
  const csrfToken = extractCSRFToken(jsessionid);
  
  const session = {
    sessionToken,
    li_at: encrypt(li_at),
    jsessionid,
    csrf_token: csrfToken,
    profileId,
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL,
    lastAccessedAt: Date.now()
  };
  
  sessions.set(sessionToken, session);
  return sessionToken;
}

/**
 * Get existing session
 * @param {string} sessionToken - Session token
 * @returns {Promise<Object|null>} - Session object or null
 */
export async function getSession(sessionToken) {
  const session = sessions.get(sessionToken);
  
  if (!session) return null;
  
  // Check expiry
  if (Date.now() > session.expiresAt) {
    sessions.delete(sessionToken);
    return null;
  }
  
  // Update last accessed
  session.lastAccessedAt = Date.now();
  return session;
}

/**
 * Validate session exists and is valid
 * @param {string} sessionToken - Session token
 * @returns {Promise<boolean>}
 */
export async function validateSession(sessionToken) {
  const session = await getSession(sessionToken);
  return session !== null;
}

/**
 * Delete session (logout)
 * @param {string} sessionToken - Session token
 * @returns {Promise<boolean>}
 */
export async function deleteSession(sessionToken) {
  return sessions.delete(sessionToken);
}

/**
 * Cleanup expired sessions
 */
export async function cleanExpiredSessions() {
  const now = Date.now();
  let cleanedCount = 0;
  
  for (const [token, session] of sessions.entries()) {
    if (now > session.expiresAt) {
      sessions.delete(token);
      cleanedCount++;
    }
  }
  
  return cleanedCount;
}

/**
 * Get decrypted li_at from session
 * @param {Object} session - Session object
 * @returns {string} - Decrypted li_at cookie
 */
export function getDecryptedLiAt(session) {
  // Check if already decrypted (plain text)
  if (!session.li_at.includes(':')) {
    return session.li_at;
  }
  
  return decrypt(session.li_at);
}

// Start cleanup interval (run every hour)
setInterval(async () => {
  try {
    const cleaned = await cleanExpiredSessions();
    if (cleaned > 0) {
      console.log(`Cleaned up ${cleaned} expired sessions`);
    }
  } catch (error) {
    console.error('Error cleaning expired sessions:', error);
  }
}, 60 * 60 * 1000); // 1 hour

export default {
  createSession,
  getSession,
  validateSession,
  deleteSession,
  cleanExpiredSessions,
  getDecryptedLiAt
};

