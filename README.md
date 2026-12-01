# VELoop Rewards — Daily Streak System

## Live Links
- GitHub: https://github.com/rishiioo/ve_loop_rewards
- Frontend: https://ve-loop-rewards-alpha.vercel.app
- Backend API health check: https://ve-loop-rewards.onrender.com/api/health
- Note: Render's free tier sleeps, so the first request may take about 50s.

## MERN Internship Project

This project provides the complete backend for the VELoop Rewards Daily Streak System, built with Node.js, Express, MongoDB (Mongoose), and JWT authentication. The backend connects to a Next.js 16 + React 19 frontend.

## Architecture

**Backend:** Node.js + Express + MongoDB + Mongoose
- JWT auth with bcrypt passwords
- Full streak logic server-side (single source of truth)
- Wallet integration with atomic transactions
- Audit logging for traceability
- Idempotent claims and concurrency safety

**Frontend:** Next.js 16 + React 19 + react-router-dom + CSS Modules + Bootstrap
- Login/Register, streak overview and claim screens
- Communicates with backend via REST API
- Uses `NEXT_PUBLIC_API_URL` for base endpoint (not `VITE_API_URL`)

## Quick Start

### Prerequisites
- Node.js >= 18
- MongoDB **replica set** (Atlas works out of the box; plain local `mongod` does not support transactions)
- pnpm or npm

### Installation

```bash
# 1. Install backend dependencies
cd backend
npm install

# 2. Install frontend dependencies
cd ../frontend
pnpm install  # or npm install

# 3. Set up environment variables (do this in BOTH folders)
cd ../backend && cp .env.example .env   # then edit MONGO_URI, JWT_SECRET, etc.
cd ../frontend && cp .env.example .env

# 4. Seed the database
cd ../backend
npm run seed   # optional — the server also auto-creates the streak config + 7 rewards on start
# - Creates demo user: demo@veloop.test / Demo@1234
# - Wallet starts with 120 VES for demo user
# - Seeds StreakConfig and 7 StreakReward docs

# 5. Start the backend
npm run dev
# Server runs on http://localhost:5000

# 6. Start the frontend
cd ../frontend
npm run dev
# Next.js dev server on http://localhost:3000
```

### Demo Credentials
- **Email:** `demo@veloop.test`
- **Password:** `Demo@1234`
- **Wallet:** 120 VES starting balance

## Known Limitations
- Gift card fulfillment and real CPA ad network are out of scope
- Wallet transactions are recorded but actual ad network integration not implemented
- Dev time-travel routes must NOT be mounted in production
- Idempotency keys are per-session; session reset invalidates keys

## API Endpoints

### Auth
- `POST /api/auth/register` — Register new user
- `POST /api/auth/login` — Login (returns JWT token)
- `POST /api/auth/google` — Google Sign-In (returns JWT token)
- `GET /api/auth/me` — Get current user (requires token)
- `POST /api/auth/forgot-password` — Request password reset link (body: { email })
- `GET /api/auth/reset-password` — Verify reset token (query: token)
- `POST /api/auth/reset-password` — Set new password (body: { token, newPassword })

### Streak (all require JWT)
- `GET /api/daily-streak` — Full streak state
- `GET /api/daily-streak/status` — Lightweight status with server time
- `POST /api/daily-streak/claim` — Claim daily reward
- `GET /api/daily-streak/history` — Claim history (paginated)
- `POST /api/daily-streak/ack-reset` — Acknowledge reset notice
- `GET /api/wallet` — Wallet balances

### Health
- `GET /api/health` — API health check

### Dev-only (NODE_ENV !== production + ENABLE_DEV_TIME_TRAVEL=true)
- `POST /api/dev/time-travel { hours }` — Advance clock offset
- `POST /api/dev/time-reset` — Clear clock offset

## Seed Data

Running `npm run seed` creates:
1. **StreakConfig:** 7 days, 24h interval, 24h window, RESET_TO_DAY_1 policy
2. **7 StreakReward docs:** Day 1-7 with VES/INR rewards, coins, gift cards, crown (ultimate)
3. **Demo user:** `demo@veloop.test / Demo@1234` with wallet 120 VES
4. **Initial cycle:** Cycle #1 ACTIVE for demo user

## Testing

```bash
cd backend
npm test
```

Tests cover:
- Normal claim Day 1 with wallet increase and transaction linkage
- Second claim same day rejected (no double credit)
- Claim before nextClaimAt rejected by timer
- Claim after time advance succeeds (Day 2)
- 60h time advance triggers reset to Day 1
- Client-sent amount/currency ignored (DB is source of truth; separate test asserts wrong-day hint returns 409 INVALID_DAY)
- Two simultaneous claims: exactly one succeeds, one credit only
- Same idempotency key twice: one credit, same response
- Missed day resets to Day 1 with STREAK_RESET audit
- Day 7 completion cycle behavior
- Unauthenticated 401
- User isolation (A cannot affect B)
- Refresh/re-login returns identical state
- Client clock changes have no effect (server time only)
- Rewards from DB (change Day 2 amount in DB → API reflects it)
- Claiming while locked returns 409 NOT_YET_AVAILABLE
- Fake userId in body is ignored (credits only the JWT-authenticated user)
- Reset-password token cannot be used as Bearer login token
- Normal login JWT cannot be used on POST /reset-password

## Deployment

### Backend (Render / Railway)
1. Set environment variables in hosting dashboard:
   - `MONGO_URI` (Atlas replica set URI for transactions)
   - `JWT_SECRET`
   - `NODE_ENV=production`
   - `FRONTEND_URL` (your Vercel URL)
   - `DEFAULT_START_BALANCE` (default 0)
2. Deploy — automatically runs `npm start`
3. Ensure MongoDB is a replica set (Atlas provides this natively)
4. **Remove `NEXT_PUBLIC_API_URL` from backend env vars — it belongs in the frontend deployment**

### Frontend (Vercel)
1. Set `NEXT_PUBLIC_API_URL` env var to your backend URL (no `/api` suffix, e.g. `https://ve-loop-rewards.onrender.com`)
2. Set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` env var
3. Deploy — connects to live backend
4. **Do NOT set `NEXT_PUBLIC_API_URL` in the backend (Render) env list**
5. **Requests go directly to the backend URL; no rewrite is needed.**

## Running Both Sides

```bash
# Terminal 1 — Backend
cd backend
npm run dev
# -> http://localhost:5000

# Terminal 2 — Frontend  
cd frontend
npm run dev
# -> http://localhost:3000
```