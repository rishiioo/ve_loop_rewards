# Test Results

Paste the output of `npm run test:report` here

## Scenarios Checklist

- [ ] Unauthenticated 401
- [ ] User isolation (A cannot affect B)
- [ ] Rate limit returns 429 with code RATE_LIMITED
- [ ] Input validation: bad email, short password, missing fields, NoSQL injection → 400
- [ ] Duplicate-claim protection (same idempotency key, second claim no credit)
- [ ] Parallel claims: exactly one succeeds, one credit only
- [ ] Missed-day reset: >48h → STREAK_RESET audit log entry
- [ ] Day 7 cycle completion → next cycle starts at Day 1
- [ ] Password-reset token rules: same response for existing/non-existing emails, token works once only, cannot be used as Bearer token