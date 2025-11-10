# LinkedIn Voyager Proxy - Frontend

React frontend application for the LinkedIn Voyager Proxy Platform.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Start development server:
```bash
npm run dev
```

The app will be available at `http://localhost:5173`

## Build

Build for production:
```bash
npm run build
```

Preview production build:
```bash
npm run preview
```

## Project Structure

```
frontend/
├── src/
│   ├── components/      # Reusable UI components
│   ├── pages/           # Page components
│   │   ├── LoginPage.jsx
│   │   └── ProfileDashboard.jsx
│   ├── context/         # React context providers
│   │   └── AuthContext.jsx
│   ├── utils/           # Utility functions
│   ├── App.jsx          # Main app component
│   ├── main.jsx         # Entry point
│   └── index.css        # Global styles
├── index.html
├── vite.config.js
├── tailwind.config.js
└── package.json
```

## Environment Variables

Create a `.env` file in the frontend directory:

```
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

## Features

- React 18 with Vite
- React Router for navigation
- Tailwind CSS for styling
- Axios for API calls
- In-memory session storage (no localStorage)

