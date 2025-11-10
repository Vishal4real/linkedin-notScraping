# LinkedIn Voyager Proxy Platform
## Product Requirements Document (PRD)

---

## 1. Executive Summary

### Product Vision
Build a secure web application that allows users to access their LinkedIn data and search other LinkedIn profiles using their session cookies, providing a simplified interface for profile viewing and content retrieval.

### Target Users
- Developers and researchers needing LinkedIn data access
- Sales and recruiting professionals
- Social media managers
- Business intelligence analysts

---

## 2. Product Objective

Enable a secure web application that allows authenticated users to:
- Log in using LinkedIn session cookies (`li_at` and `JSESSIONID`)
- View their own LinkedIn profile automatically after login
- Search for LinkedIn profiles by public username/ID
- Retrieve complete profile details for any searched user
- Fetch the 5 most recent posts (with post URLs) for any user
- View recent activity for searched users

---

## 3. Core Features

### 3.1 Authentication & Session Management
**Feature:** User Login with LinkedIn Cookies

**User Story:** As a user, I want to log in using my LinkedIn cookies so that I can access LinkedIn data through the platform.

**Requirements:**
- Accept two inputs: `li_at` and `JSESSIONID` cookies
- Validate cookie format and authenticity
- Store cookies securely server-side only
- Generate session token for frontend use
- Session expires after 24 hours or on user logout

**Acceptance Criteria:**
- User can input both cookies in a secure form
- Invalid cookies show clear error messages
- Successful login stores session server-side
- Frontend receives only a session token (not actual cookies)
- User is automatically redirected to profile view on success

---

### 3.2 Own Profile View
**Feature:** Display Logged-in User's Profile

**User Story:** As a logged-in user, I want to see my LinkedIn profile immediately after login so that I can verify successful authentication.

**Requirements:**
- Automatically fetch own profile after successful login
- Display profile information including:
  - Full name
  - Profile picture
  - Headline
  - Location
  - Connection count
  - Follower count
  - Summary/About section
- Show profile in clean, readable format

**Acceptance Criteria:**
- Profile loads automatically within 2 seconds of login
- All profile fields display correctly
- Missing fields show appropriate placeholders
- Profile picture loads or shows default avatar
- User can navigate away and return to own profile

---

### 3.3 User Search
**Feature:** Search LinkedIn Profiles by Public ID

**User Story:** As a user, I want to search for other LinkedIn users by their public profile ID so that I can view their profiles and posts.

**Requirements:**
- Provide search input field for LinkedIn public ID
- Accept formats like: "john-doe", "john-doe-123456"
- Validate input format before searching
- Display loading state during search
- Handle "profile not found" scenarios
- Show clear error messages for failed searches

**Acceptance Criteria:**
- Search field is prominently displayed
- Input validation prevents invalid searches
- Loading indicator shows during search
- Results display within 3 seconds
- Clear error messages for not found/private profiles
- Search history not stored (privacy)

---

### 3.4 Profile Details View
**Feature:** Display Searched User's Profile

**User Story:** As a user, I want to see detailed profile information for searched users so that I can learn about them.

**Requirements:**
- Display complete profile information:
  - Full name
  - Profile picture
  - Headline
  - Location
  - Connection count
  - Follower count
  - Summary/About section
  - Current position
  - Education (if public)
- Match LinkedIn's profile data structure
- Handle private/limited profiles gracefully

**Acceptance Criteria:**
- All available profile fields display correctly
- Profile picture loads with fallback
- Private fields show "Not available" message
- Layout matches own profile view for consistency
- User can easily navigate between searched profiles

---

### 3.5 Recent Posts Retrieval
**Feature:** Fetch User's 5 Most Recent Posts

**User Story:** As a user, I want to see the 5 most recent posts from a profile so that I can understand their recent activity and content.

**Requirements:**
- Fetch 5 most recent public posts
- Display for both own profile and searched profiles
- Show post information:
  - Post content/text
  - Creation timestamp
  - Direct link to post on LinkedIn
  - Like count
  - Comment count
  - Share count
  - Media (images/documents) if present
- Posts open in new tab when clicked
- Handle users with no posts gracefully

**Acceptance Criteria:**
- Maximum 5 posts displayed per user
- Posts load within 3 seconds
- Each post shows all metadata correctly
- Post links open correctly in new tab
- "No posts available" message for users without posts
- Images in posts display correctly or show placeholder

---

### 3.6 Recent Activity View
**Feature:** Display User's Recent LinkedIn Activity

**User Story:** As a user, I want to see recent activities (posts, comments, likes) from a profile so that I can track their engagement.

**Requirements:**
- Show recent activities including:
  - Posts created
  - Comments made
  - Posts liked/reacted to
  - Content shared
- Display timestamp for each activity
- Provide link to original activity on LinkedIn
- Limit to most recent 10 activities
- Sort by recency (newest first)

**Acceptance Criteria:**
- Activities load within 3 seconds
- Each activity type clearly labeled
- Timestamps show relative time (e.g., "2 hours ago")
- Links direct to correct LinkedIn page
- Empty state for users with no activity
- Activity types visually distinguishable

---

## 4. Non-Functional Requirements

### 4.1 Performance
- Page load time: < 2 seconds
- API response time: < 3 seconds
- Support 100 concurrent users minimum
- Handle rate limiting gracefully

### 4.2 Security
- All cookies encrypted at rest
- HTTPS only for all communications
- No cookies stored in frontend
- No sensitive data in logs
- CORS restricted to frontend domain
- Input validation on all endpoints
- Protection against XSS and CSRF attacks

### 4.3 Reliability
- 99% uptime during business hours
- Graceful degradation when LinkedIn API unavailable
- Automatic retry logic for failed requests
- Session recovery after temporary disconnections

### 4.4 Usability
- Intuitive interface requiring no documentation
- Clear error messages in plain language
- Mobile-responsive design
- Accessible (WCAG 2.1 Level AA)
- Loading states for all async operations

### 4.5 Scalability
- Architecture supports horizontal scaling
- Session storage independent of application server
- Stateless API design
- Caching strategy for repeated requests

---

## 5. User Flows

### 5.1 First-Time Login Flow
```
1. User lands on login page
2. User opens LinkedIn in browser (separate tab)
3. User copies li_at cookie from LinkedIn browser DevTools
4. User copies JSESSIONID cookie from LinkedIn browser DevTools
5. User pastes both cookies into login form
6. User clicks "Login" button
7. System validates cookies format
8. System validates cookies with LinkedIn API
9. System creates secure session
10. System automatically fetches user's profile
11. User sees their own profile displayed
12. User can now search other profiles
```

### 5.2 Profile Search Flow
```
1. User is logged in and viewing own profile
2. User sees "Search Profile" input field
3. User enters LinkedIn public ID (e.g., "john-doe")
4. User presses Enter or clicks "Search"
5. System validates input format
6. System shows loading indicator
7. System fetches profile from LinkedIn Voyager API
8. System displays searched profile details
9. User sees "View Posts" button
10. User clicks "View Posts"
11. System fetches 5 most recent posts
12. User sees posts with clickable links
```

### 5.3 Error Handling Flow
```
1. User performs action (login/search/fetch)
2. System encounters error:
   - Invalid cookies → "Please check your LinkedIn cookies"
   - Expired session → "Session expired, please login again"
   - Profile not found → "Profile not found or private"
   - Rate limited → "Too many requests, please wait"
   - Network error → "Connection failed, please retry"
3. System displays appropriate error message
4. User can retry or take corrective action
```

---

## 6. Out of Scope (V1)

The following features are explicitly excluded from the first version:
- ❌ Multi-user account management
- ❌ Data persistence/storage of profiles or posts
- ❌ Creating, editing, or deleting LinkedIn posts
- ❌ LinkedIn messaging functionality
- ❌ Connection requests or network actions
- ❌ Advanced search filters
- ❌ Bulk profile exports
- ❌ Analytics or reporting features
- ❌ Automated scraping or scheduling
- ❌ Mobile native applications
- ❌ Automatic JSESSIONID extraction from li_at

---

## 7. Success Metrics

### Primary Metrics
- **User Adoption:** 100 active users in first month
- **Session Success Rate:** >95% successful logins
- **Search Success Rate:** >90% successful profile searches
- **API Reliability:** <2% error rate
- **User Retention:** >60% weekly active users

### Secondary Metrics
- Average response time < 3 seconds
- User satisfaction score > 4/5
- Zero security incidents
- < 5% user-reported bugs

---

## 8. Assumptions

1. Users have active LinkedIn accounts
2. Users can access their browser cookies via DevTools
3. Users understand basic cookie concepts
4. LinkedIn's Voyager API structure remains stable
5. Users access platform from desktop browsers primarily
6. LinkedIn rate limits are manageable with throttling
7. Users will provide both li_at and JSESSIONID manually

---

## 9. Risks & Mitigations

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| LinkedIn blocks access | High | Medium | Implement proper headers, respect rate limits, rotate user agents |
| Cookie expiry during use | Medium | High | Detect expiry, prompt re-login, clear error messages |
| Legal/ToS violations | High | Low | Clarify educational/research use, user responsibility for their cookies |
| Rate limiting issues | Medium | High | Implement queue system, backoff strategy, user notifications |
| Data privacy concerns | High | Low | No data storage, clear privacy policy, server-side only cookie handling |
| Users can't extract cookies | Medium | Medium | Provide clear instructions with screenshots |

---

## 10. Dependencies

### External Dependencies
- LinkedIn Voyager API availability
- User's valid LinkedIn session cookies (both li_at and JSESSIONID)
- Stable internet connectivity

### Technical Dependencies
- Backend server (Node.js/Python)
- Frontend framework (React)
- HTTPS/SSL certificates
- Session storage (in-memory or Redis)

---

## 11. Timeline & Milestones

**Phase 1: MVP (Weeks 1-4)**
- Week 1: Backend API setup, authentication module
- Week 2: Profile fetching and parsing
- Week 3: Frontend UI, login and profile view
- Week 4: Testing, bug fixes, deployment

**Phase 2: Enhancement (Weeks 5-6)**
- Week 5: Posts retrieval, activity feed
- Week 6: Polish, performance optimization

**Phase 3: Launch (Week 7)**
- Beta testing with 10 users
- Production deployment
- Monitoring and iteration

---

## 12. Glossary

- **li_at**: LinkedIn authentication cookie, primary session identifier (format: AQEDASxxxxxxx...)
- **JSESSIONID**: LinkedIn session cookie containing CSRF token (format: "ajax:1234567890" or ajax:1234567890)
- **Public ID**: LinkedIn's public profile identifier (e.g., "john-doe")
- **Voyager API**: LinkedIn's internal API for web application
- **Profile URN**: LinkedIn's internal unique resource identifier
- **Session Token**: Application-generated token for frontend authentication
- **CSRF Token**: Extracted from JSESSIONID, used in request headers

---

## 13. Cookie Extraction Guide for Users

### How to Get li_at Cookie:
1. Open LinkedIn in Chrome/Edge/Firefox
2. Press F12 (or right-click → Inspect)
3. Go to "Application" tab (Chrome) or "Storage" tab (Firefox)
4. Click "Cookies" → "https://www.linkedin.com"
5. Find "li_at" in the list
6. Copy the entire value (starts with "AQEDAS...")

### How to Get JSESSIONID Cookie:
1. In the same cookies list
2. Find "JSESSIONID"
3. Copy the entire value (format: "ajax:1234567890" with quotes)

### Important Notes:
- Keep cookies private and secure
- Do not share cookies with others
- Cookies expire - may need to re-login
- Both cookies are required for authentication

---

## 14. Appendix

### Example LinkedIn Public IDs
- `john-doe`
- `jane-smith-123456`
- `alex-johnson-b2b3c4`

### Supported Profile Fields
- First Name, Last Name
- Headline
- Profile Picture URL
- Location (City, Country)
- Connection Count
- Follower Count
- Summary/About
- Current Position
- Education

### Post Metadata Structure
- Post ID (URN)
- Text Content
- Creation Timestamp
- Permalink URL
- Like Count
- Comment Count
- Share Count
- Media Attachments

### Cookie Format Examples
**li_at:**
```
AQEDASxxxxxYYYYYZZZZZ1234567890abcdefghijklmnopqrstuvwxyz...
```

**JSESSIONID:**
```
"ajax:1234567890123456789"
OR
ajax:1234567890123456789
```