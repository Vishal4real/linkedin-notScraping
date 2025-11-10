# Quick Start Guide

Get up and running in 5 minutes!

## 1. Install Dependencies

**Backend:**
```bash
cd backend
npm install
```

**Frontend:**
```bash
cd frontend
npm install
```

## 2. Setup Environment

**Backend (auto-setup):**
```bash
cd backend
npm run setup
```

**Frontend (auto-setup):**
```bash
cd frontend
npm run setup
```

## 3. Start Servers

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

## 4. Get LinkedIn Cookies

1. Open LinkedIn in your browser
2. Press `F12` → Application tab → Cookies → linkedin.com
3. Copy:
   - `li_at` value (starts with `AQEDAS...`)
   - `JSESSIONID` value (format: `"ajax:1234567890"`)

## 5. Login

1. Open `http://localhost:5173`
2. Paste your cookies
3. Click "Sign in"
4. View your profile!

## That's it! 🎉

You can now:
- ✅ View your LinkedIn profile
- ✅ Search other profiles
- ✅ View recent posts

For detailed setup, see [SETUP.md](./SETUP.md)

