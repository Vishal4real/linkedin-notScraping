import * as sessionManager from './session-manager.js';
import { fetchVoyagerAPI } from './voyager-proxy.js';
import { AuthenticationError } from './errors.js';

/**
 * Get profile data from LinkedIn
 * @param {string} publicId - LinkedIn public identifier
 * @param {string} sessionToken - Session token
 * @returns {Promise<Object>} - Parsed profile data
 */
export async function getProfile(publicId, sessionToken) {
  // 1. Get session
  const session = await sessionManager.getSession(sessionToken);
  if (!session) throw new AuthenticationError('Invalid session');
  
  // 2. Build Voyager endpoint
  const endpoint = `/identity/profiles/${publicId}/profileView`;
  
  // 3. Fetch from LinkedIn
  const rawData = await fetchVoyagerAPI(endpoint, session);
  
  // 4. Parse and structure data
  return parseProfileData(rawData);
}

/**
 * Parse LinkedIn profile data
 * @param {Object} rawData - Raw response from LinkedIn API
 * @returns {Object} - Parsed profile data
 */
function parseProfileData(rawData) {
  const profile = rawData.profile || {};
  const profileView = rawData.profileView || {};
  
  return {
    id: profile.publicIdentifier || profile.id,
    publicIdentifier: profile.publicIdentifier || profile.id,
    firstName: profile.firstName?.text || profile.firstName || '',
    lastName: profile.lastName?.text || profile.lastName || '',
    headline: profile.headline?.text || profile.headline || '',
    profilePicture: extractProfilePicture(profile),
    location: extractLocation(profile),
    connections: extractConnectionCount(profileView),
    followerCount: profile.followersCount || 0,
    summary: profile.summary?.text || profile.summary || '',
    currentPosition: extractCurrentPosition(profileView),
    education: extractEducation(profileView)
  };
}

/**
 * Extract profile picture URL
 */
function extractProfilePicture(profile) {
  try {
    const picture = profile.profilePicture?.displayImageReference?.vectorImage ||
                   profile.profilePicture?.displayImage?.vectorImage;
    if (!picture) return null;
    
    const artifacts = picture.artifacts || [];
    if (artifacts.length === 0) return null;
    
    // Get largest image
    const largest = artifacts[artifacts.length - 1];
    const rootUrl = picture.rootUrl || '';
    const pathSegment = largest.fileIdentifyingUrlPathSegment || '';
    
    return rootUrl && pathSegment ? `${rootUrl}${pathSegment}` : null;
  } catch {
    return null;
  }
}

/**
 * Extract location data
 */
function extractLocation(profile) {
  try {
    const geo = profile.geoLocation || profile.location;
    if (!geo) return null;
    
    const geoData = geo.geo || geo;
    const city = geoData?.defaultLocalizedName || geoData?.city || '';
    const country = geoData?.country?.defaultLocalizedName || geoData?.country || '';
    
    if (!city && !country) return null;
    
    return {
      city: city || '',
      country: country || ''
    };
  } catch {
    return null;
  }
}

/**
 * Extract connection count
 */
function extractConnectionCount(profileView) {
  try {
    return profileView.profile?.networkinfo?.connectionsCount || 
           profileView.networkinfo?.connectionsCount ||
           0;
  } catch {
    return 0;
  }
}

/**
 * Extract current position
 */
function extractCurrentPosition(profileView) {
  try {
    const positions = profileView.positionView?.elements || 
                     profileView.positions?.elements ||
                     [];
    if (positions.length === 0) return null;
    
    const current = positions.find(p => !p.timePeriod?.endDate) || positions[0];
    
    return {
      title: current.title?.text || current.title || '',
      companyName: current.companyName?.text || current.companyName || '',
      location: current.locationName?.text || current.locationName || ''
    };
  } catch {
    return null;
  }
}

/**
 * Extract education
 */
function extractEducation(profileView) {
  try {
    const schools = profileView.educationView?.elements || 
                   profileView.education?.elements ||
                   [];
    return schools.slice(0, 3).map(school => ({
      schoolName: school.schoolName?.text || school.schoolName || '',
      degreeName: school.degreeName?.text || school.degreeName || '',
      fieldOfStudy: school.fieldOfStudy?.text || school.fieldOfStudy || ''
    }));
  } catch {
    return [];
  }
}

export default {
  getProfile
};

