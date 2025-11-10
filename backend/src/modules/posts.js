import * as sessionManager from './session-manager.js';
import { fetchVoyagerAPI } from './voyager-proxy.js';
import { getProfile } from './profile.js';
import { AuthenticationError } from './errors.js';

/**
 * Get user's recent posts
 * @param {string} publicId - LinkedIn public identifier
 * @param {string} sessionToken - Session token
 * @param {number} limit - Maximum number of posts (default: 5, max: 10)
 * @returns {Promise<Array>} - Array of post objects
 */
export async function getPosts(publicId, sessionToken, limit = 5) {
  // 1. Get session
  const session = await sessionManager.getSession(sessionToken);
  if (!session) throw new AuthenticationError('Invalid session');
  
  // 2. First, get profile to extract URN
  const profile = await getProfile(publicId, sessionToken);
  
  // Build profile URN - LinkedIn uses different formats
  let profileUrn = `urn:li:fsd_profile:${profile.id}`;
  
  // Alternative URN format if needed
  if (!profile.id) {
    profileUrn = `urn:li:member:${publicId}`;
  }
  
  // 3. Build Voyager endpoint for posts
  const params = new URLSearchParams({
    count: Math.min(limit, 10).toString(),
    q: 'memberShareFeed',
    moduleKey: 'member-shares:phone',
    profileUrn: profileUrn,
    start: '0'
  });
  
  const endpoint = `/feed/updates?${params.toString()}`;
  
  // 4. Fetch from LinkedIn
  const rawData = await fetchVoyagerAPI(endpoint, session);
  
  // 5. Parse and return posts
  return parsePostsData(rawData, limit);
}

/**
 * Parse posts data from LinkedIn API response
 * @param {Object} rawData - Raw response from LinkedIn API
 * @param {number} limit - Maximum number of posts
 * @returns {Array} - Array of parsed post objects
 */
function parsePostsData(rawData, limit) {
  const elements = rawData.elements || rawData.included || [];
  const posts = [];
  
  for (let i = 0; i < Math.min(elements.length, limit); i++) {
    const update = elements[i];
    
    try {
      const post = {
        postId: extractPostId(update),
        text: extractPostText(update),
        createdAt: extractCreatedAt(update),
        permalink: buildPermalink(extractPostId(update)),
        likeCount: extractLikeCount(update),
        commentCount: extractCommentCount(update),
        shareCount: extractShareCount(update),
        media: extractMedia(update)
      };
      
      // Only add posts with content
      if (post.postId || post.text) {
        posts.push(post);
      }
    } catch (error) {
      // Skip malformed posts
      console.warn('Skipping malformed post:', error.message);
      continue;
    }
  }
  
  return posts;
}

/**
 * Extract post ID/URN
 */
function extractPostId(update) {
  return update.updateMetadata?.urn || 
         update.urn ||
         update.entityUrn ||
         '';
}

/**
 * Extract post text
 */
function extractPostText(update) {
  return update.commentary?.text?.text || 
         update.commentary?.text ||
         update.value?.com?.linkedin?.voyager?.feed?.render?.UpdateV2?.commentary?.text?.text ||
         update.text?.text ||
         update.text ||
         '';
}

/**
 * Extract timestamp
 */
function extractCreatedAt(update) {
  const timestamp = update.actor?.subDescription?.createdAt ||
                   update.updateMetadata?.createdAt ||
                   update.createdAt ||
                   update.created?.time ||
                   Date.now();
  
  return new Date(timestamp).toISOString();
}

/**
 * Build permalink
 */
function buildPermalink(urn) {
  if (!urn) return '';
  
  // Extract activity ID from URN if present
  const activityMatch = urn.match(/activity:(\d+)/);
  if (activityMatch) {
    return `https://www.linkedin.com/feed/update/${urn}/`;
  }
  
  // Fallback
  return `https://www.linkedin.com/feed/update/${urn}/`;
}

/**
 * Extract like count
 */
function extractLikeCount(update) {
  return update.socialDetail?.totalSocialActivityCounts?.numLikes || 
         update.socialDetail?.numLikes ||
         update.likes?.totalCount ||
         0;
}

/**
 * Extract comment count
 */
function extractCommentCount(update) {
  return update.socialDetail?.totalSocialActivityCounts?.numComments || 
         update.socialDetail?.numComments ||
         update.comments?.totalCount ||
         0;
}

/**
 * Extract share count
 */
function extractShareCount(update) {
  return update.socialDetail?.totalSocialActivityCounts?.numShares || 
         update.socialDetail?.numShares ||
         update.shares?.totalCount ||
         0;
}

/**
 * Extract media (images, documents, videos)
 */
function extractMedia(update) {
  const media = [];
  const content = update.content || update.media || {};
  
  // Images
  if (content.com?.linkedin?.voyager?.feed?.render?.ImageComponent) {
    const imageComponent = content.com.linkedin.voyager.feed.render.ImageComponent;
    const images = imageComponent.images || [];
    
    images.forEach(img => {
      const vectorImage = img.attributes?.[0]?.vectorImage || img.vectorImage;
      if (vectorImage) {
        const rootUrl = vectorImage.rootUrl || '';
        const pathSegment = vectorImage.artifacts?.[0]?.fileIdentifyingUrlPathSegment || '';
        if (rootUrl && pathSegment) {
          media.push({
            type: 'IMAGE',
            url: `${rootUrl}${pathSegment}`
          });
        }
      }
    });
  }
  
  // Documents
  if (content.com?.linkedin?.voyager?.feed?.render?.DocumentComponent) {
    const docComponent = content.com.linkedin.voyager.feed.render.DocumentComponent;
    media.push({
      type: 'DOCUMENT',
      url: docComponent.url || '',
      title: docComponent.title || ''
    });
  }
  
  // Videos
  if (content.com?.linkedin?.voyager?.feed?.render?.VideoComponent) {
    media.push({
      type: 'VIDEO',
      url: ''  // LinkedIn videos need special handling
    });
  }
  
  return media;
}

export default {
  getPosts
};

