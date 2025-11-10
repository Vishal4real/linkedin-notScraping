# Setup Guide

Complete setup instructions for the LinkedIn Voyager Proxy Platform.

## Prerequisites

- Node.js 18+ installed
- npm or yarn package manager
- A LinkedIn account (to get cookies)

## Quick Setup

### 1. Backend Setup

```bash
cd backend
npm install
npm run setup
npm run dev
```

The setup script will:
- Create `.env` file from `env.example`
- Generate a secure encryption key automatically
- Configure all required environment variables

The backend will start on `http://localhost:3000`

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run setup
npm run dev
```

The setup script will:
- Create `.env` file from `env.example`
- Configure API base URL

The frontend will start on `http://localhost:5173`

## Manual Setup (Alternative)

If you prefer to set up manually:

### Backend Manual Setup

1. Copy environment template:
```bash
cd backend
cp env.example .env
```

2. Generate encryption key:
```bash
npm run generate-key
# Or manually:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

3. Add the generated key to `.env`:
```env
ENCRYPTION_KEY=<your-generated-key-here>
```

4. Review and adjust other settings in `.env` if needed

### Frontend Manual Setup

1. Copy environment template:
```bash
cd frontend
cp env.example .env
```

2. Verify API URL in `.env`:
```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

## Getting LinkedIn Cookies

To use the platform, you need to extract cookies from your LinkedIn session:

1. Open LinkedIn in your browser (Chrome/Edge/Firefox)
2. Press `F12` to open Developer Tools
3. Go to **Application** tab (Chrome) or **Storage** tab (Firefox)
4. Click **Cookies** → `https://www.linkedin.com`
5. Find and copy:
   - **li_at** cookie value (starts with `AQEDAS...`)
   - **JSESSIONID** cookie value (format: `"ajax:1234567890"` or `ajax:1234567890`)

⚠️ **Important**: Keep your cookies secure and never share them!

## Testing the Setup

1. Start backend: `cd backend && npm run dev`
2. Start frontend: `cd frontend && npm run dev`
3. Open browser: `http://localhost:5173`
4. Enter your LinkedIn cookies on the login page
5. You should see your profile after successful login

## Troubleshooting

### Backend Issues

**Error: ENCRYPTION_KEY not set**
- Run `npm run setup` or manually add the key to `.env`

**Error: Port 3000 already in use**
- Change `PORT` in `.env` to a different port
- Update frontend `VITE_API_BASE_URL` accordingly

**Error: Cannot connect to LinkedIn**
- Check your internet connection
- Verify cookies are valid and not expired
- Try getting fresh cookies from LinkedIn

### Frontend Issues

**Error: Cannot connect to API**
- Verify backend is running on port 3000
- Check `VITE_API_BASE_URL` in frontend `.env`
- Check browser console for CORS errors

**Error: Login fails**
- Verify cookies are correctly copied (including quotes for JSESSIONID)
- Check backend logs for detailed error messages
- Ensure cookies are not expired

## Environment Variables

### Backend (.env)

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `development` |
| `PORT` | Server port | `3000` |
| `FRONTEND_URL` | Frontend URL for CORS | `http://localhost:5173` |
| `CORS_ORIGIN` | CORS origin | `http://localhost:5173` |
| `ENCRYPTION_KEY` | 32-byte hex key for encryption | *(generated)* |
| `SESSION_TTL` | Session timeout (ms) | `86400000` (24h) |
| `RATE_LIMIT_ENABLED` | Enable rate limiting | `true` |
| `LOG_LEVEL` | Logging level | `debug` |

### Frontend (.env)

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_BASE_URL` | Backend API URL | `http://localhost:3000/api/v1` |

## Next Steps

After setup is complete:
1. ✅ Test login with your LinkedIn cookies
2. ✅ View your own profile
3. ✅ Search for other profiles
4. ✅ View posts from profiles

## Security Notes

- Never commit `.env` files to version control
- Keep your encryption key secure
- Don't share your LinkedIn cookies
- Use HTTPS in production
- Rotate encryption keys periodically

## Production Deployment

For production deployment:
1. Set `NODE_ENV=production`
2. Use a secure encryption key (32 bytes, hex)
3. Configure proper CORS origins
4. Set up HTTPS/SSL
5. Use Redis for session storage (optional)
6. Configure proper logging

See the main README.md for more details.

