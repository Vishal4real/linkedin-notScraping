# LinkedIn Voyager Proxy Platform

A secure web application that allows users to access their LinkedIn data and search other LinkedIn profiles using their session cookies.

## Project Structure

```
.
├── backend/          # Express.js backend API
├── frontend/         # React + Vite frontend
└── docs/            # Product and technical documentation
    ├── prd.md       # Product Requirements Document
    └── sdd.md       # System Design Document
```

## Quick Start

### Automated Setup (Recommended)

**Backend:**
```bash
cd backend
npm install
npm run setup      # Auto-generates .env and encryption key
npm run dev
```

**Frontend:**
```bash
cd frontend
npm install
npm run setup      # Auto-creates .env
npm run dev
```

### Manual Setup

See [SETUP.md](./SETUP.md) for detailed manual setup instructions.

### Quick Start Guide

See [QUICKSTART.md](./QUICKSTART.md) for a 5-minute setup guide.

## Features

- ✅ Secure authentication with LinkedIn cookies (li_at and JSESSIONID)
- ✅ View own LinkedIn profile
- ✅ Search other LinkedIn profiles
- ✅ View profile details
- ✅ Fetch recent posts (coming soon)
- ✅ Server-side session management
- ✅ Rate limiting
- ✅ Encrypted cookie storage

## Tech Stack

**Backend:**
- Node.js 18+ with Express.js
- In-memory session storage
- AES-256-GCM encryption
- Axios for HTTP requests

**Frontend:**
- React 18
- Vite
- React Router
- Tailwind CSS
- Axios

## Documentation

- [Product Requirements Document](./docs/prd.md)
- [System Design Document](./docs/sdd.md)

## Security

- All cookies encrypted at rest
- HTTPS only (in production)
- No cookies stored in frontend
- Server-side session management only
- Rate limiting implemented
- Input validation on all endpoints

## Development

### Backend Development
```bash
cd backend
npm run dev  # Auto-reload on file changes
```

### Frontend Development
```bash
cd frontend
npm run dev  # Vite dev server with HMR
```

## License

ISC

