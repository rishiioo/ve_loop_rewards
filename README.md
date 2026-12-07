# VELoop Rewards — Daily Streak System

A 7-day login streak with backend-driven rewards, a wallet and an audit trail, built with the MERN stack.

## Live Links

- GitHub: https://github.com/rishiioo/ve_loop_rewards
- Frontend: https://ve-loop-rewards-alpha.vercel.app
- Login: https://ve-loop-rewards-ten.vercel.app/login
- Backend API health check: https://ve-loop-rewards.onrender.com/api/health
- Note: Render's free tier sleeps, so the first request may take about 50 seconds.

## Architecture

- **Backend:** Node.js + Express + MongoDB (Mongoose), JWT authentication with bcrypt password hashing
- **Frontend:** Next.js 16 + React 19, CSS Modules + Bootstrap
- All streak logic runs on the server (single source of truth); the client only displays state and requests claims
- A claim, the wallet credit and the ledger entry run inside one MongoDB transaction
- Idempotent claims (unique indexes + optional `Idempotency-Key` header) and concurrency protection
- Audit logging for streak events (claims, resets)
- MongoDB must be a **replica set** (Atlas works out of the box; a plain local `mongod` does not support transactions)

### 7-Day Cycle

- Day 1 to Day 7 rewards are configured in the database (seeded on first run)
- A day unlocks 24 hours after the previous claim and stays claimable for a further 24 hours
- Missing the window resets the streak to Day 1
- Claiming Day 7 completes the cycle; the next claim starts a new cycle at Day 1

## Quick Start

Prerequisites: Node.js >= 18, a MongoDB Atlas cluster (or any replica set), npm.

```bash
# 1. Backend
cd backend
npm install
cp .env.example .env        # fill in MONGO_URI, JWT_SECRET, FRONTEND_URL, ...
npm run seed                # creates the demo user, streak config and 7 rewards
npm run dev                 # http://localhost:5000
```

```bash
# 2. Frontend (in a second terminal)
cd frontend
npm install
cp .env.example .env.local  # NEXT_PUBLIC_API_URL=http://localhost:5000 (no /api suffix)
npm run dev                 # http://localhost:3000
```

### Demo Credentials

- Email: `demo@veloop.test`
- Password: `Demo@1234`

### Environment Variables

**Backend (`backend/.env`)**

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | MongoDB Atlas connection string (replica set) |
| `JWT_SECRET` | Secret used to sign JWTs |
| `FRONTEND_URL` | Allowed browser origin(s) for CORS, comma-separated, no trailing slash |
| `GOOGLE_CLIENT_ID` | Google sign-in |
| `RESEND_API_KEY`, `FROM_EMAIL` | Password-reset emails |
| `NODE_ENV` | `development` locally, `production` when deployed |
| `ENABLE_DEV_TIME_TRAVEL` | `true` to enable the dev-only time-travel routes (never in production) |

**Frontend (`frontend/.env.local`)**

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Backend base URL, without `/api` (for example `http://localhost:5000`) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google sign-in |

Never commit real secrets. `.env` files are gitignored.

## API Endpoints

Full request and response details: [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md)

**Auth**

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/google`
- `GET /api/auth/me` (JWT required)
- `POST /api/auth/forgot-password`
- `GET /api/auth/reset-password?token=...`
- `POST /api/auth/reset-password` (body: `{ token, newPassword }`)

**Streak** (JWT required)

- `GET /api/daily-streak`
- `GET /api/daily-streak/status`
- `POST /api/daily-streak/claim` (optional `Idempotency-Key` header)
- `GET /api/daily-streak/history`
- `POST /api/daily-streak/ack-reset`

**Wallet** (JWT required)

- `GET /api/wallet`

**Other**

- `GET /api/health`
- Dev only (`NODE_ENV` is not `production` and `ENABLE_DEV_TIME_TRAVEL=true`): `POST /api/dev/time-travel` (body: `{ "hours": 25 }`), `POST /api/dev/time-reset`

A Postman collection and environment are in the [postman/](postman/) folder.

## Security

- JWT authentication on all streak and wallet routes
- User isolation: the user id always comes from the verified token, never from the request body or query
- Rate limiting (global, auth and claim limiters)
- Input validation and NoSQL injection / XSS sanitization
- Helmet security headers and a CORS allowlist (blocked origins receive a JSON 403)
- Dev time-travel routes are never mounted in production
- Password-reset tokens are single-use and cannot be used as login tokens

Details: [docs/SECURITY.md](docs/SECURITY.md)

## Testing

```bash
cd backend
npm run test:report
```

Tests use an in-memory MongoDB replica set (the first run downloads a `mongod` binary). They cover authentication, user isolation, rate limiting, input validation, CORS, password reset, atomic claims, parallel-claim protection, idempotency, the full 7-day cycle and the missed-day reset.

- Latest results: [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md)
- Test guide: [docs/TESTING.md](docs/TESTING.md)

## Demonstrating the 7-Day Cycle Locally

Set `NODE_ENV=development` and `ENABLE_DEV_TIME_TRAVEL=true` in `backend/.env`, restart the backend, then:

1. Log in on the site and claim Day 1.
2. Log in via `POST /api/auth/login` (Postman) and copy the `token`.
3. Send `POST http://localhost:5000/api/dev/time-travel` with a Bearer token and body `{ "hours": 25 }`, once per day.
4. Refresh the site and claim the next day. Repeat up to Day 7.
5. Send `{ "hours": 60 }` and do not claim to see the missed-day reset, then claim again to start the next cycle.
6. Send `POST /api/dev/time-reset` to return to real time.

## Deployment

- **Backend (Render):** set `MONGO_URI`, `JWT_SECRET`, `FRONTEND_URL` (the exact Vercel URL, no trailing slash), `GOOGLE_CLIENT_ID`, `RESEND_API_KEY`, `FROM_EMAIL` and `NODE_ENV=production`. Health check path: `/api/health`. A starter `backend/render.yaml` is included.
- **Frontend (Vercel):** set `NEXT_PUBLIC_API_URL=https://ve-loop-rewards.onrender.com` (no `/api`) and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in the Vercel dashboard, then redeploy.
- **MongoDB Atlas:** Network Access must allow Render's outbound addresses (for example `0.0.0.0/0`).
- Requests go directly to the backend URL; no rewrite is needed.

## Documentation

- [API documentation](docs/API_DOCUMENTATION.md)
- [Database](docs/DATABASE.md)
- [Security](docs/SECURITY.md)
- [Frontend integration](docs/FRONTEND_INTEGRATION.md)
- [Testing](docs/TESTING.md)
- [Test results](docs/TEST_RESULTS.md)

## Folder Layout

```
backend/    Express API (src, seed, tests, render.yaml)
frontend/   Next.js app (app, components, services)
docs/       Project documentation
postman/    Postman collection and environment
```

## Known Limitations

- Gift card fulfillment is simulated; there is no real Amazon integration.
- Render's free tier cold-starts after inactivity, so the first request can be slow.
