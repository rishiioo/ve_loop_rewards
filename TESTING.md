# Testing Documentation

## Test Setup

Run all tests with:
```bash
npm test
```

Tests use `mongodb-memory-server` (replica set) and `supertest` for HTTP integration tests.

Environment setup for tests:
- `NODE_ENV=test`
- `MONGO_URI` — set automatically by test setup (mongodb-memory-server)
- `JWT_SECRET=test-secret`
- `ENABLE_DEV_TIME_TRAVEL=true`
- `GOOGLE_CLIENT_ID=test-client-id.apps.googleusercontent.com`

## Test Descriptions

### 1. Unauthenticated requests get 401
- GET /api/daily-streak without auth → 401

### 2. Day 1 claim credits the wallet once and a second claim is rejected
- Claim Day 1 → wallet increases by reward amount (5 VES)
- Second claim same day → 409 NOT_YET_AVAILABLE

### 3. Client-sent amount/currency are ignored and a wrong day hint is rejected
- Send `{ day: 5 }` when current day is 1 → 409 INVALID_DAY
- Wallet only increased by the DB reward amount (not by client-sent amount/currency)

### 4. After 25h Day 2 is claimable; parallel claims credit exactly once
- Advance time by 25 hours via `POST /api/dev/time-travel { "hours": 25 }`
- Three parallel claims → only one succeeds (the others get 409 NOT_YET_AVAILABLE)
- Wallet balance: 15 VES (3 × 5 VES)

### 5. Same Idempotency-Key twice credits only once
- Send `{}` with `Idempotency-Key: key-1` twice → both return 200
- Second response has `idempotent: true`
- Wallet balance: 30 VES (only 3 credits total, second was idempotent replay)

### 6. Missing a day resets the streak to Day 1
- Advance time by 60 hours via `POST /api/dev/time-travel { "hours": 60 }`
- Fetch streak → `wasReset: true`, `currentDay: 1`, `currentStreak: 0`

### 7. Claiming while locked (409 NOT_YET_AVAILABLE)
- Claim Day 1 → wallet increases
- Try to claim again immediately → 409 NOT_YET_AVAILABLE (nextClaimAt is in the future)

### 8. Fake userId in body is ignored (credits only the JWT user)
- Register a second user
- Claim as first user, then try to claim with second user's ID in body
- Wallet should only be credited for the JWT-authenticated user

### 9. Refresh state (two GETs return the same claimed/locked state)
- GET /api/daily-streak → verify state
- GET /api/daily-streak again → same state (no unexpected changes)

### 10. Reset-password token cannot be used as Bearer login token
- Get a reset-password token via forgot-password
- Try to use it as Bearer token on GET /api/auth/me → 400 INVALID_TOKEN (protect middleware rejects purpose claim)
- A normal login JWT works fine on /api/auth/me

### 11. Normal login JWT cannot be used on POST /reset-password
- Login as a user to get a normal JWT
- Try to use that JWT token on POST /api/auth/reset-password → should be rejected (the protect middleware will reject tokens with purpose claim, and normal login tokens don't have purpose but the reset logic validates purpose === 'reset-password')

### 12. Google auth tests
- New Google user gets created with a wallet and a JWT
- Existing email/password user gets linked by Google
- Disabled user gets 403 USER_DISABLED
- Invalid token gets 401 INVALID_GOOGLE_TOKEN
- Google-only user logging in with /login gets 401 INVALID_CREDENTIALS (not 500)

### 13. Audit event tests
- DUPLICATE_CLAIM events exist in AuditLog on idempotent replay or double claim
- INVALID_CLAIM events exist in AuditLog on wrong day / day exceeds total / reward not found