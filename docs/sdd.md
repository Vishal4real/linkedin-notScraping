# LinkedIn Voyager Proxy Platform
## System Design Document (SDD)

---

## 1. Architecture Overview

### 1.1 High-Level Architecture

```
┌─────────────────┐
│   User Browser  │
│  (Chrome/Edge)  │
└────────┬────────┘
         │ HTTPS
         │
         v
┌─────────────────────────────────────┐
│     React Frontend (SPA)             │
│  ┌──────────┬──────────┬─────────┐  │
│  │  Login   │ Profile  │  Posts  │  │
│  │Component │Viewer    │List     │  │
│  └──────────┴──────────┴─────────┘  │
└────────┬────────────────────────────┘
         │ REST API (JSON)
         │
         v
┌─────────────────────────────────────────────────┐
│         Backend API Server (Express/FastAPI)     │
│  ┌──────────────┬──────────────┬──────────────┐ │
│  │   Session    │   Voyager    │    Rate      │ │
│  │   Manager    │   Proxy      │   Limiter    │ │
│  └──────────────┴──────────────┴──────────────┘ │
│  ┌──────────────┬──────────────┬──────────────┐ │
│  │    Auth      │   Profile    │    Posts     │ │
│  │   Module     │   Module     │   Module     │ │
│  └──────────────┴──────────────┴──────────────┘ │
└────────┬────────────────────────────────────────┘
         │ HTTPS + Cookies
         │
         v
┌─────────────────────────────────────┐
│   LinkedIn Voyager API               │
│   (www.linkedin.com/voyager/api/*)   │
└─────────────────────────────────────┘
```

### 1.2 Technology Stack

**Frontend:**
- React 18.x
- React Router for navigation
- Axios for HTTP requests
- Tailwind CSS for styling
- No state persistence (in-memory only)

**Backend:**
- Node.js 18+ with Express.js OR Python 3.10+ with FastAPI
- In-memory session storage (Map/Dict) or Redis for production
- Crypto module for cookie encryption
- Axios/httpx for HTTP requests

**Infrastructure:**
- HTTPS with SSL/TLS certificates
- CORS configuration
- Rate limiting middleware
- Logging middleware

---

## 2. Component Design

### 2.1 Frontend Components

#### 2.1.1 LoginPage Component
**Purpose:** Collect user's LinkedIn cookies and authenticate

**State:**
```javascript
{
  li_at: string,           // User's li_at cookie
  jsessionid: string,      // User's JSESSIONID cookie
  isLoading: boolean,      // Show loading spinner during auth
  error: string | null     // Error message to display
}
```

**Methods:**
- `handleInputChange(field, value)` - Updates cookie inputs
- `validateCookies()` - Client-side format validation
- `handleLogin()` - Submits cookies to backend
- `showError(message)` - Displays error messages

**API Calls:**
- `POST /api/v1/auth/login`

**UI Elements:**
- Text input for li_at (password type for security)
- Text input for JSESSIONID (password type)
- Login button
- Error message display area
- Loading spinner overlay
- Help text with cookie extraction instructions

---

#### 2.1.2 ProfileDashboard Component
**Purpose:** Display logged-in user's profile after successful login

**State:**
```javascript
{
  profile: {
    id: string,
    firstName: string,
    lastName: string,
    headline: string,
    profilePicture: string | null,
    location: { city: string, country: string },
    connections: number,
    followerCount: number,
    summary: string
  },
  isLoading: boolean,
  error: string | null
}
```

**Methods:**
- `fetchMyProfile()` - Loads own profile automatically on mount
- `handleLogout()` - Clears session and redirects to login
- `navigateToSearch()` - Opens search interface

**API Calls:**
- `GET /api/v1/profile/me`

**UI Elements:**
- Profile picture (circular, with fallback)
- Name and headline
- Location with icon
- Connection/follower counts
- About/summary section
- "Search Other Profiles" button
- Logout button

---

#### 2.1.3 SearchBar Component
**Purpose:** Allow searching for other LinkedIn profiles

**State:**
```javascript
{
  searchQuery: string,     // LinkedIn public ID entered by user
  isSearching: boolean,    // Show loading during search
  error: string | null     // Search-specific errors
}
```

**Methods:**
- `handleSearch(publicId)` - Triggers profile search
- `validatePublicId(id)` - Validates LinkedIn ID format (alphanumeric, hyphens)
- `clearSearch()` - Resets search state

**Props:**
- `onSearchComplete(profile)` - Callback with search results

**API Calls:**
- `GET /api/v1/profile/:publicId`

**UI Elements:**
- Search input field with placeholder
- Search button or Enter key trigger
- Loading indicator
- Clear button
- Format hint text

---

#### 2.1.4 ProfileViewer Component
**Purpose:** Display any user's profile (own or searched)

**Props:**
```javascript
{
  profile: ProfileData,
  isOwnProfile: boolean,
  onViewPosts: (publicId) => void,
  onViewActivity: (publicId) => void
}
```

**Rendering:**
- Profile picture with fallback
- Name and headline
- Location and connections
- Summary section
- "View Posts" button
- "View Activity" button (if not own profile)

**Conditional Display:**
- Show "Edit Profile on LinkedIn" link if own profile
- Show "View on LinkedIn" link if searched profile

---

#### 2.1.5 PostsList Component
**Purpose:** Display user's 5 most recent posts

**State:**
```javascript
{
  posts: Array<{
    postId: string,
    text: string,
    createdAt: string,
    permalink: string,
    likeCount: number,
    commentCount: number,
    shareCount: number,
    media: Array<{ type: string, url: string }>
  }>,
  isLoading: boolean,
  error: string | null
}
```

**Methods:**
- `fetchPosts(publicId)` - Loads posts for user
- `openPost(permalink)` - Opens LinkedIn post in new tab
- `formatTimestamp(date)` - Converts to relative time

**API Calls:**
- `GET /api/v1/profile/:publicId/posts`

**UI Elements:**
- List of post cards
- Post text content (truncated if long)
- Relative timestamp
- Engagement metrics (likes, comments, shares)
- Media thumbnails
- "View on LinkedIn" link for each post
- Empty state for no posts

---

### 2.2 Backend Modules

#### 2.2.1 Session Manager Module

**Purpose:** Manage user sessions with LinkedIn cookies

**Data Structure:**
```javascript
Session {
  sessionToken: string,      // UUID v4
  li_at: string,            // Encrypted
  jsessionid: string,       // Plain (needed for requests)
  csrf_token: string,       // Extracted from JSESSIONID
  profileId: string,        // User's LinkedIn public ID
  createdAt: number,        // Unix timestamp
  expiresAt: number,        // Unix timestamp
  lastAccessedAt: number    // Unix timestamp
}
```

**Storage:**
```javascript
// In-memory (development)
const sessions = new Map<string, Session>()

// Redis (production)
// Key: sessionToken
// Value: JSON.stringify(Session)
// TTL: 24 hours
```

**Methods:**

```javascript
// Create new session
async function createSession(li_at, jsessionid, profileId) {
  const sessionToken = generateUUID()
  const csrfToken = extractCSRFToken(jsessionid)
  
  const session = {
    sessionToken,
    li_at: encrypt(li_at),
    jsessionid,
    csrf_token: csrfToken,
    profileId,
    createdAt: Date.now(),
    expiresAt: Date.now() + (24 * 60 * 60 * 1000),
    lastAccessedAt: Date.now()
  }
  
  sessions.set(sessionToken, session)
  return sessionToken
}

// Get existing session
async function getSession(sessionToken) {
  const session = sessions.get(sessionToken)
  
  if (!session) return null
  
  // Check expiry
  if (Date.now() > session.expiresAt) {
    sessions.delete(sessionToken)
    return null
  }
  
  // Update last accessed
  session.lastAccessedAt = Date.now()
  return session
}

// Validate session exists and is valid
async function validateSession(sessionToken) {
  const session = await getSession(sessionToken)
  return session !== null
}

// Delete session (logout)
async function deleteSession(sessionToken) {
  return sessions.delete(sessionToken)
}

// Cleanup expired sessions (run every hour)
async function cleanExpiredSessions() {
  const now = Date.now()
  for (const [token, session] of sessions.entries()) {
    if (now > session.expiresAt) {
      sessions.delete(token)
    }
  }
}
```

**Helper Functions:**

```javascript
// Extract CSRF token from JSESSIONID
function extractCSRFToken(jsessionid) {
  // JSESSIONID format: "ajax:1234567890" or ajax:1234567890
  // Remove quotes and "ajax:" prefix
  return jsessionid
    .replace(/^"?ajax:/, '')
    .replace(/"$/, '')
    .split(':')[0]  // Take first part if multiple colons
}

// Encrypt li_at cookie
function encrypt(text) {
  const algorithm = 'aes-256-gcm'
  const key = Buffer.from(process.env.ENCRYPTION_KEY, 'hex')
  const iv = crypto.randomBytes(16)
  
  const cipher = crypto.createCipheriv(algorithm, key, iv)
  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  
  const authTag = cipher.getAuthTag()
  
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
}

// Decrypt li_at cookie
function decrypt(encryptedText) {
  const algorithm = 'aes-256-gcm'
  const key = Buffer.from(process.env.ENCRYPTION_KEY, 'hex')
  
  const [ivHex, authTagHex, encrypted] = encryptedText.split(':')
  const iv = Buffer.from(ivHex, 'hex')
  const authTag = Buffer.from(authTagHex, 'hex')
  
  const decipher = crypto.createDecipheriv(algorithm, key, iv)
  decipher.setAuthTag(authTag)
  
  let decrypted = decipher.update(encrypted, 'hex', 'utf8')
  decrypted += decipher.final('utf8')
  
  return decrypted
}
```

---

#### 2.2.2 Authentication Module

**Purpose:** Handle user authentication and session creation

**Endpoints:**
```javascript
POST /api/v1/auth/login
POST /api/v1/auth/validate
POST /api/v1/auth/logout
```

**Login Implementation:**

```javascript
async function handleLogin(req, res, next) {
  try {
    const { li_at, jsessionid } = req.body
    
    // 1. Validate input
    if (!li_at || !jsessionid) {
      throw new Error('MISSING_CREDENTIALS')
    }
    
    // 2. Validate cookie formats
    if (!validateLiAtFormat(li_at)) {
      throw new Error('INVALID_LI_AT_FORMAT')
    }
    
    if (!validateJSessionIdFormat(jsessionid)) {
      throw new Error('INVALID_JSESSIONID_FORMAT')
    }
    
    // 3. Extract CSRF token
    const csrfToken = extractCSRFToken(jsessionid)
    
    // 4. Validate cookies by fetching user profile
    const voyagerResponse = await fetchVoyagerAPI(
      '/identity/profiles/me',
      { li_at, jsessionid, csrf_token: csrfToken }
    )
    
    if (!voyagerResponse.ok) {
      if (voyagerResponse.status === 401 || voyagerResponse.status === 403) {
        throw new Error('INVALID_COOKIES')
      }
      throw new Error('AUTHENTICATION_FAILED')
    }
    
    const profileData = await voyagerResponse.json()
    const profileId = profileData.profile.publicIdentifier
    
    // 5. Create session
    const sessionToken = await sessionManager.createSession(
      li_at,
      jsessionid,
      profileId
    )
    
    // 6. Return success
    res.json({
      success: true,
      sessionToken,
      message: 'Login successful'
    })
    
  } catch (error) {
    next(error)
  }
}

// Validation helpers
function validateLiAtFormat(li_at) {
  // li_at starts with AQEDAS and is 200+ chars
  return li_at && 
         li_at.startsWith('AQEDAS') && 
         li_at.length > 100
}

function validateJSessionIdFormat(jsessionid) {
  // JSESSIONID contains "ajax:" or starts with ajax:
  return jsessionid && 
         (jsessionid.includes('ajax:') || jsessionid.startsWith('ajax:'))
}
```

**Validate Session Implementation:**

```javascript
async function handleValidate(req, res, next) {
  try {
    const { sessionToken } = req.body
    
    const isValid = await sessionManager.validateSession(sessionToken)
    
    if (!isValid) {
      return res.json({
        valid: false,
        expiresIn: 0
      })
    }
    
    const session = await sessionManager.getSession(sessionToken)
    const expiresIn = Math.floor((session.expiresAt - Date.now()) / 1000)
    
    res.json({
      valid: true,
      expiresIn
    })
    
  } catch (error) {
    next(error)
  }
}
```

**Logout Implementation:**

```javascript
async function handleLogout(req, res, next) {
  try {
    const sessionToken = extractSessionToken(req)
    
    await sessionManager.deleteSession(sessionToken)
    
    res.json({
      success: true,
      message: 'Logged out successfully'
    })
    
  } catch (error) {
    next(error)
  }
}
```

---

#### 2.2.3 Voyager Proxy Module

**Purpose:** Proxy all requests to LinkedIn Voyager API with proper headers

**Core Function:**

```javascript
async function fetchVoyagerAPI(endpoint, session, options = {}) {
  const url = `https://www.linkedin.com/voyager/api${endpoint}`
  
  // Decrypt li_at if encrypted
  const li_at = session.li_at.includes(':') ? 
                decrypt(session.li_at) : 
                session.li_at
  
  const headers = buildVoyagerHeaders(session, li_at)
  
  try {
    const response = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body: options.body,
      redirect: 'follow'
    })
    
    // Handle rate limiting
    if (response.status === 429) {
      const retryAfter = response.headers.get('retry-after') || 60
      throw new RateLimitError('Rate limit exceeded', retryAfter)
    }
    
    // Handle authentication errors
    if (response.status === 401 || response.status === 403) {
      await sessionManager.deleteSession(session.sessionToken)
      throw new AuthenticationError('Session expired or invalid')
    }
    
    // Handle not found
    if (response.status === 404) {
      throw new NotFoundError('Resource not found')
    }
    
    return response
    
  } catch (error) {
    if (error instanceof AppError) throw error
    throw new NetworkError('Failed to connect to LinkedIn')
  }
}
```

**Header Builder:**

```javascript
function buildVoyagerHeaders(session, li_at) {
  const { jsessionid, csrf_token } = session
  
  return {
    // Cookies - both required
    'Cookie': `li_at=${li_at}; JSESSIONID="${jsessionid}";`,
    
    // CSRF token from JSESSIONID
    'csrf-token': csrf_token,
    
    // LinkedIn protocol version
    'x-restli-protocol-version': '2.0.0',
    
    // Language
    'x-li-lang': 'en_US',
    
    // Client tracking data
    'x-li-track': JSON.stringify({
      'clientVersion': '1.13.0',
      'mpVersion': '1.13.0',
      'osName': 'web',
      'timezoneOffset': 0,
      'timezone': 'UTC',
      'deviceFormFactor': 'DESKTOP',
      'mpName': 'voyager-web'
    }),
    
    // Page instance (random UUID for each request)
    'x-li-page-instance': `urn:li:page:d_flagship3_profile_view_base;${generateUUID()}`,
    
    // Standard browser headers
    'accept-language': 'en-US,en;q=0.9',
    'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'accept': 'application/vnd.linkedin.normalized+json+2.1',
    'referer': 'https://www.linkedin.com/',
    'sec-fetch-dest': 'empty',
    'sec-fetch-mode': 'cors',
    'sec-fetch-site': 'same-origin'
  }
}
```

**UUID Generator:**

```javascript
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0
    const v = c === 'x' ? r : (r & 0x3 | 0x8)
    return v.toString(16)
  })
}
```

---

#### 2.2.4 Profile Module

**Purpose:** Fetch and parse LinkedIn profile data

**Endpoints:**
```javascript
GET /api/v1/profile/me
GET /api/v1/profile/:publicId
```

**Get Profile Implementation:**

```javascript
async function getProfile(publicId, sessionToken) {
  // 1. Get session
  const session = await sessionManager.getSession(sessionToken)
  if (!session) throw new AuthenticationError('Invalid session')
  
  // 2. Build Voyager endpoint
  const endpoint = `/identity/profiles/${publicId}/profileView`
  
  // 3. Fetch from LinkedIn
  const response = await fetchVoyagerAPI(endpoint, session)
  const rawData = await response.json()
  
  // 4. Parse and structure data
  return parseProfileData(rawData)
}

// Profile parser
function parseProfileData(rawData) {
  const profile = rawData.profile || {}
  const profileView = rawData.profileView || {}
  
  return {
    id: profile.publicIdentifier,
    publicIdentifier: profile.publicIdentifier,
    firstName: profile.firstName,
    lastName: profile.lastName,
    headline: profile.headline || '',
    profilePicture: extractProfilePicture(profile),
    location: extractLocation(profile),
    connections: extractConnectionCount(profileView),
    followerCount: profile.followersCount || 0,
    summary: profile.summary || '',
    currentPosition: extractCurrentPosition(profileView),
    education: extractEducation(profileView)
  }
}

// Extract profile picture URL
function extractProfilePicture(profile) {
  try {
    const picture = profile.profilePicture?.displayImageReference?.vectorImage
    if (!picture) return null
    
    const artifacts = picture.artifacts || []
    if (artifacts.length === 0) return null
    
    // Get largest image
    const largest = artifacts[artifacts.length - 1]
    return `${picture.rootUrl}${largest.fileIdentifyingUrlPathSegment}`
  } catch {
    return null
  }
}

// Extract location
function extractLocation(profile) {
  try {
    const geo = profile.geoLocation
    if (!geo) return null
    
    return {
      city: geo.geo?.defaultLocalizedName || '',
      country: geo.geo?.country?.defaultLocalizedName || ''
    }
  } catch {
    return null
  }
}

// Extract connection count
function extractConnectionCount(profileView) {
  try {
    return profileView.profile?.networkinfo?.connectionsCount || 0
  } catch {
    return 0
  }
}

// Extract current position
function extractCurrentPosition(profileView) {
  try {
    const positions = profileView.positionView?.elements || []
    if (positions.length === 0) return null
    
    const current = positions.find(p => !p.timePeriod?.endDate) || positions[0]
    
    return {
      title: current.title,
      companyName: current.companyName,
      location: current.locationName
    }
  } catch {
    return null
  }
}

// Extract education
function extractEducation(profileView) {
  try {
    const schools = profileView.educationView?.elements || []
    return schools.slice(0, 3).map(school => ({
      schoolName: school.schoolName,
      degreeName: school.degreeName,
      fieldOfStudy: school.fieldOfStudy
    }))
  } catch {
    return []
  }
}
```

**Express Route Handlers:**

```javascript
// GET /api/v1/profile/me
router.get('/me', authMiddleware, async (req, res, next) => {
  try {
    const sessionToken = req.sessionToken
    const session = await sessionManager.getSession(sessionToken)
    
    const profile = await getProfile(session.profileId, sessionToken)
    
    res.json({
      success: true,
      profile
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/v1/profile/:publicId
router.get('/:publicId', authMiddleware, async (req, res, next) => {
  try {
    const { publicId } = req.params
    const sessionToken = req.sessionToken
    
    // Validate publicId format
    if (!validatePublicIdFormat(publicId)) {
      throw new Error('INVALID_PUBLIC_ID')
    }
    
    const profile = await getProfile(publicId, sessionToken)
    
    res.json({
      success: true,
      profile
    })
  } catch (error) {
    next(error)
  }
})

function validatePublicIdFormat(publicId) {
  // LinkedIn public IDs: alphanumeric and hyphens only
  return /^[a-zA-Z0-9-]+$/.test(publicId)
}
```

---

#### 2.2.5 Posts Module

**Purpose:** Fetch and parse user's recent posts

**Endpoints:**
```javascript
GET /api/v1/profile/:publicId/posts?limit=5
```

**Get Posts Implementation:**

```javascript
async function getPosts(publicId, sessionToken, limit = 5) {
  // 1. Get session
  const session = await sessionManager.getSession(sessionToken)
  if (!session) throw new AuthenticationError('Invalid session')
  
  // 2. First, get profile to extract URN
  const profile = await getProfile(publicId, sessionToken)
  const profileUrn = `urn:li:fsd_profile:${profile.id}`
  
  // 3. Build Voyager endpoint for posts
  const params = new URLSearchParams({
    count: Math.min(limit, 10),
    q: 'memberShareFeed',
    moduleKey: 'member-shares:phone',
    profileUrn: profileUrn,
    start: 0
  })
  
  const endpoint = `/feed/updates?${params.toString()}`
  
  // 4. Fetch from LinkedIn
  const response = await fetchVoyagerAPI(endpoint, session)
  const rawData = await response.json()
  
  // 5. Parse and return posts
  return parsePostsData(rawData, limit)
}

// Posts parser
function parsePostsData(rawData, limit) {
  const elements = rawData.elements || []
  const posts = []
  
  for (let i = 0; i < Math.min(elements.length, limit); i++) {
    const update = elements[i]
    
    try {
      const post = {
        postId: update.updateMetadata?.urn || '',
        text: extractPostText(update),
        createdAt: extractCreatedAt(update),
        permalink: buildPermalink(update.updateMetadata?.urn),
        likeCount: extractLikeCount(update),
        commentCount: extractCommentCount(update),
        shareCount: extractShareCount(update),
        media: extractMedia(update)
      }
      
      posts.push(post)
    } catch (error) {
      // Skip malformed posts
      continue
    }
  }
  
  return posts
}

// Extract post text
function extractPostText(update) {
  return update.commentary?.text?.text || 
         update.value?.com?.linkedin?.voyager?.feed?.render?.UpdateV2?.commentary?.text?.text ||
         ''
}

// Extract timestamp
function extractCreatedAt(update) {
  const timestamp = update.actor?.subDescription?.createdAt ||
                   update.updateMetadata?.createdAt ||
                   Date.now()
  return new Date(timestamp).toISOString()
}

// Build permalink
function buildPermalink(urn) {
  if (!urn) return ''
  return `https://www.linkedin.com/feed/update/${urn}/`
}

// Extract engagement metrics
function extractLikeCount(update) {
  return update.socialDetail?.totalSocialActivityCounts?.numLikes || 0
}

function extractCommentCount(update) {
  return update.socialDetail?.totalSocialActivityCounts?.numComments || 0
}

function extractShareCount(update) {
  return update.socialDetail?.totalSocialActivityCounts?.numShares || 0
}

// Extract media
function extractMedia(update) {
  const media = []
  const content = update.content || {}
  
  // Images
  if (content.com?.linkedin?.voyager?.feed?.render?.ImageComponent) {
    const imageComponent = content.com.linkedin.voyager.feed.render.ImageComponent
    const images = imageComponent.images || []
    
    images.forEach(img => {
      media.push({
        type: 'IMAGE',
        url: img.attributes?.[0]?.vectorImage?.rootUrl || ''
      })
    })
  }
  
  // Documents
  if (content.com?.linkedin?.voyager?.feed?.render?.DocumentComponent) {
    const docComponent = content.com.linkedin.voyager.feed.render.DocumentComponent
    media.push({
      type: 'DOCUMENT',
      url: docComponent.url || '',
      title: docComponent.title || ''
    })
  }
  
  // Videos
  if (content.com?.linkedin?.voyager?.feed?.render?.VideoComponent) {
    media.push({
      type: 'VIDEO',
      url: ''  // LinkedIn videos need special handling
    })
  }
  
  return media
}
```

**Express Route Handler:**

```javascript
// GET /api/v1/profile/:publicId/posts
router.get('/:publicId/posts', authMiddleware, rateLimitMiddleware, async (req, res, next) => {
  try {
    const { publicId } = req.params
    const limit = parseInt(req.query.limit) || 5
    const sessionToken = req.sessionToken
    
    // Validate limit
    if (limit < 1 || limit > 10) {
      throw new Error('INVALID_LIMIT')
    }
    
    const posts = await getPosts(publicId, sessionToken, limit)
    
    res.json({
      success: true,
      posts
    })
  } catch (error) {
    next(error)
  }
})
```

---

#### 2.2.6 Rate Limiter Module

**Purpose:** Prevent API abuse and respect LinkedIn rate limits

**Configuration:**

```javascript
const RATE_LIMITS = {
  PER_SESSION: {
    windowMs: 60 * 1000,      // 1 minute
    maxRequests: 20
  },
  PER_IP: {
    windowMs: 60 * 60 * 1000, // 1 hour
    maxRequests: 100
  },
  GLOBAL: {
    windowMs: 60 * 1000,      // 1 minute
    maxRequests: 1000
  }
}
```

**Implementation:**

```javascript
class RateLimiter {
  constructor() {
    this.sessionCounters = new Map()
    this.ipCounters = new Map()
    this.globalCounter = { count: 0, resetAt: Date.now() + 60000 }
  }
  
  async checkLimit(sessionToken, ipAddress) {
    // Check global limit first
    if (!this.checkGlobalLimit()) {
      throw new RateLimitError('System overloaded, please try again later', 60)
    }
    
    // Check session limit
    if (!this.checkSessionLimit(sessionToken)) {
      throw new RateLimitError('Too many requests from your session', 60)
    }
    
    // Check IP limit
    if (!this.checkIPLimit(ipAddress)) {
      throw new RateLimitError('Too many requests from your IP', 3600)
    }
    
    // All checks passed - increment counters
    this.incrementCounters(sessionToken, ipAddress)
    
    return true
  }
  
  checkGlobalLimit() {
    if (Date.now() > this.globalCounter.resetAt) {
      this.globalCounter = { count: 0, resetAt: Date.now() + RATE_LIMITS.GLOBAL.windowMs }
      return true
    }
    
    return this.globalCounter.count < RATE_LIMITS.GLOBAL.maxRequests
  }
  
  checkSessionLimit(sessionToken) {
    const counter = this.sessionCounters.get(sessionToken)
    
    if (!counter) return true
    
    if (Date.now() > counter.resetAt) {
      this.sessionCounters.delete(sessionToken)
      return true
    }
    
    return counter.count < RATE_LIMITS.PER_SESSION.maxRequests
  }
  
  checkIPLimit(ipAddress) {
    const counter = this.ipCounters.get(ipAddress)
    
    if (!counter) return true
    
    if (Date.now() > counter.resetAt) {
      this.ipCounters.delete(ipAddress)
      return true
    }
    
    return counter.count < RATE_LIMITS.PER_IP.maxRequests
  }
  
  incrementCounters(sessionToken, ipAddress) {
    // Increment session counter
    const sessionCounter = this.sessionCounters.get(sessionToken) || {
      count: 0,
      resetAt: Date.now() + RATE_LIMITS.PER_SESSION.windowMs
    }
    sessionCounter.count++
    this.sessionCounters.set(sessionToken, sessionCounter)
    
    // Increment IP counter
    const ipCounter = this.ipCounters.get(ipAddress) || {
      count: 0,
      resetAt: Date.now() + RATE_LIMITS.PER_IP.windowMs
    }
    ipCounter.count++
    this.ipCounters.set(ipAddress, ipCounter)
    
    // Increment global counter
    if (Date.now() > this.globalCounter.resetAt) {
      this.globalCounter = { count: 1, resetAt: Date.now() + RATE_LIMITS.GLOBAL.windowMs }
    } else {
      this.globalCounter.count++
    }
  }
  
  // Cleanup old counters (run periodically)
  cleanup() {
    const now = Date.now()
    
    // Clean session counters
    for (const [token, counter] of this.sessionCounters.entries()) {
      if (now > counter.resetAt) {
        this.sessionCounters.delete(token)
      }
    }
    
    // Clean IP counters
    for (const [ip, counter] of this.ipCounters.entries()) {
      if (now > counter.resetAt) {
        this.ipCounters.delete(ip)
      }
    }
  }
}

// Singleton instance
const rateLimiter = new RateLimiter()

// Cleanup every 5 minutes
setInterval(() => rateLimiter.cleanup(), 5 * 60 * 1000)

// Express middleware
function rateLimitMiddleware(req, res, next) {
  try {
    const sessionToken = req.sessionToken || 'anonymous'
    const ipAddress = req.ip || req.connection.remoteAddress
    
    rateLimiter.checkLimit(sessionToken, ipAddress)
    next()
  } catch (error) {
    next(error)
  }
}
```

---

#### 2.2.7 Error Handler Module

**Purpose:** Centralized error handling and user-friendly messages

**Error Classes:**

```javascript
class AppError extends Error {
  constructor(code, message, statusCode = 500) {
    super(message)
    this.name = this.constructor.name
    this.code = code
    this.statusCode = statusCode
    Error.captureStackTrace(this, this.constructor)
  }
}

class AuthenticationError extends AppError {
  constructor(message = 'Authentication failed') {
    super('AUTHENTICATION_ERROR', message, 401)
  }
}

class RateLimitError extends AppError {
  constructor(message = 'Too many requests', retryAfter = 60) {
    super('RATE_LIMIT_ERROR', message, 429)
    this.retryAfter = retryAfter
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super('NOT_FOUND', message, 404)
  }
}

class ValidationError extends AppError {
  constructor(message = 'Invalid input') {
    super('VALIDATION_ERROR', message, 400)
  }
}

class NetworkError extends AppError {
  constructor(message = 'Network error') {
    super('NETWORK_ERROR', message, 503)
  }
}
```

**Error Handler Middleware:**

```javascript
function errorHandler(err, req, res, next) {
  // Log error (exclude sensitive data)
  logger.error({
    code: err.code || 'UNKNOWN_ERROR',
    message: err.message,
    statusCode: err.statusCode || 500,
    path: req.path,
    method: req.method,
    ip: req.ip,
    timestamp: new Date().toISOString()
    // Never log: cookies, tokens, passwords
  })
  
  // Map errors to user-friendly messages
  const userMessage = getUserFriendlyMessage(err)
  const statusCode = err.statusCode || 500
  
  // Send response
  res.status(statusCode).json({
    success: false,
    error: err.code || 'UNKNOWN_ERROR',
    message: userMessage,
    retryAfter: err.retryAfter || null
  })
}

function getUserFriendlyMessage(err) {
  const messages = {
    'INVALID_COOKIES': 'The provided LinkedIn cookies are invalid. Please check and try again.',
    'COOKIES_EXPIRED': 'Your LinkedIn session has expired. Please login to LinkedIn and get fresh cookies.',
    'INVALID_LI_AT_FORMAT': 'The li_at cookie format is invalid. Please copy the complete cookie value.',
    'INVALID_JSESSIONID_FORMAT': 'The JSESSIONID cookie format is invalid. Please copy the complete cookie value including quotes.',
    'MISSING_CREDENTIALS': 'Both li_at and JSESSIONID cookies are required.',
    'RATE_LIMIT_ERROR': 'Too many requests. Please wait a moment and try again.',
    'NOT_FOUND': 'The requested profile was not found or is private.',
    'AUTHENTICATION_ERROR': 'Authentication failed. Please login again.',
    'AUTHENTICATION_FAILED': 'Unable to authenticate with LinkedIn. Please verify your cookies.',
    'NETWORK_ERROR': 'Unable to connect to LinkedIn. Please try again later.',
    'INVALID_SESSION': 'Your session has expired. Please login again.',
    'INVALID_PUBLIC_ID': 'Invalid LinkedIn profile ID format.',
    'INVALID_LIMIT': 'Post limit must be between 1 and 10.',
    'SYSTEM_ERROR': 'An unexpected error occurred. Please try again.'
  }
  
  return messages[err.code] || messages['SYSTEM_ERROR']
}
```

**Authentication Middleware:**

```javascript
async function authMiddleware(req, res, next) {
  try {
    const sessionToken = extractSessionToken(req)
    
    if (!sessionToken) {
      throw new AuthenticationError('No session token provided')
    }
    
    const isValid = await sessionManager.validateSession(sessionToken)
    
    if (!isValid) {
      throw new AuthenticationError('Invalid or expired session')
    }
    
    // Attach session token to request
    req.sessionToken = sessionToken
    next()
    
  } catch (error) {
    next(error)
  }
}

function extractSessionToken(req) {
  const authHeader = req.headers.authorization
  
  if (!authHeader) return null
  
  // Format: "Bearer <token>"
  const parts = authHeader.split(' ')
  
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null
  }
  
  return parts[1]
}
```

---

## 3. Data Flow Diagrams

### 3.1 Complete Login Flow

```
┌─────────────────────────────────────────────────────────┐
│ Step 1: User extracts cookies from LinkedIn             │
│ - Opens linkedin.com in browser                         │
│ - Opens DevTools (F12)                                  │
│ - Copies li_at cookie                                   │
│ - Copies JSESSIONID cookie                              │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 2: User submits cookies to frontend                │
│ - Pastes li_at in form field                            │
│ - Pastes JSESSIONID in form field                       │
│ - Clicks "Login" button                                 │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 3: Frontend validates and sends to backend         │
│ POST /api/v1/auth/login                                 │
│ { li_at, jsessionid }                                   │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 4: Backend validates cookie formats                │
│ - Check li_at starts with "AQEDAS"                      │
│ - Check JSESSIONID contains "ajax:"                     │
│ - Extract CSRF token from JSESSIONID                    │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 5: Backend validates with LinkedIn                 │
│ GET linkedin.com/voyager/api/identity/profiles/me       │
│ Headers: Cookie (li_at, JSESSIONID), csrf-token         │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 6: Backend creates session                         │
│ - Generate UUID sessionToken                            │
│ - Encrypt li_at with AES-256                            │
│ - Store session in memory/Redis                         │
│ - Set expiry to 24 hours                                │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 7: Backend returns sessionToken                    │
│ { success: true, sessionToken: "uuid..." }              │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 8: Frontend stores sessionToken in memory          │
│ - Set in React state (NOT localStorage)                │
│ - Automatically fetch own profile                       │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 9: Frontend calls GET /api/v1/profile/me           │
│ Header: Authorization: Bearer {sessionToken}            │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 10: Display user's profile                         │
│ - Show name, picture, headline                          │
│ - Show "Search Other Profiles" option                   │
└─────────────────────────────────────────────────────────┘
```

### 3.2 Profile Search Flow

```
┌─────────────────────────────────────────────────────────┐
│ Step 1: User enters LinkedIn public ID                  │
│ Input: "john-doe"                                       │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 2: Frontend validates format                       │
│ - Check alphanumeric and hyphens only                   │
│ - Show error if invalid                                 │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 3: Frontend calls API                              │
│ GET /api/v1/profile/john-doe                            │
│ Header: Authorization: Bearer {sessionToken}            │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 4: Backend validates session                       │
│ - Check sessionToken exists                             │
│ - Check not expired                                     │
│ - Retrieve session from storage                         │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 5: Backend checks rate limits                      │
│ - Check session limit (20/min)                          │
│ - Check IP limit (100/hour)                             │
│ - Check global limit (1000/min)                         │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 6: Backend fetches from LinkedIn                   │
│ GET linkedin.com/voyager/api/identity/profiles/         │
│     john-doe/profileView                                │
│ Headers: Cookies, CSRF, etc.                            │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 7: Backend parses response                         │
│ - Extract name, headline, picture                       │
│ - Extract location, connections                         │
│ - Extract summary, position                             │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 8: Backend returns formatted data                  │
│ { success: true, profile: {...} }                       │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 9: Frontend displays profile                       │
│ - Show all profile fields                               │
│ - Show "View Posts" button                              │
└─────────────────────────────────────────────────────────┘
```

### 3.3 Posts Fetch Flow

```
┌─────────────────────────────────────────────────────────┐
│ Step 1: User clicks "View Posts"                        │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 2: Frontend calls API                              │
│ GET /api/v1/profile/john-doe/posts?limit=5              │
│ Header: Authorization: Bearer {sessionToken}            │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 3: Backend validates session & rate limits         │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 4: Backend gets profile URN                        │
│ - Fetch profile first to get ID                         │
│ - Build URN: urn:li:fsd_profile:{id}                   │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 5: Backend fetches posts from LinkedIn             │
│ GET linkedin.com/voyager/api/feed/updates?              │
│     q=memberShareFeed&profileUrn={urn}&count=5          │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 6: Backend parses posts                            │
│ - Extract text, timestamp, permalink                    │
│ - Extract like/comment/share counts                     │
│ - Extract media (images, documents)                     │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 7: Backend returns posts array                     │
│ { success: true, posts: [...] }                         │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ Step 8: Frontend displays posts                         │
│ - List of 5 post cards                                  │
│ - Each with text, timestamp, metrics                    │
│ - Clickable links to LinkedIn                           │
└─────────────────────────────────────────────────────────┘
```

---

## 4. API Specification

### 4.1 Base URL
```
Development: http://localhost:3000/api/v1
Production: https://your-domain.com/api/v1
```

### 4.2 Authentication Endpoints

#### POST `/api/v1/auth/login`
Authenticate user with LinkedIn cookies

**Request:**
```json
{
  "li_at": "AQEDASxxxxxxxYYYYYZZZZZ...",
  "jsessionid": "\"ajax:1234567890123456789\""
}
```

**Response (Success - 200):**
```json
{
  "success": true,
  "sessionToken": "550e8400-e29b-41d4-a716-446655440000",
  "message": "Login successful"
}
```

**Response (Error - 400):**
```json
{
  "success": false,
  "error": "INVALID_LI_AT_FORMAT",
  "message": "The li_at cookie format is invalid. Please copy the complete cookie value."
}
```

**Response (Error - 401):**
```json
{
  "success": false,
  "error": "INVALID_COOKIES",
  "message": "The provided LinkedIn cookies are invalid. Please check and try again."
}
```

---

#### POST `/api/v1/auth/validate`
Validate existing session

**Request:**
```json
{
  "sessionToken": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Response (200):**
```json
{
  "valid": true,
  "expiresIn": 82800
}
```

---

#### POST `/api/v1/auth/logout`
Logout and destroy session

**Headers:**
```
Authorization: Bearer {sessionToken}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

### 4.3 Profile Endpoints

#### GET `/api/v1/profile/me`
Get logged-in user's profile

**Headers:**
```
Authorization: Bearer {sessionToken}
```

**Response (200):**
```json
{
  "success": true,
  "profile": {
    "id": "john-doe",
    "publicIdentifier": "john-doe",
    "firstName": "John",
    "lastName": "Doe",
    "headline": "Software Engineer at TechCorp | Building scalable systems",
    "profilePicture": "https://media.licdn.com/dms/image/...",
    "location": {
      "city": "San Francisco",
      "country": "United States"
    },
    "connections": 547,
    "followerCount": 1243,
    "summary": "Passionate software engineer with 10+ years of experience...",
    "currentPosition": {
      "title": "Senior Software Engineer",
      "companyName": "TechCorp",
      "location": "San Francisco, CA"
    },
    "education": [
      {
        "schoolName": "Stanford University",
        "degreeName": "Bachelor of Science",
        "fieldOfStudy": "Computer Science"
      }
    ]
  }
}
```

---

#### GET `/api/v1/profile/:publicId`
Get any user's profile by public ID

**Parameters:**
- `publicId` (path): LinkedIn public identifier (e.g., "john-doe")

**Headers:**
```
Authorization: Bearer {sessionToken}
```

**Response (200):** Same as `/profile/me`

**Response (404):**
```json
{
  "success": false,
  "error": "NOT_FOUND",
  "message": "The requested profile was not found or is private."
}
```

---

### 4.4 Posts Endpoints

#### GET `/api/v1/profile/:publicId/posts`
Get user's most recent posts

**Parameters:**
- `publicId` (path): LinkedIn public identifier

**Query Parameters:**
- `limit` (optional): Number of posts (default: 5, max: 10)

**Headers:**
```
Authorization: Bearer {sessionToken}
```

**Response (200):**
```json
{
  "success": true,
  "posts": [
    {
      "postId": "urn:li:activity:7123456789012345678",
      "text": "Excited to announce our new product launch! 🚀\n\nAfter months of hard work...",
      "createdAt": "2025-11-08T14:30:00.000Z",
      "permalink": "https://www.linkedin.com/feed/update/urn:li:activity:7123456789012345678/",
      "likeCount": 234,
      "commentCount": 45,
      "shareCount": 12,
      "media": [
        {
          "type": "IMAGE",
          "url": "https://media.licdn.com/dms/image/..."
        }
      ]
    },
    {
      "postId": "urn:li:activity:7123456789012345679",
      "text": "Great discussion at the tech conference today...",
      "createdAt": "2025-11-05T10:15:00.000Z",
      "permalink": "https://www.linkedin.com/feed/update/urn:li:activity:7123456789012345679/",
      "likeCount": 156,
      "commentCount": 23,
      "shareCount": 8,
      "media": []
    }
  ]
}
```

---

## 5. Security Design

### 5.1 Cookie Security

**Encryption:**
```javascript
// AES-256-GCM encryption for li_at
const algorithm = 'aes-256-gcm'
const key = crypto.randomBytes(32)  // 256 bits
const iv = crypto.randomBytes(16)   // 128 bits

// Store encryption key in environment variable
process.env.ENCRYPTION_KEY = key.toString('hex')
```

**Storage:**
- li_at: Encrypted before storage
- JSESSIONID: Stored plain (needed for requests)
- CSRF token: Extracted and stored plain
- All stored server-side only
- Never sent to frontend after login

**Transmission:**
- HTTPS only (TLS 1.2+)
- Cookies sent only in headers to LinkedIn
- Frontend never sees actual cookies

---

### 5.2 Session Security

**Session Token:**
- UUIDv4 format (cryptographically random)
- 128-bit entropy
- Unpredictable and unique

**Session Lifecycle:**
- Created on successful login
- Expires after 24 hours
- Updated on each use (lastAccessedAt)
- Deleted on logout or expiry

**Session Validation:**
```javascript
// Validate on every API request
if (!session || Date.now() > session.expiresAt) {
  throw new AuthenticationError('Session expired')
}
```

---

### 5.3 Network Security

**HTTPS Configuration:**
```javascript
const httpsOptions = {
  key: fs.readFileSync('private-key.pem'),
  cert: fs.readFileSync('certificate.pem'),
  minVersion: 'TLSv1.2',
  ciphers: 'ECDHE-RSA-AES128-GCM-SHA256:ECDHE-RSA-AES256-GCM-SHA384'
}
```

**CORS Configuration:**
```javascript
const corsOptions = {
  origin: process.env.FRONTEND_URL,  // Single origin only
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: false,  // No cookies sent from frontend
  maxAge: 600  // 10 minutes
}
```

**Security Headers:**
```javascript
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https://media.licdn.com'],
      connectSrc: ["'self'"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"]
    }
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  noSniff: true,
  xssFilter: true,
  referrerPolicy: { policy: 'same-origin' }
}))
```

---

### 5.4 Input Validation

**Cookie Validation:**
```javascript
function validateCookieInput(li_at, jsessionid) {
  // li_at validation
  if (!li_at || typeof li_at !== 'string') {
    throw new ValidationError('li_at is required')
  }
  if (!li_at.startsWith('AQEDAS')) {
    throw new ValidationError('Invalid li_at format')
  }
  if (li_at.length < 100 || li_at.length > 500) {
    throw new ValidationError('Invalid li_at length')
  }
  
  // JSESSIONID validation
  if (!jsessionid || typeof jsessionid !== 'string') {
    throw new ValidationError('JSESSIONID is required')
  }
  if (!jsessionid.includes('ajax:')) {
    throw new ValidationError('Invalid JSESSIONID format')
  }
  
  // Sanitize (remove any injection attempts)
  li_at = li_at.replace(/[^\w\-]/g, '')
  jsessionid = jsessionid.replace(/[^ajax:\d"]/g, '')
  
  return { li_at, jsessionid }
}
```

**Public ID Validation:**
```javascript
function validatePublicId(publicId) {
  // Only alphanumeric and hyphens
  if (!/^[a-zA-Z0-9\-]+$/.test(publicId)) {
    throw new ValidationError('Invalid LinkedIn public ID format')
  }
  
  // Reasonable length
  if (publicId.length < 3 || publicId.length > 100) {
    throw new ValidationError('Public ID length invalid')
  }
  
  return publicId
}
```

---

### 5.5 Logging Security

**Safe Logging:**
```javascript
// NEVER log these
const SENSITIVE_FIELDS = [
  'li_at',
  'jsessionid',
  'csrf_token',
  'sessionToken',
  'cookie',
  'authorization',
  'password'
]

function sanitizeLogData(data) {
  const sanitized = { ...data }
  
  for (const field of SENSITIVE_FIELDS) {
    if (sanitized[field]) {
      sanitized[field] = '[REDACTED]'
    }
  }
  
  return sanitized
}

// Usage
logger.info('User login attempt', sanitizeLogData({
  li_at: 'AQEDASxxxx',  // Will be redacted
  ip: '192.168.1.1',     // Safe to log
  timestamp: Date.now()
}))
```

---

## 6. Performance Optimization

### 6.1 Caching Strategy

**Profile Caching:**
```javascript
const profileCache = new Map()
const CACHE_TTL = 5 * 60 * 1000  // 5 minutes

async function getCachedProfile(publicId, sessionToken) {
  const cacheKey = `profile:${publicId}`
  const cached = profileCache.get(cacheKey)
  
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data
  }
  
  // Fetch fresh data
  const profile = await getProfile(publicId, sessionToken)
  
  // Cache it
  profileCache.set(cacheKey, {
    data: profile,
    expiresAt: Date.now() + CACHE_TTL
  })
  
  return profile
}
```

**Posts Caching:**
```javascript
// Cache posts for 2 minutes
const postsCache = new Map()
const POSTS_CACHE_TTL = 2 * 60 * 1000

// Cache invalidation on errors
function invalidateCache(publicId) {
  profileCache.delete(`profile:${publicId}`)
  postsCache.delete(`posts:${publicId}`)
}
```

---

### 6.2 Response Time Targets

| Operation | Target | Max Acceptable |
|-----------|--------|----------------|
| Login | < 2s | 5s |
| Profile fetch | < 1.5s | 3s |
| Posts fetch | < 2s | 4s |
| Search | < 1.5s | 3s |

---

### 6.3 Optimization Techniques

**Parallel Requests:**
```javascript
// Fetch profile and posts in parallel
async function getProfileWithPosts(publicId, sessionToken) {
  const [profile, posts] = await Promise.all([
    getProfile(publicId, sessionToken),
    getPosts(publicId, sessionToken, 5)
  ])
  
  return { profile, posts }
}
```

**Response Compression:**
```javascript
const compression = require('compression')

app.use(compression({
  level: 6,  // Balance between speed and size
  threshold: 1024,  // Only compress responses > 1KB
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false
    }
    return compression.filter(req, res)
  }
}))
```

**Connection Pooling:**
```javascript
const axios = require('axios')
const http = require('http')
const https = require('https')

const httpAgent = new http.Agent({
  keepAlive: true,
  maxSockets: 50
})

const httpsAgent = new https.Agent({
  keepAlive: true,
  maxSockets: 50
})

const axiosInstance = axios.create({
  httpAgent,
  httpsAgent,
  timeout: 10000
})
```

---

## 7. Monitoring & Logging

### 7.1 Logging Strategy

**Log Levels:**
```javascript
logger.error()  // Errors requiring attention
logger.warn()   // Warnings, rate limits
logger.info()   // Important events (login, logout)
logger.debug()  // Detailed debugging (development only)
```

**Log Structure:**
```javascript
{
  timestamp: '2025-11-09T10:30:00.000Z',
  level: 'info',
  message: 'User login successful',
  context: {
    ip: '192.168.1.1',
    userAgent: 'Mozilla/5.0...',
    duration: 1234  // ms
  }
}
```

**What to Log:**
```javascript
// ✅ DO LOG
- Login attempts (success/failure)
- API endpoint calls
- Response times
- Rate limit hits
- Errors and exceptions
- Session creation/deletion
- IP addresses
- User agents

// ❌ DON'T LOG
- li_at cookies
- JSESSIONID values
- CSRF tokens
- Session tokens
- Authorization headers
- Any sensitive user data
```

---

### 7.2 Metrics to Track

**Application Metrics:**
```javascript
const metrics = {
  // Authentication
  loginAttempts: 0,
  loginSuccesses: 0,
  loginFailures: 0,
  activeSessionsCount: 0,
  
  // API Usage
  apiRequestsTotal: 0,
  apiRequestsByEndpoint: {},
  apiResponseTimes: [],
  
  // Errors
  errorCount: 0,
  errorsByType: {},
  rateLimitHits: 0,
  
  // LinkedIn API
  linkedinApiCalls: 0,
  linkedinApiErrors: 0,
  linkedinRateLimits: 0
}

// Update metrics
function trackMetric(category, event, value = 1) {
  metrics[category] += value
}

// Example usage
trackMetric('loginSuccesses', 'increment')
trackMetric('apiRequestsTotal', 'increment')
```

---

### 7.3 Health Check Endpoint

```javascript
// GET /health
app.get('/health', (req, res) => {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    activeSessions: sessions.size,
    metrics: {
      totalRequests: metrics.apiRequestsTotal,
      errorRate: (metrics.errorCount / metrics.apiRequestsTotal) * 100,
      avgResponseTime: calculateAvgResponseTime()
    }
  }
  
  res.json(health)
})

// GET /metrics
app.get('/metrics', authMiddleware, (req, res) => {
  res.json(metrics)
})
```

---

## 8. Deployment Architecture

### 8.1 Development Environment

```
┌──────────────────────────────────┐
│   Developer Machine               │
│                                   │
│  ┌────────────┐  ┌─────────────┐ │
│  │  Frontend  │  │   Backend   │ │
│  │  (React)   │  │  (Express)  │ │
│  │  Port 5173 │  │  Port 3000  │ │
│  └────────────┘  └─────────────┘ │
│                                   │
│  Sessions: In-memory Map          │
│  Logs: Console output             │
└──────────────────────────────────┘
```

**Environment Variables (.env):**
```bash
NODE_ENV=development
PORT=3000
FRONTEND_URL=http://localhost:5173
ENCRYPTION_KEY=generate_32_byte_hex_key_here
CORS_ORIGIN=http://localhost:5173
LOG_LEVEL=debug
```

---

### 8.2 Production Environment

```
                  Internet
                     │
                     ↓
            ┌────────────────┐
            │  CloudFlare    │
            │  (CDN + DDoS)  │
            └────────────────┘
                     │
         ┌───────────┴───────────┐
         ↓                       ↓
┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │  Load Balancer  │
│   (Static)      │    │   (Nginx/ALB)   │
│   S3/Netlify    │    └─────────────────┘
└─────────────────┘             │
                    ┌───────────┼───────────┐
                    ↓           ↓           ↓
            ┌───────────┐ ┌───────────┐ ┌───────────┐
            │ Backend 1 │ │ Backend 2 │ │ Backend 3 │
            │  Express  │ │  Express  │ │  Express  │
            └───────────┘ └───────────┘ └───────────┘
                    │           │           │
                    └───────────┼───────────┘
                                ↓
                        ┌───────────────┐
                        │  Redis Cluster│
                        │  (Sessions)   │
                        └───────────────┘
```

**Environment Variables (Production):**
```bash
NODE_ENV=production
PORT=3000
FRONTEND_URL=https://your-frontend-domain.com
ENCRYPTION_KEY=production_32_byte_hex_key
CORS_ORIGIN=https://your-frontend-domain.com
LOG_LEVEL=info
REDIS_URL=redis://your-redis-host:6379
REDIS_PASSWORD=your_redis_password
SESSION_TTL=86400000
RATE_LIMIT_ENABLED=true
```

---

### 8.3 Infrastructure Requirements

**Compute:**
- Backend: 2+ vCPUs, 4GB RAM per instance
- Minimum 2 instances for redundancy
- Auto-scaling: 2-10 instances based on load

**Storage:**
- Redis: 1GB memory minimum
- Persistence: RDB snapshots every 5 minutes
- Replication: Master + 1 replica minimum

**Network:**
- SSL/TLS certificates (Let's Encrypt)
- Load balancer with health checks
- DDoS protection (CloudFlare)
- CDN for frontend assets

---

### 8.4 Deployment Process

**CI/CD Pipeline:**

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Run tests
        run: npm test
      
  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - name: Build Docker image
        run: docker build -t app:${{ github.sha }} .
      - name: Push to registry
        run: docker push app:${{ github.sha }}
  
  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to production
        run: kubectl set image deployment/app app=app:${{ github.sha }}
```

**Docker Configuration:**

```dockerfile
# Dockerfile
FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy application
COPY . .

# Security: Run as non-root
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nodejs -u 1001
USER nodejs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s \
  CMD node healthcheck.js

# Start application
CMD ["node", "server.js"]
```

---

### 8.5 Scaling Strategy

**Horizontal Scaling:**
- Add more backend instances as load increases
- Load balancer distributes requests
- Stateless design allows easy scaling

**Session Storage:**
```javascript
// Redis configuration for production
const redis = require('redis')

const redisClient = redis.createClient({
  url: process.env.REDIS_URL,
  password: process.env.REDIS_PASSWORD,
  socket: {
    reconnectStrategy: (retries) => Math.min(retries * 50, 500)
  }
})

redisClient.on('error', (err) => logger.error('Redis error', err))
redisClient.on('connect', () => logger.info('Redis connected'))

// Session storage with Redis
async function createSession(li_at, jsessionid, profileId) {
  const sessionToken = generateUUID()
  const csrfToken = extractCSRFToken(jsessionid)
  
  const session = {
    sessionToken,
    li_at: encrypt(li_at),
    jsessionid,
    csrf_token: csrfToken,
    profileId,
    createdAt: Date.now(),
    expiresAt: Date.now() + 86400000
  }
  
  // Store in Redis with TTL
  await redisClient.setEx(
    sessionToken,
    86400,  // 24 hours in seconds
    JSON.stringify(session)
  )
  
  return sessionToken
}

async function getSession(sessionToken) {
  const sessionData = await redisClient.get(sessionToken)
  
  if (!sessionData) return null
  
  const session = JSON.parse(sessionData)
  
  // Check expiry
  if (Date.now() > session.expiresAt) {
    await redisClient.del(sessionToken)
    return null
  }
  
  return session
}
```

---

## 9. Error Recovery & Resilience

### 9.1 Retry Logic

```javascript
async function fetchWithRetry(url, options, maxRetries = 3) {
  let lastError
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, options)
      
      // Don't retry client errors (4xx except 429)
      if (response.status >= 400 && response.status < 500 && response.status !== 429) {
        return response
      }
      
      // Retry on 5xx or 429
      if (response.ok || attempt === maxRetries) {
        return response
      }
      
      // Calculate backoff: 2^attempt seconds
      const backoffMs = Math.pow(2, attempt) * 1000
      await sleep(backoffMs)
      
    } catch (error) {
      lastError = error
      
      if (attempt === maxRetries) {
        throw lastError
      }
      
      // Exponential backoff
      const backoffMs = Math.pow(2, attempt) * 1000
      await sleep(backoffMs)
    }
  }
  
  throw lastError
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}
```

---

### 9.2 Circuit Breaker

```javascript
class CircuitBreaker {
  constructor(threshold = 5, timeout = 60000) {
    this.failureCount = 0
    this.threshold = threshold
    this.timeout = timeout
    this.state = 'CLOSED'  // CLOSED, OPEN, HALF_OPEN
    this.nextAttempt = Date.now()
  }
  
  async execute(fn) {
    if (this.state === 'OPEN') {
      if (Date.now() < this.nextAttempt) {
        throw new Error('Circuit breaker is OPEN')
      }
      // Try half-open
      this.state = 'HALF_OPEN'
    }
    
    try {
      const result = await fn()
      this.onSuccess()
      return result
    } catch (error) {
      this.onFailure()
      throw error
    }
  }
  
  onSuccess() {
    this.failureCount = 0
    this.state = 'CLOSED'
  }
  
  onFailure() {
    this.failureCount++
    
    if (this.failureCount >= this.threshold) {
      this.state = 'OPEN'
      this.nextAttempt = Date.now() + this.timeout
      logger.warn('Circuit breaker opened', { failureCount: this.failureCount })
    }
  }
}

// Usage
const linkedinCircuitBreaker = new CircuitBreaker(5, 60000)

async function fetchVoyagerAPISafe(endpoint, session, options) {
  return linkedinCircuitBreaker.execute(async () => {
    return await fetchVoyagerAPI(endpoint, session, options)
  })
}
```

---

### 9.3 Graceful Degradation

```javascript
async function getProfileWithFallback(publicId, sessionToken) {
  try {
    // Try to get from cache first
    const cached = profileCache.get(`profile:${publicId}`)
    if (cached) return cached
    
    // Fetch fresh data
    const profile = await getProfile(publicId, sessionToken)
    profileCache.set(`profile:${publicId}`, profile)
    return profile
    
  } catch (error) {
    // If LinkedIn API fails, try to return cached data
    const staleCache = profileCache.get(`profile:${publicId}`)
    if (staleCache) {
      logger.warn('Returning stale cached data', { publicId })
      return staleCache
    }
    
    // No cache available, throw error
    throw error
  }
}
```

---

## 10. Testing Strategy

### 10.1 Unit Tests

```javascript
// tests/session-manager.test.js
const { createSession, getSession, validateSession } = require('../src/session-manager')

describe('Session Manager', () => {
  test('should create session with valid cookies', async () => {
    const li_at = 'AQEDASxxxxxxxx'
    const jsessionid = '"ajax:1234567890"'
    
    const sessionToken = await createSession(li_at, jsessionid, 'john-doe')
    
    expect(sessionToken).toBeDefined()
    expect(sessionToken.length).toBe(36)  // UUID length
  })
  
  test('should retrieve existing session', async () => {
    const sessionToken = await createSession('AQEDASxxxx', '"ajax:123"', 'john-doe')
    
    const session = await getSession(sessionToken)
    
    expect(session).toBeDefined()
    expect(session.profileId).toBe('john-doe')
  })
  
  test('should return null for expired session', async () => {
    const sessionToken = await createSession('AQEDASxxxx', '"ajax:123"', 'john-doe')
    
    // Manually expire session
    const session = await getSession(sessionToken)
    session.expiresAt = Date.now() - 1000
    
    const result = await getSession(sessionToken)
    
    expect(result).toBeNull()
  })
})
```

---

### 10.2 Integration Tests

```javascript
// tests/api.integration.test.js
const request = require('supertest')
const app = require('../src/app')

describe('Authentication API', () => {
  test('POST /api/v1/auth/login - success', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({
        li_at: process.env.TEST_LI_AT,
        jsessionid: process.env.TEST_JSESSIONID
      })
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(response.body.sessionToken).toBeDefined()
  })
  
  test('POST /api/v1/auth/login - invalid cookies', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({
        li_at: 'invalid',
        jsessionid: 'invalid'
      })
    
    expect(response.status).toBe(400)
    expect(response.body.success).toBe(false)
    expect(response.body.error).toBe('INVALID_LI_AT_FORMAT')
  })
})

describe('Profile API', () => {
  let sessionToken
  
  beforeAll(async () => {
    // Login first
    const loginResponse = await request(app)
      .post('/api/v1/auth/login')
      .send({
        li_at: process.env.TEST_LI_AT,
        jsessionid: process.env.TEST_JSESSIONID
      })
    
    sessionToken = loginResponse.body.sessionToken
  })
  
  test('GET /api/v1/profile/me - success', async () => {
    const response = await request(app)
      .get('/api/v1/profile/me')
      .set('Authorization', `Bearer ${sessionToken}`)
    
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(response.body.profile).toBeDefined()
    expect(response.body.profile.id).toBeDefined()
  })
  
  test('GET /api/v1/profile/:publicId - success', async () => {
    const response = await request(app)
      .get('/api/v1/profile/williamhgates')
      .set('Authorization', `Bearer ${sessionToken}`)
    
    expect(response.status).toBe(200)
    expect(response.body.profile.firstName).toBe('Bill')
  })
})
```

---

### 10.3 Load Testing

```javascript
// load-test.js using k6
import http from 'k6/http'
import { check, sleep } from 'k6'

export const options = {
  stages: [
    { duration: '30s', target: 20 },   // Ramp up to 20 users
    { duration: '1m', target: 50 },    // Ramp up to 50 users
    { duration: '2m', target: 100 },   // Ramp up to 100 users
    { duration: '30s', target: 0 },    // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<3000'], // 95% of requests < 3s
    http_req_failed: ['rate<0.05'],    // Error rate < 5%
  },
}

export default function () {
  // Login
  const loginRes = http.post('http://localhost:3000/api/v1/auth/login', 
    JSON.stringify({
      li_at: __ENV.TEST_LI_AT,
      jsessionid: __ENV.TEST_JSESSIONID
    }),
    { headers: { 'Content-Type': 'application/json' } }
  )
  
  check(loginRes, {
    'login successful': (r) => r.status === 200,
    'session token received': (r) => r.json('sessionToken') !== undefined,
  })
  
  const sessionToken = loginRes.json('sessionToken')
  
  // Get own profile
  const profileRes = http.get('http://localhost:3000/api/v1/profile/me', {
    headers: { 'Authorization': `Bearer ${sessionToken}` }
  })
  
  check(profileRes, {
    'profile fetched': (r) => r.status === 200,
  })
  
  sleep(1)
}
```

---

## 11. Maintenance & Operations

### 11.1 Database Maintenance

**Session Cleanup:**
```javascript
// Run every hour
setInterval(async () => {
  try {
    const now = Date.now()
    let cleanedCount = 0
    
    for (const [token, session] of sessions.entries()) {
      if (now > session.expiresAt) {
        sessions.delete(token)
        cleanedCount++
      }
    }
    
    logger.info('Session cleanup completed', { cleanedCount })
  } catch (error) {
    logger.error('Session cleanup failed', error)
  }
}, 60 * 60 * 1000)  // 1 hour
```

**Redis Cleanup (Production):**
```javascript
// Redis automatically handles TTL, but monitor memory
async function monitorRedisMemory() {
  const info = await redisClient.info('memory')
  const usedMemory = parseMemoryInfo(info)
  
  if (usedMemory > MEMORY_THRESHOLD) {
    logger.warn('Redis memory high', { usedMemory })
    // Alert operations team
  }
}

setInterval(monitorRedisMemory, 5 * 60 * 1000)  // Every 5 minutes
```

---

### 11.2 Monitoring Alerts

**Alert Conditions:**
```javascript
const ALERT_THRESHOLDS = {
  errorRate: 0.05,        // 5% error rate
  responseTime: 5000,     // 5 seconds
  rateLimitHits: 100,     // per hour
  memoryUsage: 0.85,      // 85% of available
  activeSessionsMax: 10000
}

function checkAlerts() {
  const errorRate = metrics.errorCount / metrics.apiRequestsTotal
  
  if (errorRate > ALERT_THRESHOLDS.errorRate) {
    sendAlert('HIGH_ERROR_RATE', { errorRate })
  }
  
  const avgResponseTime = calculateAvgResponseTime()
  if (avgResponseTime > ALERT_THRESHOLDS.responseTime) {
    sendAlert('SLOW_RESPONSE_TIME', { avgResponseTime })
  }
  
  const memoryUsage = process.memoryUsage().heapUsed / process.memoryUsage().heapTotal
  if (memoryUsage > ALERT_THRESHOLDS.memoryUsage) {
    sendAlert('HIGH_MEMORY_USAGE', { memoryUsage })
  }
}

setInterval(checkAlerts, 60 * 1000)  // Every minute
```

---

### 11.3 Backup Strategy

**Session Backup (Redis):**
```bash
# Daily Redis snapshots
0 2 * * * redis-cli --rdb /backup/redis-$(date +\%Y\%m\%d).rdb

# Keep last 7 days
find /backup -name "redis-*.rdb" -mtime +7 -delete
```

**Configuration Backup:**
```bash
# Backup environment variables and configs
0 3 * * * tar -czf /backup/config-$(date +\%Y\%m\%d).tar.gz \
  /app/.env /app/config/ /app/nginx.conf
```

---

## 12. Security Checklist

### Pre-Deployment Security Audit

- [ ] All cookies encrypted with AES-256-GCM
- [ ] Encryption keys stored in environment variables
- [ ] No cookies stored in frontend localStorage/sessionStorage
- [ ] HTTPS enforced (redirect HTTP → HTTPS)
- [ ] CORS restricted to specific frontend domain
- [ ] Rate limiting implemented and tested
- [ ] Input validation on all endpoints
- [ ] SQL injection protection (N/A - no database)
- [ ] XSS protection (CSP headers)
- [ ] CSRF protection (token validation)
- [ ] Sensitive data never logged
- [ ] Session expiry working correctly
- [ ] Error messages don't leak internal details
- [ ] Security headers configured (Helmet.js)
- [ ] Dependencies scanned for vulnerabilities
- [ ] Docker image runs as non-root user
- [ ] Environment variables never committed to git
- [ ] API authentication required on all protected routes
- [ ] LinkedIn API headers correctly formatted
- [ ] Circuit breaker implemented
- [ ] Graceful error handling

---

## 13. Troubleshooting Guide

### Common Issues & Solutions

**Issue: "INVALID_COOKIES" error on login**
```
Cause: Cookies expired or incorrectly copied
Solution: 
1. Go to linkedin.com
2. Open DevTools → Application → Cookies
3. Copy EXACT values including quotes for JSESSIONID
4. Ensure li_at starts with "AQEDAS"
```

**Issue: "Session expired" during use**
```
Cause: LinkedIn session expired or rate limited
Solution:
1. Get fresh cookies from LinkedIn
2. Login again
3. Check if LinkedIn account requires verification
```

**Issue: Rate limit errors**
```
Cause: Too many requests too quickly
Solution:
1. Implement exponential backoff
2. Check rate limiter configuration
3. Reduce request frequency
4. Consider caching results
```

**Issue: Profile not found**
```
Cause: Private profile or incorrect public ID
Solution:
1. Verify public ID is correct (from LinkedIn URL)
2. Check if profile is public
3. Ensure proper authentication
```

---

## 14. API Response Examples

### Success Responses

**Login Success:**
```json
{
  "success": true,
  "sessionToken": "550e8400-e29b-41d4-a716-446655440000",
  "message": "Login successful"
}
```

**Profile Success:**
```json
{
  "success": true,
  "profile": {
    "id": "satyanadella",
    "firstName": "Satya",
    "lastName": "Nadella",
    "headline": "Chairman and CEO at Microsoft",
    "profilePicture": "https://media.licdn.com/dms/image/...",
    "location": { "city": "Seattle", "country": "United States" },
    "connections": 500,
    "followerCount": 12500000,
    "summary": "Passionate about technology..."
  }
}
```

### Error Responses

**Authentication Error:**
```json
{
  "success": false,
  "error": "AUTHENTICATION_ERROR",
  "message": "Your LinkedIn session has expired. Please login to LinkedIn and get fresh cookies."
}
```

**Rate Limit Error:**
```json
{
  "success": false,
  "error": "RATE_LIMIT_ERROR",
  "message": "Too many requests. Please wait a moment and try again.",
  "retryAfter": 60
}
```

**Not Found Error:**
```json
{
  "success": false,
  "error": "NOT_FOUND",
  "message": "The requested profile was not found or is private."
}
```

---

## 15. Summary

This System Design Document provides complete technical specifications for building a production-ready LinkedIn Voyager Proxy Platform with:

✅ **Secure Authentication** - User-provided li_at and JSESSIONID cookies, encrypted storage
✅ **Complete API Specification** - All endpoints with request/response formats
✅ **Robust Architecture** - Modular design with separation of concerns
✅ **Security First** - Encryption, HTTPS, rate limiting, input validation
✅ **Production Ready** - Scaling, monitoring, error handling, resilience
✅ **Comprehensive Testing** - Unit, integration, and load testing strategies
✅ **Operations Guide** - Deployment, maintenance, troubleshooting

Follow this SDD alongside the PRD to build a fully functional LinkedIn data access platform that respects security, performance, and reliability requirements.