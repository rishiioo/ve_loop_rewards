# Testing Documentation

Latest automated results: [TEST_RESULTS.md](TEST_RESULTS.md)

## Test Setup

### Prerequisites

- Node.js >= 18
- `npm install` in both `backend/` and `frontend/`
- For manual testing: a MongoDB replica set (Atlas works) and the seeded demo user

### Automated Tests

- Runner: `jest` (configured in `backend/package.json`)
- Database: `mongodb-memory-server` in replica set mode (required for transactions)
- HTTP tests: `supertest`
- Every test registers its own user with a unique email and resets the dev clock, so tests are independent

```bash
cd backend
npm test                 # run all suites
npm run test:report      # verbose output, one line per test
```

The first run downloads a `mongod` binary.

### Test Suites

| File | Covers |
| --- | --- |
| `tests/streak.test.js` | Claims, wallet credit, atomicity, parallel claims, idempotency, 7-day cycle, missed-day reset |
| `tests/security.test.js` | 401 on protected routes, JWT tampering/expiry, user isolation, rate limiting, input validation, dev routes in production, CORS, password reset |
| `tests/google-auth.test.js` | Google sign-in: new user, linking, disabled user, invalid token, Google-only accounts |

## Manual Test Scenarios

The scenarios below can be run by hand with the Postman collection in `postman/`. Scenarios that need time travel require `NODE_ENV=development` and `ENABLE_DEV_TIME_TRAVEL=true` in `backend/.env`.

Reward amounts: Day 1 = 5 VES, Day 2 = 10 VES, Day 3 = 15 VES, Day 4 = 1 INR gift card, Day 5 = 2 INR gift card, Day 6 = 30 VES, Day 7 = 5 INR gift card.

Timing rules: a day unlocks 24 hours after the previous claim and stays claimable for a further 24 hours. Waiting more than 48 hours in total resets the streak to Day 1.

### 1. Normal claim, Day 1

**Goal:** the first claim increases the wallet by the configured amount and creates a linked transaction.

1. Log in as the demo user (`demo@veloop.test`, wallet starts at 120 VES).
2. `GET /api/daily-streak` shows `currentDay: 1` and `canClaim: true`.
3. `POST /api/daily-streak/claim` with body `{ "day": 1 }` (or no body; the server derives the day).
4. The response has `success: true` and `walletBalance: 125`.
5. A `StreakClaim` and a `WalletTransaction` (`amount: 5`, `currency: "VES"`, `balanceBefore: 120`, `balanceAfter: 125`) exist.

**Automated by:** "Day 1 claim credits the wallet once..." and "Atomicity".

### 2. Second claim rejected

**Goal:** no double credit.

1. Right after the Day 1 claim, call `POST /api/daily-streak/claim` again.
2. The response is `409` with `code: "NOT_YET_AVAILABLE"`.
3. The wallet balance is unchanged and no second `WalletTransaction` exists.

**Automated by:** "Day 1 claim credits the wallet once and a second claim is rejected".

### 3. Claim before the timer is rejected

**Goal:** the 24-hour cooldown is enforced.

1. After the Day 1 claim, immediately claim again with `{ "day": 2 }`.
2. The response is `409` (`NOT_YET_AVAILABLE`, or `INVALID_DAY` for a wrong day hint).
3. The wallet balance is unchanged.

**Automated by:** "client-sent amount/currency are ignored and a wrong day hint is rejected".

### 4. Day 2 after advancing time

**Goal:** after the cooldown, the next day is claimable.

1. After the Day 1 claim, send `POST /api/dev/time-travel` with `{ "hours": 25 }`.
2. `POST /api/daily-streak/claim` with `{ "day": 2 }`.
3. The wallet increases by 10 VES (balance 135 for the demo user), and a `StreakClaim` and `WalletTransaction` exist for Day 2.

**Automated by:** "after 25h Day 2 is claimable; parallel claims credit exactly once".

### 5. Missed day resets the streak

**Goal:** missing the claim window resets the streak to Day 1.

1. Claim Day 1.
2. Send `POST /api/dev/time-travel` with `{ "hours": 60 }` and do not claim.
3. `GET /api/daily-streak` shows `wasReset: true`, `currentDay: 1`, `currentStreak: 0`.
4. An `AuditLog` entry with `event: "STREAK_RESET"` exists.
5. Claim Day 1 again; a new cycle starts and the wallet is credited 5 VES.

Note: 25 hours is **not** a missed day. It is exactly when Day 2 becomes claimable. A reset needs more than 48 hours.

**Automated by:** "Missed day (>48h) resets to Day 1 with a STREAK_RESET audit log entry".

### 6. Fake reward, amount or currency is ignored

**Goal:** the database is the source of truth.

1. `POST /api/daily-streak/claim` with `{ "day": 1, "amount": 9999, "currency": "VES", "rewardType": "GIFT_CARD" }`.
2. The wallet increases by 5 VES, not 9999, and `WalletTransaction.amount` is 5.

**Automated by:** "client-sent amount/currency are ignored...".

### 7. Simultaneous claims: exactly one succeeds

**Goal:** concurrency safety.

1. Send several `POST /api/daily-streak/claim` requests in parallel.
2. Exactly one returns `200` with a credit; the others return `409`.
3. Exactly one `StreakClaim` and one `WalletTransaction` exist, and the wallet increased once.

**Automated by:** "5 parallel claims -> exactly 1 StreakClaim, 1 WalletTransaction, 1 credit".

### 8. Same Idempotency-Key twice

**Goal:** a repeated request does not credit twice.

1. Claim with header `Idempotency-Key: test-key-123`.
2. Send the same claim again with the same header.
3. The second response is `200` with `idempotent: true` and the wallet is credited only once.

**Automated by:** "same Idempotency-Key twice credits only once".

### 9. Full 7-day cycle

**Goal:** Day 7 completes the cycle and the next claim starts a new one.

1. Claim Day 1, then for each next day send a `time-travel` of `{ "hours": 25 }` once and claim (never advance more than 47 hours in one step).
2. After the Day 7 claim, cycle 1 has `status: "COMPLETED"` in the database.
3. Advance 25 hours and claim again: cycle 2 starts at Day 1.

VES after each claim for a fresh user: 5, 15, 30, 30, 30, 60, 60 (Days 4, 5 and 7 pay INR gift cards).

**Automated by:** "Full cycle - Day 1 to Day 7 claims with time-travel...".

### 10. Unauthenticated requests

1. Call `GET /api/daily-streak`, `POST /api/daily-streak/claim` and `GET /api/wallet` without a token.
2. Each returns `401` with `code: "UNAUTHENTICATED"`.

**Automated by:** "No token -> 401 on every /api/daily-streak/* and /api/wallet route".

### 11. User isolation

1. Register users A and B.
2. As A, claim with B's id in the body and query string.
3. A's wallet is credited, B's wallet and streak are unchanged.

**Automated by:** "User A cannot see or affect user B's streak/wallet".

### 12. Refresh and re-login return the same state

1. Note `currentStreak`, `currentDay` and the wallet balance.
2. Log in again with the same credentials.
3. The state is identical.

### 13. Changing the client clock has no effect

1. Note `nextClaimAt` and `serverTime`.
2. Change the browser or system clock.
3. Claims are still rejected until the server's `nextClaimAt`; only server time counts.

### 14. Rewards come from the database

1. `GET /api/daily-streak` and note Day 2 (10 VES).
2. In MongoDB: `db.streakrewards.updateOne({ day: 2 }, { $set: { amount: 25 } })`.
3. `GET /api/daily-streak` now shows 25 for Day 2, with no code change or restart.

### 15. Password reset

1. `POST /api/auth/forgot-password` returns the same message for existing and unknown emails.
2. `POST /api/auth/reset-password` with a valid token and a new password succeeds once.
3. Using the same token again returns `400 INVALID_TOKEN`.
4. A reset token cannot be used as a Bearer token (`400 INVALID_TOKEN`).

**Automated by:** the three "Password reset" tests in `tests/security.test.js`.

## Missed-Day Time-Travel Procedure

1. Seed the database and log in as the demo user.
2. Claim Day 1: `POST /api/daily-streak/claim` with `{ "day": 1 }`.
3. Advance the server clock by more than 48 hours: `POST /api/dev/time-travel` with `{ "hours": 60 }`.
4. `GET /api/daily-streak` shows `wasReset: true` and the streak back at Day 1.
5. Check that an `AuditLog` entry `STREAK_RESET` (reason "Missed day detected") was written.
6. Claim Day 1 again; it succeeds and starts a new cycle.
7. Restore real time: `POST /api/dev/time-reset`.

**Note:** these dev routes are only mounted when `NODE_ENV` is not `production` and `ENABLE_DEV_TIME_TRAVEL=true`. They return `404` in production (covered by an automated test).