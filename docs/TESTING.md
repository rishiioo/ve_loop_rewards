# Testing Documentation

## Test Setup

### Prerequisites

- Node.js >= 18
- MongoDB (local or Atlas)
- `npm install` in both `backend/` and `frontend/`

### Test Runner

- `jest` (configured in `backend/package.json`)
- Uses `mongodb-memory-server` in replica set mode (required for transactions)
- Uses `supertest` for HTTP integration tests

### Running Tests

```bash
cd backend
npm test
# or
npm test -- --verbose
```
Microsoft Windows [Version 10.0.26300.10075]
(c) Microsoft Corporation. All rights reserved.

D:\ve_loop_rewards\backend>npm run test:report

> veloop-rewards-backend@1.0.0 test:report
> jest --runInBand --forceExit --verbose

GET /api/daily-streak 401 1.172 ms - 81
GET /api/daily-streak/status 401 0.247 ms - 81
POST /api/daily-streak/claim 401 0.263 ms - 81
GET /api/daily-streak/history 401 0.163 ms - 81
POST /api/daily-streak/ack-reset 401 0.167 ms - 81
GET /api/wallet 401 0.182 ms - 81
POST /api/auth/register 201 71.485 ms - 317
POST /api/daily-streak/claim 401 0.315 ms - 67
GET /api/wallet 401 0.276 ms - 67
GET /api/daily-streak 401 0.231 ms - 67
POST /api/daily-streak/claim 401 0.796 ms - 67
GET /api/wallet 401 0.426 ms - 67
GET /api/daily-streak 401 0.336 ms - 67
POST /api/daily-streak/claim 401 0.394 ms - 67
GET /api/wallet 401 0.506 ms - 67
GET /api/daily-streak 401 0.870 ms - 67
POST /api/auth/register 201 61.963 ms - 315
POST /api/auth/register 201 60.468 ms - 315
POST /api/daily-streak/claim?userId=6b0facb0f50ba07986f4f9d8 200 28.790 ms - 1854
GET /api/wallet?userId=6b0facb0f50ba07986f4f9d8 200 2.763 ms - 41
GET /api/wallet 200 2.550 ms - 41
GET /api/daily-streak 200 9.652 ms - 1686
POST /api/auth/register 201 60.295 ms - 323
POST /api/daily-streak/claim 429 21.744 ms - 94
POST /api/daily-streak/claim 429 22.186 ms - 94
POST /api/daily-streak/claim 429 22.379 ms - 94
POST /api/daily-streak/claim 429 43.153 ms - 94
POST /api/daily-streak/claim 429 43.382 ms - 94
POST /api/daily-streak/claim 409 196.277 ms - 95
POST /api/daily-streak/claim 409 195.327 ms - 95
POST /api/daily-streak/claim 409 213.457 ms - 95
POST /api/daily-streak/claim 409 222.865 ms - 95
POST /api/daily-streak/claim 409 231.144 ms - 95
POST /api/daily-streak/claim 409 229.583 ms - 95
POST /api/daily-streak/claim 200 232.310 ms - 1854
POST /api/daily-streak/claim 409 241.813 ms - 95
POST /api/daily-streak/claim 409 232.126 ms - 95
POST /api/daily-streak/claim 409 250.885 ms - 95
POST /api/daily-streak/claim 409 243.705 ms - 95
POST /api/daily-streak/claim 409 241.824 ms - 95
POST /api/daily-streak/claim 409 249.552 ms - 95
POST /api/daily-streak/claim 409 255.700 ms - 95
POST /api/daily-streak/claim 409 261.149 ms - 95
POST /api/daily-streak/claim 409 267.300 ms - 95
POST /api/daily-streak/claim 409 258.220 ms - 95
POST /api/daily-streak/claim 409 263.623 ms - 95
POST /api/daily-streak/claim 409 274.439 ms - 95
POST /api/daily-streak/claim 409 265.720 ms - 95
POST /api/auth/register 400 0.720 ms - 138
POST /api/auth/register 400 0.819 ms - 177
POST /api/auth/register 400 0.354 ms - 299
POST /api/auth/register 400 0.325 ms - 127
POST /api/auth/login 400 0.305 ms - 138
POST /api/auth/register 201 61.403 ms - 323
  console.log
    [DEV/FALLBACK] Password reset link for resetuser17961893612156awc0g@veloop.test: https://ve-loop-rewards.onrender.com/reset-password?token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZiMGZhY2IxZjUwYmEwNzk4NmY0ZmJhMiIsInB1cnBvc2UiOiJyZXNldC1wYXNzd29yZCIsInB2IjoiZmJmN2U4NGJjMGFjNGVlZCIsImlhdCI6MTc5NjE4OTM2MSwiZXhwIjoxNzk2MTkyOTYxfQ.t8Fb1qhCK77OMOymrSo5oTWpYldfQx8ZnI0UYs-4URE

      at log (src/routes/auth.js:262:15)

POST /api/auth/forgot-password 200 16.478 ms - 103
POST /api/auth/forgot-password 200 1.210 ms - 103
POST /api/auth/register 201 61.345 ms - 323
POST /api/auth/forgot-password 200 1.745 ms - 103
GET /api/auth/reset-password?token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZiMGZhY2IxZjUwYmEwNzk4NmY0ZmJhYiIsInB1cnBvc2UiOiJyZXNldC1wYXNzd29yZCIsInB2IjoiMTlmY2ZkNTU3ZmYwOGExNSIsImlhdCI6MTc5NjE4OTM2MSwiZXhwIjoxNzk2MTkyOTYxfQ.61spM5AnDdyKddNYuplzZ0AtgvDOm7su-n3jI0orGMo 200 1.675 ms - 122
POST /api/auth/reset-password 200 58.600 ms - 91
POST /api/auth/reset-password 400 1.432 ms - 84
POST /api/auth/login 200 57.876 ms - 323
POST /api/auth/login 401 55.027 ms - 85
POST /api/auth/register 201 59.763 ms - 321
POST /api/auth/forgot-password 200 1.505 ms - 103
GET /api/wallet 400 0.293 ms - 98
GET /api/health 200 0.120 ms - 43
 PASS  tests/security.test.js
  √ section: No token -> 401 on every /api/daily-streak/* and /api/wallet route (42 ms)
  √ section: Tampered/expired JWT -> 401 on every /api/daily-streak/* and /api/wallet route (131 ms)
  √ section: User A cannot see or affect user B's streak/wallet (fake userId in body or query is ignored) (184 ms)
  √ section: Rate limit: exceeding the claim limiter returns 429 with code RATE_LIMITED (358 ms)
  √ section: Input validation: bad email, short password, missing fields, and NoSQL injection payloads are rejected with 400 (16 ms)
  √ section: /api/dev/* returns 404 when NODE_ENV=production (120 ms)
  √ section: Password reset: forgot-password returns the same response for existing and non-existing emails (87 ms)
  √ section: Password reset: the reset token works once only (257 ms)
  √ section: Password reset: a reset token cannot be used as a Bearer token (69 ms)
  √ section: CORS blocked origin returns 403 and no Access-Control-Allow-Origin header (9 ms)

POST /api/auth/register 201 73.010 ms - 325
GET /api/daily-streak 401 0.188 ms - 81
POST /api/auth/register 201 60.239 ms - 324
GET /api/daily-streak 200 9.465 ms - 1686
POST /api/daily-streak/claim 200 20.319 ms - 1854
POST /api/daily-streak/claim 409 7.207 ms - 95
POST /api/auth/register 201 59.884 ms - 325
POST /api/daily-streak/claim 409 7.256 ms - 98
POST /api/auth/register 201 59.101 ms - 324
POST /api/daily-streak/claim 200 18.749 ms - 1854
POST /api/dev/time-travel 200 1.585 ms - 182
POST /api/daily-streak/claim 409 26.450 ms - 95
POST /api/daily-streak/claim 409 26.366 ms - 95
POST /api/daily-streak/claim 200 30.470 ms - 1858
GET /api/wallet 200 2.190 ms - 42
POST /api/auth/register 201 58.898 ms - 325
POST /api/daily-streak/claim 200 19.029 ms - 1854
POST /api/dev/time-travel 200 1.512 ms - 182
POST /api/daily-streak/claim 200 15.987 ms - 1858
POST /api/dev/time-travel 200 1.425 ms - 182
POST /api/daily-streak/claim 200 16.950 ms - 1868
POST /api/daily-streak/claim 200 8.245 ms - 1822
GET /api/wallet 200 2.101 ms - 42
POST /api/auth/register 201 59.520 ms - 325
GET /api/wallet 200 2.082 ms - 41
POST /api/daily-streak/claim 200 19.192 ms - 1854
GET /api/wallet 200 2.507 ms - 41
POST /api/auth/register 201 61.142 ms - 325
POST /api/daily-streak/claim 409 52.013 ms - 95
POST /api/daily-streak/claim 409 52.089 ms - 95
POST /api/daily-streak/claim 409 52.220 ms - 95
POST /api/daily-streak/claim 409 52.080 ms - 95
POST /api/daily-streak/claim 200 59.275 ms - 1854
GET /api/wallet 200 2.094 ms - 41
POST /api/auth/register 201 61.185 ms - 325
POST /api/daily-streak/claim 200 19.276 ms - 1854
GET /api/wallet 200 3.131 ms - 41
POST /api/dev/time-travel 200 1.405 ms - 182
POST /api/daily-streak/claim 200 15.901 ms - 1858
GET /api/wallet 200 2.265 ms - 42
POST /api/dev/time-travel 200 1.361 ms - 182
POST /api/daily-streak/claim 200 20.185 ms - 1868
GET /api/wallet 200 2.107 ms - 42
POST /api/dev/time-travel 200 1.149 ms - 182
POST /api/daily-streak/claim 200 16.638 ms - 1873
GET /api/wallet 200 2.885 ms - 42
POST /api/dev/time-travel 200 1.420 ms - 183
POST /api/daily-streak/claim 200 16.902 ms - 1860
GET /api/wallet 200 2.002 ms - 42
POST /api/dev/time-travel 200 1.544 ms - 183
POST /api/daily-streak/claim 200 17.024 ms - 1875
GET /api/wallet 200 2.209 ms - 42
POST /api/dev/time-travel 200 1.451 ms - 183
POST /api/daily-streak/claim 200 20.040 ms - 1856
GET /api/wallet 200 2.622 ms - 42
POST /api/dev/time-travel 200 1.178 ms - 183
POST /api/daily-streak/claim 200 18.878 ms - 1856
POST /api/auth/register 201 59.416 ms - 325
POST /api/daily-streak/claim 200 17.772 ms - 1854
POST /api/dev/time-travel 200 2.173 ms - 182
GET /api/daily-streak 200 8.214 ms - 1685
POST /api/daily-streak/claim 200 18.303 ms - 1856
 PASS  tests/streak.test.js
  √ unauthenticated requests get 401 (103 ms)
  √ Day 1 claim credits the wallet once and a second claim is rejected (108 ms)
  √ client-sent amount/currency are ignored and a wrong day hint is rejected (72 ms)
  √ after 25h Day 2 is claimable; parallel claims credit exactly once (125 ms)
  √ same Idempotency-Key twice credits only once (145 ms)
  √ section: Atomicity — wallet, transaction, and claim created together (94 ms)
  √ section: 5 parallel claims -> exactly 1 StreakClaim, 1 WalletTransaction, 1 credit (136 ms)
  √ section: Full cycle — Day 1 to Day 7 claims with time-travel, Day 7 completes the cycle (290 ms)
  √ section: Missed day (>48h) resets to Day 1 with a STREAK_RESET audit log entry (121 ms)

POST /api/auth/google 200 12.530 ms - 326
GET /api/wallet 200 3.258 ms - 41
POST /api/auth/register 201 62.795 ms - 321
POST /api/auth/google 200 4.497 ms - 321
POST /api/auth/register 201 60.572 ms - 321
POST /api/auth/google 403 2.715 ms - 78
POST /api/auth/google 401 0.173 ms - 82
POST /api/auth/google 200 4.363 ms - 331
POST /api/auth/login 401 1.564 ms - 85
 PASS  tests/google-auth.test.js
  √ new Google user gets created with a wallet and a JWT (33 ms)
  √ existing email/password user gets linked by email (74 ms)
  √ disabled user gets 403 (70 ms)
  √ invalid token gets 401 (3 ms)
  √ Google-only user logging in with /login gets 401, not 500 (12 ms)

Test Suites: 3 passed, 3 total
Tests:       24 passed, 24 total
Snapshots:   0 total
Time:        9.483 s, estimated 11 s
Ran all test suites.
## Test Scenarios

### 1. Normal Claim Day 1

**Goal:** First claim increases wallet by config amount and creates linked transaction.

**Steps:**

1. Register/login as demo user
2. `GET /api/daily-streak` → verify `walletBalance: 120`, `currentDay: 1`, `canClaim: true`
3. `POST `/api/daily-streak/claim → body `{ day: 1 }` (or no body, server derives day 1)
4. Verify response: `success: true`, `walletBalance: 125` (120 + 5 VES)
5. Verify `StreakClaim` doc created with `rewardId` linking to Day 1 reward
6. Verify `WalletTransaction` created with `referenceId`, `transactionId`, `amount: 5`, `currency: "VES"`
7. Verify `balanceBefore: 120`, `balanceAfter: 125`

**Expected Result:** Wallet increased by config amount, transaction links claim → tx → balance.

### 2. Second Claim Same Day Rejected

**Goal:** No double credit; second request gets friendly error.

**Steps:**

1. After successful Day 1 claim above
2. `POST /api/daily-streak/claim` → body `{ day: 1 }` again
3. Verify response: 409 with `{ success: false, code: "ALREADY_CLAIMED", message: "This reward has already been claimed." }`
4. Verify wallet balance unchanged (still 125)
5. Verify no second `WalletTransaction` was created

**Expected Result:** Second claim rejected, no double credit.

### 3. Claim Before nextClaimAt Rejected

**Goal:** Timer enforces 24h cooldown.

**Steps:**

1. After Day 1 claim (which sets `nextClaimAt` to ~24h later)
2. Immediately `POST /api/daily-streak/claim` → body `{ day: 2 }` or `{ day: 1 }`
3. Verify response: 409 with `{ success: false, code: "NOT_YET_AVAILABLE", message: "Your next reward is not available yet." }`
4. Verify wallet balance unchanged

**Expected Result:** Claim rejected by timer, no credit.

### 4. Claim After Advancing Time Succeeds (Day 2)

**Goal:** After time advances, Day 2 becomes claimable.

**Steps:**

1. After Day 1 claim, note `nextClaimAt` from the response
2. Use dev time-travel: `POST /api/dev/time-travel { "hours": 25 }` (or wait 25h real time)
3. `POST /api/daily-streak/claim` → body `{ day: 2 }`
4. Verify: wallet increased by Day 2 reward (10 VES), new `currentDay: 2`, `canClaim: false` until next interval
5. Verify `StreakClaim` and `WalletTransaction` created for Day 2

**Expected Result:** Time advance enables next day claim.

### 5. Claim After Advancing 60h Triggers Reset

**Goal:** Missed-day detection resets streak to Day 1.

**Steps:**

1. After Day 1 claim, advance time by 60h: `POST /api/dev/time-travel { "hours": 60 }`
2. `GET /api/daily-streak` → verify `wasReset: true`, streak reset to Day 1
3. `POST /api/daily-streak/claim` → claim Day 1 (now TODAY after reset)
4. Verify: `walletBalance` increased by Day 1 reward again, new cycle started
5. Verify `AuditLog` has `STREAK_RESET` event

**Expected Result:** 60h advance triggers reset → Day 1 becomes claimable again.

### 6. Fake Reward/Amount/Currency Ignored

**Goal:** Client-sent fields are stripped; DB values are used.

**Steps:**

1. `POST /api/daily-streak/claim` → body `{ day: 1, amount: 9999, currency: "VES", rewardType: "GIFT_CARD" }`
2. Server ignores client-sent amount/currency/rewardType
3. Verify reward comes from `StreakReward` DB config (Day 1: 5 VES coin)
4. Verify wallet increased by 5 VES, not 9999
5. Verify `WalletTransaction.amount: 5`

**Expected Result:** DB is source of truth; client payload ignored.

### 7. Two Simultaneous Claims — Exactly One Success

**Goal:** Concurrency safety — exactly one succeeds, one credit only.

**Steps:**

1. Start two parallel `POST /api/daily-streak/claim` requests for Day 1
2. Both should complete quickly (within a few seconds)
3. Verify: exactly one returns `success: true` with credit
4. Verify: exactly one `WalletTransaction` created (balance increased by one credit only)
5. Verify: the other returns 409 `ALREADY_CLAIMED` or similar friendly error
6. Verify: no double credit in wallet

**Expected Result:** DB unique index ensures exactly one success; other request fails gracefully.

### 8. Same Idempotency-Key Twice → One Credit, Same Response

**Goal:** Idempotent key returns original response on repeat.

**Steps:**

1. First claim: `POST /api/daily-streak/claim` → header `Idempotency-Key: test-key-123`, body `{ day: 1 }`
2. Verify success, wallet +5 VES
3. Second claim: same header `Idempotency-Key: test-key-123`
4. Verify: returns 200 with `idempotent: true` and **no second credit**
5. Verify wallet still 125 (not 130)

**Expected Result:** Same key = no second credit, same response.

### 9. Missed Day Resets to Day 1 with STREAK_RESET Audit

**Goal:** Lazy missed-day detection on GET/claim.

**Steps:**

1. After Day 1 claim, advance time by > claimWindowHours (e.g., 25h or 60h)
2. `GET /api/daily-streak` → verify `wasReset: true` in response
3. Verify `AuditLog` has `STREAK_RESET` event with `reason: "Missed day detected"`
4. `POST /api/daily-streak/claim` → claim Day 1 (reset state)
5. Verify new cycle started, `currentStreak: 0`, `currentDay: 1`, `canClaim: true`

**Expected Result:** Lazy detection resets streak; `wasReset` true until ack.

### 10. Day 7 Completion Cycle Behavior

**Goal:** After day 7, cycle completes; next claim starts new cycle.

**Steps:**

1. Claim days 1 through 7 (sequential, each waiting for nextClaimAt)
2. After Day 7 claim: verify `status: "CYCLE_COMPLETED"` in response
3. `GET /api/daily-streak` → verify `streak.status: "CYCLE_COMPLETED"`
4. Attempt claim immediately after nextClaimAt window opens
5. Verify: starts fresh cycle #2 at Day 1, or if window passed, fresh cycle #2
6. Verify `currentStreak` resets tracking appropriately

**Expected Result:** Cycle completion reflected in response; new cycle starts.

### 11. Unauthenticated 401

**Goal:** Missing/invalid token returns 401.

**Steps:**

1. `GET /api/daily-streak` — no auth header
2. Verify: 401 `{ success: false, code: "UNAUTHENTICATED", message: "Please log in to continue." }`
3. Same for `POST /api/daily-streak/claim`
4. Same for `GET /api/wallet`

**Expected Result:** All protected routes return 401 without token.

### 12. User A Cannot Affect User B

**Goal:** JWT-based isolation prevents cross-user access.

**Steps:**

1. User A logs in, gets token A
2. User B logs in, gets token B
3. User A calls `GET /api/daily-streak` with token B's JWT (or just user B's ID somehow)
4. Verify: User A only sees their own data; User B's data not exposed
5. Verify wallet balances are separate

**Expected Result:** Strict user isolation; each user only sees their own data.

### 13. Refresh/Re-login Returns Identical State

**Goal:** Session renewal doesn't lose state.

**Steps:**

1. Get streak state, note `currentStreak`, `currentDay`, `walletBalance`
2. Refresh token (login again with same credentials)
3. Get streak state again
4. Verify: identical state (same `currentDay`, same wallet balance, same streak)

**Expected Result:** State persists across session refresh.

### 14. Changing Client Clock Has No Effect

**Goal:** Server clock only; browser/dev tools clock change ignored.

**Steps:**

1. Get streak state, note `nextClaimAt` and `serverTime`
2. In browser DevTools, change system clock backward by 1 hour
3. Attempt claim before `nextClaimAt` would have expired
4. Verify: still rejected with `NOT_YET_AVAILABLE` (server time hasn't changed)
5. Change clock forward — claim may become available when server's `nextClaimAt` is reached, but not before

**Expected Result:** Client clock changes have no effect; server time is authoritative.

### 15. Rewards Come from DB (change Day 2 amount → API reflects it)

**Goal:** No hardcoded 7; changing DB reflects in API without code change.

**Steps:**

1. `GET /api/daily-streak` → note Day 2 reward: amount 10, currency VES
2. In MongoDB: `db.streakreward.updateOne({ day: 2 }, { $set: { amount: 25 } })`
3. `GET /api/daily-streak` → verify Day 2 now shows amount 25
4. No code change, no restart needed (config loaded from DB on each request)

**Expected Result:** DB is source of truth for rewards.

## Missed-Day Time-Travel Procedure

To test the missed-day reset:

1. **Seed the database** and log in as the demo user
2. **Claim Day 1:** `POST /api/daily-streak/claim` (body `{ day: 1 }`)
3. **Advance time by 25 hours:** `POST /api/dev/time-travel { "hours": 25 }`
   - This sets a dev-only offset in the clock helper
4. **Claim Day 1 again:** The missed-day detection should trigger
   - Response: `wasReset: true`, streak reset to Day 1
   - `AuditLog` entry: `STREAK_RESET` with `reason: "Missed day detected"`
5. **Claim Day 1 (post-reset):** Should succeed, wallet increases by Day 1 reward again
6. **Reset the dev offset:** `POST /api/dev/time-reset`
   - Server clock returns to real time
7. **Optional: Advance 60 hours** to test the full 24h interval + 24h window reset

**Note:** These dev routes are ONLY mounted when `NODE_ENV !== 'production'` AND `ENABLE_DEV_TIME_TRAVEL=true`. They must not be available in production.