# VELoop Rewards — Daily Streak System

## Live Links
- GitHub: https://github.com/rishiioo/ve_loop_rewards
## Architecture
**Backend:** Node.js + Express + MongoDB + Mongoose
- JWT auth with bcrypt passwords
**Frontend:** Next.js 16 + React 19 + react-router-dom + CSS Modules + Bootstrap
- Login/Register, streak overview and claim screens
## Quick Start
### Prerequisites
- Node.js >= 18
### Installation

```bash
### Demo Credentials
- **Email:** `demo@veloop.test`
- **Password:** `Demo@1234`
- **Wallet:** 120 VES starting balance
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
- MongoDB **replica set** (Atlas works out of the box; plain local `mongod` does not support transactions)
- pnpm or npm
- Communicates with backend via REST API
- Uses `NEXT_PUBLIC_API_URL` for base endpoint (not `VITE_API_URL`)
- Full streak logic server-side (single source of truth)
- Wallet integration with atomic transactions
- Audit logging for traceability
- Idempotent claims and concurrency safety
- Frontend: https://ve-loop-rewards-alpha.vercel.app
- Backend API health check: https://ve-loop-rewards.onrender.com/api/health
- Note: Render's free tier sleeps, so the first request may take about 50s.
# VELoop Rewards - Daily Streak System 
## Live Links
- GitHub: https://github.com/rishiioo/ve_loop_rewards
- Frontend: https://ve-loop-rewards-alpha.vercel.app
- Backend API health check: https://ve-loop-rewards.onrender.com/api/health
- Note: Render's free tier sleeps, so the first request may take about 50s.
