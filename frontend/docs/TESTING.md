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

## Test Scenarios

### 1. Normal Claim Day 1

**Goal:** First claim increases wallet by config amount and creates linked transaction.

**Steps:**

1. Register/login as demo user
2. `GET /api/daily-streak` → verify `walletBalance: 120`, `currentDay: 1`, `canClaim: true`
3. `POST /api/daily-streak/claim` → body `{ day: 1 }` (or no body, server derives day 1)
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
