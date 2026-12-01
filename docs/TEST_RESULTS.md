# Test Results

Paste output of `npm run test:report` here

## Test Scenarios Checklist

- [ ] No token -> 401 on every /api/daily-streak/* and /api/wallet route
- [ ] Tampered/expired JWT -> 401
- [ ] User A cannot see or affect user B's streak/wallet
- [ ] Rate limit: 429 with code RATE_LIMITED
- [ ] Input validation: bad email, short password, missing fields, NoSQL injection -> 400
- [ ] /api/dev/* returns 404 when NODE_ENV=production
- [ ] Password reset: forgot-password same response for existing/non-existing emails
- [ ] Password reset: token works once only
- [ ] Password reset: token cannot be used as Bearer token

## Atomicity + 7-day Cycle Tests Checklist

- [ ] Wallet credit, WalletTransaction ledger entry and StreakClaim created together; if any step throws, nothing is persisted
- [ ] 5 parallel claims -> exactly 1 StreakClaim, 1 WalletTransaction, 1 credit
- [ ] Full cycle: Day 1 to Day 7 claims with time-travel, Day 7 completes the cycle, next claim starts Cycle #2 at Day 1
- [ ] Missed day (>48h) resets to Day 1 with a STREAK_RESET audit log entry