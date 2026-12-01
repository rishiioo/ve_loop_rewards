# Security Model — VELoop Rewards Backend

## Threat Model Overview

This document outlines the security considerations and threat mitigations for the VELoop Rewards backend. The backend is the single source of truth — the client must never control streak logic, rewards, timers, or wallet state.

## 1. Client-Side Manipulation Prevention

### 1.1 DevTools Edits (Tampering)

- **Risk:** A user could modify frontend JavaScript to bypass claim limits, grant themselves unlimited rewards, or change wallet balances.
- **Mitigation:** ALL business logic runs on the server. The client never decides:
  - Whether a streak day is claimable
  - Reward amount, type, or currency
  - Timer/unlock timing
  - Missed-day detection
  - User identity
- **Enforcement:** Every route validates server-derived values only. Zod schemas use `strict: true` and `stripUnknown: true` to ignore any client-sent `streak`, `reward`, `amount`, `currency`, `userId`, `cycleId` fields.
- **Audit:** All claims are logged with `AUDIT_LOG` entries including `ip`, `userAgent`, and `requestId`.

### 1.2 Fake Payloads

- **Risk:** Sending fabricated `day`, `rewardType`, `currency`, `amount` in the claim request body.
- **Mitigation:** The claim endpoint takes **NO trusted input** from the client. The day to claim is derived entirely server-side as `lastClaimedDay + 1`. Any `day` field in the request body is only a hint; if it doesn't match the server-derived day, reject with 409 `INVALID_DAY`.
- **Reward values:** Always come from the `StreakReward` DB collection. Never from the request body.
- **Currency/amount:** Atomic wallet credits use the amount from the DB `StreakReward` doc, not from the client.

### 1.3 Clock Change (Browser Time)

- **Risk:** User changes their device clock to claim rewards early or reset streaks.
- **Mitigation:** All time decisions use `server time` through `utils/clock.js -> now()`. The browser's `Date.now()` is **never** used for business logic. The timer in the frontend uses a `clockOffset` computed once on mount: `new Date(data.serverTime).getTime() - Date.now()`, and all countdown logic uses `data.serverTime` from the backend, not the device clock.

## 2. Authorization & Isolation

### 2.1 User Isolation

- **Risk:** User A could access or modify User B's streak/wallet data.
- **Mitigation:**
  - Every streak route requires JWT authentication (`protect` middleware).
  - User ID comes **ONLY** from the verified JWT (`req.user._id`).
  - Mongoose queries always filter by `userId: req.user._id`.
  - A user can only ever read/modify their own streak.
- **Enforcement:** The `protect` middleware verifies the JWT and attaches `req.user`. All database queries in routes/services filter by this user ID.

### 2.2 Rate Limiting

- **Risk:** Automated claims or credential stuffing.
- **Mitigation:**
  - Global `express-rate-limit`: max 100 requests per 15 minutes.
  - Stricter limits on `/api/auth` and `/api/daily-streak/claim` (the global limiter applies, but you can add route-specific overrides if needed).
  - Idempotency key protection: same `Idempotency-Key` header returns the original response with no second credit.

## 3. Input Validation & Sanitization

### 3.1 Zod/Express-Validator Schemas

- Every endpoint uses validation middleware:
  - Register/login: `email` must be valid email, `password` min 6 chars
  - Claim: optional `idempotencyKey` string
- `express-validator` runs before route handlers
- Invalid inputs return 422 `VALIDATION_ERROR` with friendly messages

### 3.2 XSS & Injection Prevention

- `xss-clean` middleware strips HTML from request bodies
- `express-mongo-sanitize` prevents NoSQL injection
- JWT secrets are never exposed in responses

## 4. Rate Limits

| Endpoint                  | Limit                               |
| ------------------------- | ----------------------------------- |
| Global                    | 100 requests per 15 minutes         |
| `/api/auth/*`             | Stricter (configured in middleware) |
| `/api/daily-streak/claim` | Stricter (configured in middleware) |

## 5. Request IDs

- Every request should include a unique `X-Request-Id` header (or generate one from `userId + Date.now()`).
- Logged in `AuditLog` details under `requestId`.
- Helps with debugging and correlation across services.

## 6. Error Handling — No Secret Leaks

- Central error handler (in `src/app.js`) catches all errors.
- **Never** leak MongoServerError, CastError, or stack traces to the client.
- Error format: `{ success: false, code: 'ERROR_CODE', message: 'Friendly user message' }`
- Server-side: full error logged with `console.error` including stack trace.

## 7. Secrets & Configuration

- `.env.example` (not `.env`) is committed to repo — contains no real secrets
- Actual secrets come from the hosting environment (Render, Railway, etc.)
- `JWT_SECRET` must be changed in production
- `MONGO_URI` should point to a replica set for transaction support (Atlas provides this)

## 8. CORS

- Limited to `FRONTEND_URL` from env (default: `http://localhost:3000`)
- No `*` wildcard in production
- Credentials (`withCredentials: true`) are used for auth cookies if needed

## 9. Helmet

- `helmet()` is applied for basic HTTP header security:
  - `contentSecurityPolicy`, `xssFilter`, `noSniff`, `referrerPolicy`, etc.

## 10. Data Integrity

- Unique indexes prevent duplicate claims at the DB level
- Version field on `StreakCycle` for optimistic concurrency (can be extended)
- Wallet balances are atomic — `$inc` operations are single-command
