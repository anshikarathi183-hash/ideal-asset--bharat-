# Ideal Asset Bharat

An intelligent institutional asset-utilisation platform connecting schools, colleges, libraries, labs, auditoriums, and sports complexes with individuals and organisations who need affordable spaces.

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS, React Router
- **Backend:** Node.js, Express 5, Mongoose 9, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-validator`, `express-rate-limit`, `multer`
- **Database:** MongoDB Atlas
- **Deployment:** Render (Backend API) + Cloudflare Pages (Frontend SPA)

## Project Structure

```text
idealasset-bharat/
├── backend/
│   ├── config/          # MongoDB Atlas connection manager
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
│   └── _redirects       # Cloudflare Pages SPA fallback rule
├── src/
│   ├── context/         # AuthContext (JWT session state)
│   ├── pages/           # Splash, Login, Home, Explore, AssetDetail, Checkout, Bookings, Messages, Profile, Dashboard
│   ├── services/        # API fetch client (VITE_API_BASE_URL + Bearer token)
│   └── App.jsx
├── .env.example         # Frontend environment variable template
├── .gitignore
└── vite.config.js       # Local /api and /uploads dev proxy
```

## Features

- **Authentication & Profiles:** Register/login via email or phone, password hashing (`bcryptjs`), JWT authentication with server-side session revocation on logout, profile editing, saved assets.
- **Institution Management:** Institution registration, verification status, profile management, asset creation/editing/deletion, image uploads, availability controls.
- **Asset Discovery:** Search, filter by category/city/price, view real facilities, institution ratings, and live booked windows.
- **Booking Workflow & Conflict Prevention:** Server-side pricing calculation, double-booking overlap checks (`409 Conflict`), pending/approved/rejected/ongoing/completed/cancelled lifecycle.
- **Messaging:** Direct user-to-institution conversations tied to assets and bookings with unread counts.
- **Dashboards:** User booking summary/history and Institution earnings, pending requests, approval/rejection actions, and asset management.

## Local Development Setup

### 1. Backend Setup

```bash
cd idealasset-bharat/backend
npm install
cp .env.example .env
```

Configure `idealasset-bharat/backend/.env`:

```dotenv
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_long_random_secret
```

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

1. Connect this GitHub repository in Render (or import `render.yaml` from the repository root).
2. Service settings:
   - **Root Directory:** `idealasset-bharat/backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/health`
3. Add environment variables in Render:
   - `NODE_ENV=production`
   - `MONGO_URI=<your MongoDB Atlas URI>`
   - `JWT_SECRET=<random 64-byte hex string>`
   - `CORS_ORIGIN=https://<your-cloudflare-pages-domain>`
4. Ensure your Render outbound IPs (or Atlas Network Access allowlist) can reach your MongoDB Atlas cluster.

### Frontend on Cloudflare Pages

1. Connect this GitHub repository in Cloudflare Pages.
2. Build settings:
   - **Root directory:** `idealasset-bharat`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Add environment variable in Cloudflare Pages:
   - `VITE_API_BASE_URL=https://<your-render-backend-url>`
4. `public/_redirects` (`/* /index.html 200`) ensures client-side React Router paths resolve cleanly.

## Security Notes

- Never commit `.env` files, database passwords, or JWT secrets.
- Always configure production secrets directly in Render and Cloudflare Pages dashboards.
