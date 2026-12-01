---
name: project-review-2026-12-01
description: Review of VELoop Rewards Daily Streak System - findings and actions
metadata:
  type: feedback
---

## Review Summary

The VELoop Rewards Daily Streak System has a solid backend implementation with complete streak logic, wallet integration, and security model. However, several items from the code review need attention.

### ✅ What's Working Well

- **Backend streak logic**: Fully implemented with proper cycle management, missed-day detection, concurrency safety via Mongoose partial unique index, and atomic wallet credits
- **Test coverage**: 6/6 streak integration tests pass, covering normal claims, duplicate rejection, timer enforcement, time advance, reset triggers, idempotency keys, and concurrent claims
- **Security model**: JWT authentication with user isolation, rate limiting, input validation, helmet/CORS, and no secret leakage
- **Atomic transactions**: MongoDB transactions with proper session management, idempotency key protection, and audit logging
- **Clock management**: Server-side clock via `utils/clock.js`, dev time-travel routes for testing, browser clock isolation

### ⚠️ Issues Identified

1. **Frontend framework inconsistency**: README states "Next.js 16 + React 19", but `FRONTEND_INTEGRATION.md` references `VITE_API_URL` (Vite variable). The frontend package.json uses Next.js 16.4.6, but the env variable naming suggests Vite. **Need clarification**: is this Next.js or Vite?

2. **No live deployment**: No deployed backend API or frontend link available for evaluation. The review requires:
   - GitHub repository URL
   - Live frontend link
   - Deployed backend API
   - Actual test results

3. **Deployment configuration**: README references `NEXT_PUBLIC_API_URL` for frontend but backend uses `VITE_API_URL` pattern. Need to verify alignment.

4. **Password-reset documentation**: Testing docs mention password-reset functionality but the actual implementation needs verification.

### 📊 Test Results

```
Test Suites: 1 passed, 1 failed (google-auth - MongoMemoryServer env issue)
Tests: 6 passed, 5 failed (google-auth - infrastructure, not streak-related)
```

All 6 streak tests pass, confirming:
- Day 1 claim credits wallet once, second claim rejected (409)
- Client-sent amount/currency ignored (DB is source of truth)
- Timer enforcement: claim before nextClaimAt rejected
- Time advance enables next day claim
- 60h advance triggers streak reset to Day 1
- Concurrent claims: exactly one succeeds
- Idempotency key: same key returns original response, no second credit

### 🎯 Required Actions

1. **Clarify frontend framework**: Either update README to correctly describe Next.js 16 + React 19, or update integration docs to match actual Vite setup if that's what's being used.

2. **Provide deployment artifacts**: GitHub repo URL, deployed endpoints, and test results.

3. **Verify password-reset flow**: Ensure the implementation matches the documentation claims.

4. **Update deployment configs**: Ensure `NEXT_PUBLIC_API_URL` and API base URL alignment between backend and frontend.

---