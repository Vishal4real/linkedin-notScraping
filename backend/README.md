# LinkedIn Voyager Proxy - Backend

Backend API server for the LinkedIn Voyager Proxy Platform.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Copy environment variables template:
```bash
cp .env.example .env
```

3. Generate encryption key:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Add the output to `ENCRYPTION_KEY` in `.env`

4. Start development server:
```bash
npm run dev
```

## Project Structure

```
backend/
├── src/
│   ├── modules/
│   │   ├── session-manager.js
│   │   ├── auth.js
│   │   ├── voyager-proxy.js
│   │   ├── profile.js
│   │   ├── posts.js
│   │   ├── rate-limiter.js
│   │   └── errors.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── rate-limit.js
│   │   └── error-handler.js
│   └── utils/
│       ├── encryption.js
│       └── validation.js
├── tests/
├── server.js
├── package.json
└── .env.example
```

## API Endpoints

- `POST /api/v1/auth/login` - Authenticate with LinkedIn cookies
- `POST /api/v1/auth/validate` - Validate session
- `POST /api/v1/auth/logout` - Logout
- `GET /api/v1/profile/me` - Get own profile
- `GET /api/v1/profile/:publicId` - Get user profile
- `GET /api/v1/profile/:publicId/posts` - Get user posts
- `GET /health` - Health check

## Environment Variables

See `.env.example` for all required environment variables.

