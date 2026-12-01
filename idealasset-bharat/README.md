# Ideal Asset Bharat

An intelligent institutional asset-utilisation platform connecting schools, colleges, libraries, labs, auditoriums, and sports complexes with individuals and organisations who need affordable spaces.

## Live Deployment

- **Frontend (Cloudflare Workers):** https://ideal-asset--bharat.anshikarathi183.workers.dev
- **Backend API (Render):** https://ideal-asset-bharat-api.onrender.com
- **Backend Health Check:** https://ideal-asset-bharat-api.onrender.com/health
- **GitHub Repository:** https://github.com/anshikarathi183-hash/ideal-asset--bharat-

## Tech Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS v4, React Router v7
- **Backend:** Node.js (`>=20`), Express 5, Mongoose 9, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-validator`, `express-rate-limit`, `multer`, `dotenv`
- **Database:** MongoDB Atlas (`idealasset_bharat`)
- **Deployment:** Render (Backend Web Service) + Cloudflare Workers (Frontend Static Assets)

## Project Structure

```text
idealasset-bharat/
├── backend/
│   ├── config/          # MongoDB Atlas connection manager & environment loader
│   ├── controllers/     # Auth, Institution, Asset, Booking, Message, Dashboard logic
│   ├── middleware/      # JWT auth, RBAC, validation, multer upload, error handling
│   ├── models/          # User, Institution, Asset, Booking, Conversation, Message
│   ├── routes/          # Express REST API routers
│   ├── seed/            # Sample institutional asset & demo account seeder
│   ├── utils/           # AppError and JWT helpers
│   ├── .env.example     # Backend environment variable template
│   ├── package.json
│   └── server.js        # Express entry point
├── public/
│   └── _headers         # Security headers for Cloudflare deployment
├── src/
│   ├── context/         # AuthContext (JWT session state)
│   ├── pages/           # Splash, Login, Home, Explore, AssetDetail, Checkout, Bookings, Messages, Profile, Dashboard
│   ├── services/        # API fetch client (VITE_API_BASE_URL + Bearer token)
│   └── App.jsx
├── .env.example         # Frontend environment variable template
├── .gitignore
└── vite.config.js       # Local /api and /uploads dev proxy & production build config
```

## Features

- **Authentication & Profiles:** Register/login via email or phone, password hashing (`bcryptjs`), JWT authentication with server-side session revocation on logout, profile editing, saved assets.
- **Institution Management:** Institution registration, verification status, profile management, asset creation/editing/deletion, image uploads, availability controls.
- **Asset Discovery:** Search, filter by category/city/price, view real facilities, institution ratings, and live booked windows.
- **Booking Workflow & Conflict Prevention:** Server-side pricing calculation, double-booking overlap checks (`409 Conflict`), pending/approved/rejected/ongoing/completed/cancelled lifecycle.
- **Messaging:** Direct user-to-institution conversations tied to assets and bookings with unread counts.
- **Dashboards:** User booking summary/history and Institution earnings, pending requests, approval/rejection actions, and asset management.

## Environment Variables

Do **not** commit real credentials to version control. Configure secrets only in local `.env` files (gitignored) or in your Render / Cloudflare dashboards.

### Backend (`idealasset-bharat/backend/.env`)

| Variable | Description | Example / Notes |
| --- | --- | --- |
| `PORT` | HTTP port for the Express server | `5000` locally (`10000` on Render) |
| `NODE_ENV` | Runtime environment mode | `development` locally, `production` on Render |
| `MONGO_DB_NAME` | Database name used if omitted from `MONGO_URI` | `idealasset_bharat` |
| `MONGO_URI` | MongoDB Atlas connection string | Set via Atlas driver URI (no `< >` brackets around password) |
| `JWT_SECRET` | Secret key used to sign and verify JWT tokens | Long random string (e.g. 64+ chars) |
| `CORS_ORIGIN` | Allowed frontend origin(s), comma-separated | `http://localhost:5173` locally, live Cloudflare URL in production |

### Frontend (`idealasset-bharat/.env` or Cloudflare Build Variables)

| Variable | Description | Example / Notes |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Base URL of the deployed backend API | Leave empty in local dev (uses Vite proxy); set to Render URL in production |

## Local Development Setup

### Prerequisites

- Node.js `>=20.0.0` and npm `>=9.0.0`
- A MongoDB Atlas cluster with your current IP allowlisted in Network Access

### 1. Backend Setup

```bash
cd idealasset-bharat/backend
npm install
cp .env.example .env
```

Update `idealasset-bharat/backend/.env` with your local values (`PORT=5000`, `NODE_ENV=development`, `CORS_ORIGIN=http://localhost:5173`, `MONGO_DB_NAME=idealasset_bharat`, your `MONGO_URI`, and a random `JWT_SECRET`).

Seed sample data and start the backend:

```bash
npm run seed
npm run dev
```

Health check: `GET http://localhost:5000/health`

### 2. Frontend Setup

```bash
cd idealasset-bharat
npm install
npm run dev
```

Open `http://localhost:5173`. In local development, `vite.config.js` proxies `/api` and `/uploads` requests to `http://localhost:5000`.

## API Overview

| Group | Endpoints |
| --- | --- |
| Health | `GET /`, `GET /health` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/saved-assets/:assetId`, `PUT /api/auth/password` |
| Institutions | `POST /api/institutions/register`, `POST /api/institutions/login`, `GET /api/institutions`, `GET /api/institutions/me`, `PUT /api/institutions/me`, `GET /api/institutions/:id`, `PATCH /api/institutions/:id/verify` |
| Assets | `GET /api/assets`, `GET /api/assets/categories`, `GET /api/assets/:id`, `POST /api/assets`, `PUT /api/assets/:id`, `PATCH /api/assets/:id/availability`, `POST /api/assets/:id/images`, `DELETE /api/assets/:id` |
| Bookings | `POST /api/bookings`, `GET /api/bookings/my`, `GET /api/bookings/institution`, `GET /api/bookings/:id`, `PATCH /api/bookings/:id/approve`, `PATCH /api/bookings/:id/reject`, `PATCH /api/bookings/:id/cancel`, `PATCH /api/bookings/:id/complete` |
| Messages | `GET /api/messages/conversations`, `POST /api/messages/conversations`, `GET /api/messages/conversations/:id`, `POST /api/messages/conversations/:id`, `PATCH /api/messages/conversations/:id/read` |
| Dashboards | `GET /api/dashboard/user`, `GET /api/dashboard/institution` |

## Production Deployment

### Backend on Render

1. Connect this GitHub repository in Render (or use `render.yaml` from the repository root).
2. Service settings:
   - **Root Directory:** `idealasset-bharat/backend`
   - **Build Command:** `npm install --production=false`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/health`
3. Add environment variables in the Render dashboard (`NODE_ENV=production`, `PORT=10000`, `MONGO_DB_NAME=idealasset_bharat`, `MONGO_URI`, `JWT_SECRET`, and `CORS_ORIGIN=https://ideal-asset--bharat.anshikarathi183.workers.dev`).
4. Ensure MongoDB Atlas Network Access allows Render's outbound connections.

### Frontend on Cloudflare Workers

1. Connect this GitHub repository in Cloudflare Workers & Pages.
2. Build settings:
   - **Root directory:** `idealasset-bharat`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Add the build environment variable in Cloudflare:
   - `VITE_API_BASE_URL=https://ideal-asset-bharat-api.onrender.com`
4. Client-side React Router paths are handled natively by Cloudflare Workers Static Assets (`single-page-application` handling), and `public/_headers` applies security headers.

## Security Notes

- Never commit `.env` files, database passwords, API keys, or JWT secrets.
- Always configure production secrets directly in the Render and Cloudflare dashboards.
