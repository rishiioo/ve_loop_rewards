# Test Results

- **Date:** 2026-12-02
- **Command:** `cd backend && npm run test:report` (`jest --runInBand --forceExit --verbose`)
- **Environment:** Windows, Node.js, Jest with `mongodb-memory-server` (in-memory MongoDB replica set) and `supertest`
- **Result:** 3 of 3 suites passed, **24 of 24 tests passed**

```
Test Suites: 3 passed, 3 total
Tests:       24 passed, 24 total
Snapshots:   0 total
Time:        9.483 s
```

The per-test output below is copied from the run. The HTTP request log lines that Jest prints between suites are omitted for readability.

## tests/security.test.js (10 tests)

```
PASS tests/security.test.js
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
```

## tests/streak.test.js (9 tests)

```
PASS tests/streak.test.js
√ unauthenticated requests get 401 (103 ms)
√ Day 1 claim credits the wallet once and a second claim is rejected (108 ms)
√ client-sent amount/currency are ignored and a wrong day hint is rejected (72 ms)
√ after 25h Day 2 is claimable; parallel claims credit exactly once (125 ms)
√ same Idempotency-Key twice credits only once (145 ms)
√ section: Atomicity — wallet, transaction, and claim created together (94 ms)
√ section: 5 parallel claims -> exactly 1 StreakClaim, 1 WalletTransaction, 1 credit (136 ms)
√ section: Full cycle — Day 1 to Day 7 claims with time-travel, Day 7 completes the cycle (290 ms)
√ section: Missed day (>48h) resets to Day 1 with a STREAK_RESET audit log entry (121 ms)
```

## tests/google-auth.test.js (5 tests)

```
PASS tests/google-auth.test.js
√ new Google user gets created with a wallet and a JWT (33 ms)
√ existing email/password user gets linked by email (74 ms)
√ disabled user gets 403 (70 ms)
√ invalid token gets 401 (3 ms)
√ Google-only user logging in with /login gets 401, not 500 (12 ms)
```

## Review checklist

| Requirement | Verified by | Result |
| --- | --- | --- |
| Unauthenticated requests are rejected on every protected route | security: "No token -> 401" | Passed |
| Tampered, wrong-secret and expired JWTs are rejected | security: "Tampered/expired JWT -> 401" | Passed |
| User isolation (a fake userId in body or query is ignored) | security: "User A cannot see or affect user B" | Passed |
| Rate limiting on claims (429, code `RATE_LIMITED`) | security: "Rate limit" | Passed |
| Input validation and NoSQL injection payloads rejected (400) | security: "Input validation" | Passed |
| Dev time-travel routes are not mounted in production (404) | security: "/api/dev/* returns 404" | Passed |
| CORS blocks unknown origins (403, no CORS header) | security: "CORS blocked origin" | Passed |
| Password reset: same response for existing and unknown emails | security: "forgot-password returns the same response" | Passed |
| Password reset: token works once only | security: "the reset token works once only" | Passed |
| Reset token cannot be used as a login (Bearer) token | security: "a reset token cannot be used as a Bearer token" | Passed |
| Wallet credit, ledger entry and claim created together (no duplicates) | streak: "Atomicity" | Passed |
| Parallel claims create exactly one claim, one transaction and one credit | streak: "5 parallel claims" and "parallel claims credit exactly once" | Passed |
| Idempotency-Key replay credits only once | streak: "same Idempotency-Key twice" | Passed |
| Client-sent amount and currency are ignored | streak: "client-sent amount/currency are ignored" | Passed |
| Full 7-day cycle, Day 7 completes the cycle, next claim starts cycle 2 | streak: "Full cycle" | Passed |
| Missed day (more than 48h) resets to Day 1 with a `STREAK_RESET` audit entry | streak: "Missed day" | Passed |
| Google sign-in: create, link, disabled user, invalid token, Google-only account | google-auth suite | Passed |

## How to reproduce

```bash
cd backend
npm install
npm run test:report
```

The first run downloads a `mongod` binary for `mongodb-memory-server`. Every test registers its own user with a unique email and resets the dev clock, so the tests do not depend on each other.