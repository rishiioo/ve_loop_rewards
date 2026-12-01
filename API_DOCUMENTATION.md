# API Documentation

## Base URL

`http://localhost:5000/api` (or `NEXT_PUBLIC_API_URL` from env)

## Authentication

### POST /api/auth/register

Register a new user.

**Request:**

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "StrongPass123"
}
```

**Response:**

```json
{
  "success": true,
  "token": "jwt.token.here",
  "user": {
    "id": "user-id",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

### POST /api/auth/login

Login user.

**Request:**

```json
{
  "email": "john@example.com",
  "password": "StrongPass123"
}
```

**Response:**

```json
{
  "success": true,
  "token": "jwt.token.here",
  "user": {
    "id": "user-id",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

### POST /api/auth/google

Google Sign-In with ID token.

**Request:**

```json
{
  "credential": "eyJhbGciOiJSUzI1NiIs..."
}
```

**Response:**

```json
{
  "success": true,
  "token": "jwt.token.here",
  "user": {
    "id": "user-id",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

**Error Responses:**

| Status | Code                 | Message                          |
| ------ | -------------------- | -------------------------------- |
| 400    | VALIDATION_ERROR     | "Google credential is required." |
| 401    | INVALID_GOOGLE_TOKEN | "Google sign-in failed."         |
| 403    | USER_DISABLED        | "Your account is disabled."      |

### GET /api/auth/me

Get current user info.

**Response:**

```json
{
  "success": true,
  "user": {
    "id": "user-id",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

## Streak API

### GET /api/daily-streak

Get full streak state.

**Response:**

```json
{
  "success": true,
  "data": {
    "serverTime": "2026-01-15T10:30:00.000Z",
    "walletBalance": 120,
    "streak": {
      "currentStreak": 3,
      "currentDay": 4,
      "totalRewards": 7,
      "checkedIn": 3,
      "canClaim": true,
      "nextClaimAt": null,
      "wasReset": false,
      "status": "ACTIVE"
    },
    "nextReward": {
      "day": 4,
      "amount": 1,
      "currency": "INR",
      "title": "Daily Reward",
      "subtitle": "Amazon Gift Card"
    },
    "ultimateReward": {
      "day": 7,
      "amount": 5,
      "currency": "INR",
      "title": "Ultimate Reward",
      "subtitle": "Amazon Gift Card"
    },
    "rewards": [
      {
        "day": 1,
        "status": "CLAIMED",
        "badge": null,
        "isUltimate": false,
        "reward": {
          "amount": 5,
          "currency": "VES",
          "title": "Daily Reward",
          "subtitle": "5 VEs",
          "assetType": "coin"
        }
      },
      {
        "day": 2,
        "status": "CLAIMED",
        "badge": null,
        "isUltimate": false,
        "reward": {
          "amount": 10,
          "currency": "VES",
          "title": "Daily Reward",
          "subtitle": "10 VEs",
          "assetType": "coin"
        }
      },
      {
        "day": 3,
        "status": "CLAIMED",
        "badge": null,
        "isUltimate": false,
        "reward": {
          "amount": 15,
          "currency": "VES",
          "title": "Daily Reward",
          "subtitle": "15 VEs",
          "assetType": "coin"
        }
      },
      {
        "day": 4,
        "status": "TODAY",
        "badge": null,
        "reward": {
          "amount": 1,
          "currency": "INR",
          "title": "Daily Reward",
          "subtitle": "Amazon Gift Card",
          "assetType": "gift"
        }
      },
      {
        "day": 5,
        "status": "LOCKED",
        "badge": "Gift Card",
        "isUltimate": false,
        "reward": {
          "amount": 2,
          "currency": "INR",
          "title": "Daily Reward",
          "subtitle": "Amazon Gift Card",
          "assetType": "gift-card"
        }
      },
      {
        "day": 6,
        "status": "LOCKED",
        "badge": "Coin",
        "isUltimate": false,
        "reward": {
          "amount": 30,
          "currency": "VES",
          "title": "Daily Reward",
          "subtitle": "30 VEs",
          "assetType": "coin"
        }
      },
      {
        "day": 7,
        "status": "LOCKED",
        "badge": "VIP",
        "isUltimate": true,
        "reward": {
          "amount": 5,
          "currency": "INR",
          "title": "Ultimate Reward",
          "subtitle": "Amazon Gift Card",
          "assetType": "crown"
        }
      }
    ]
  }
}
```

### GET /api/daily-streak/status

Lightweight status.

**Response:**

```json
{
  "success": true,
  "data": {
    "serverTime": "2026-01-15T10:30:00.000Z",
    "streak": {
      "currentStreak": 3,
      "currentDay": 4,
      "canClaim": true,
      "nextClaimAt": null,
      "status": "ACTIVE",
      "wasReset": false
    }
  }
}
```

### POST /api/daily-streak/claim

Claim daily reward.

**Request (body optional):**

```json
{
  "day": 1
}
```

**Success Response:**

```json
{
  "success": true,
  "data": {
    // Full state as GET /api/daily-streak
    "serverTime": "...",
    "walletBalance": 125,
    "streak": { ... },
    "nextReward": { ... },
    "ultimateReward": { ... },
    "rewards": [...],
    "claimSummary": {
      "day": 1,
      "reward": "Daily Reward",
      "rewardAmount": 5,
      "rewardCurrency": "VES",
      "transactionId": "txn-abc123",
      "wasReset": false
    }
  }
}
```

**Error Responses:**

| Status | Code                | Message                                                   |
| ------ | ------------------- | --------------------------------------------------------- |
| 401    | UNAUTHENTICATED     | "Please log in to continue."                              |
| 401    | INVALID_CREDENTIALS | "Invalid email or password."                              |
| 409    | ALREADY_CLAIMED     | "This reward has already been claimed."                   |
| 409    | NOT_YET_AVAILABLE   | "Your next reward is not available yet."                  |
| 409    | STREAK_RESET        | "Your streak has been reset. Start again from Day 1."     |
| 409    | INVALID_DAY         | "Cannot claim Day N. Previous day must be claimed first." |
| 422    | VALIDATION_ERROR    | "Invalid request data."                                   |
| 500    | SERVER_ERROR        | "Unable to process your reward. Please try again."        |

### GET /api/daily-streak/history

Get paginated claim history.

**Query Parameters:**

- `page`: number (default: 1)
- `limit`: number (default: 20)

**Response:**

```json
{
  "success": true,
  "data": {
    "claims": [
      {
        "claimId": "claim-id",
        "day": 1,
        "reward": {
          "day": 1,
          "amount": 5,
          "currency": "VES",
          "title": "Daily Reward",
          "subtitle": "5 VEs",
          "assetType": "coin",
          "badge": null,
          "isUltimate": false
        },
        "status": "SUCCESS",
        "claimedAt": "2026-01-15T10:00:00.000Z",
        "transactionId": "txn-abc123",
        "idempotencyKey": null
      }
    ],
    "page": 1,
    "limit": 20,
    "total": 5,
    "pages": 1
  }
}
```

### POST /api/daily-streak/ack-reset

Acknowledge streak reset.

**Response:**

```json
{
  "success": true,
  "data": {
    "resetAcknowledged": true
  }
}
```

## Wallet API

### GET /api/wallet

Get wallet balances.

**Response:**

```json
{
  "success": true,
  "data": {
    "VES": 120,
    "INR": 0
  }
}
```

## Health

### GET /api/health

Check if API is healthy.

**Response:**

```json
{
  "success": true,
  "message": "API is healthy"
}
```

## Google OAuth Setup

To use Google Sign-In, configure the following:

1. **Google Cloud Console**: Create OAuth 2.0 Web application credentials at <https://console.cloud.google.com/>
2. **Authorized JavaScript origins**:
   - `http://localhost:3000` (development)
   - Your production Vercel URL (e.g., `https://ve-loop-rewards.vercel.app`)
3. **No redirect URIs are needed** — this flow uses the ID-token approach instead of the redirect flow
4. **Set environment variables**:
   - `GOOGLE_CLIENT_ID` in the backend (from the OAuth credential's client ID)
   - `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in the frontend (same client ID, prefixed with `NEXT_PUBLIC_`)

## Forgot Password / Reset Password

### POST /api/auth/forgot-password

Send a password reset link.

**Request:**

```json
{
  "email": "user@example.com"
}
```

**Response:**

```json
{
  "success": true,
  "message": "If an account with that email exists, a password reset link has been sent."
}
```

### GET /api/auth/reset-password?token=...

Validate a password reset token.

**Response (valid reset token):**

```json
{
  "success": true,
  "userId": "user-id",
  "message": "Token is valid. Please send a POST with the new password."
}
```

**Response (invalid/expired token):**

```json
{
  "success": false,
  "code": "INVALID_TOKEN",
  "message": "Invalid or expired reset token."
}
```

### POST /api/auth/reset-password

Reset password with a valid token.

**Request:**

```json
{
  "token": "jwt.token.here",
  "newPassword": "NewSecurePass123"
}
```

**Success Response:**

```json
{
  "success": true,
  "message": "Your password has been reset successfully. You can now log in."
}
```

**Error Responses:**

| Status | Code             | Message                                          |
| ------ | ---------------- | ------------------------------------------------ |
| 400    | VALIDATION_ERROR | "Token and new password are required."           |
| 400    | INVALID_TOKEN    | "Invalid or expired reset token."                |
| 400    | VALIDATION_ERROR | "Password must be between 6 and 128 characters." |

## Day States

| State       | Description                                                                                |
| ----------- | ------------------------------------------------------------------------------------------ |
| **LOCKED**  | The day has passed and cannot be claimed.                                                  |
| **CLAIMED** | The day has already been claimed by the user.                                              |
| **TODAY**   | The actionable day — the day the user can currently claim (covers the spec's `AVAILABLE`). |

**Day state logic:**

- A streak starts with all days **LOCKED**.
- After logging in, the first available day becomes **TODAY** (the actionable day).
- If the user claims TODAY, it becomes **CLAIMED**.
- If a day is missed (24h window passed), the streak **resets** (status changes to BROKEN), and a new cycle starts at Day 1.
- A missed streak is represented by `streak.wasReset=true` in the response, and a **BROKEN** cycle in history. The next cycle starts at Day 1.

---

## Relationship Chain (Traceability)

```
StreakClaim → rewardId → StreakReward
         ↓
   transactionId → WalletTransaction → Wallet.balance
```

**Traceability path:**

1. When a claim is made, a `StreakClaim` is created with a `rewardId`
2. `rewardId` links to a `StreakReward` doc containing `amount`, `currency`, `title`, etc.
3. The same claim also creates a `WalletTransaction` with a `transactionId`
4. `WalletTransaction` links to the user's `Wallet` doc via `userId`
5. The `WalletTransaction` records `balanceBefore` and `balanceAfter`, showing the credit impact

This chain ensures full auditability: any claim can be traced from the UI state → claim record → reward config → wallet transaction → current balance.

## Partial Indexes & Concurrency

- **StreakCycle `{ userId: 1, status: 1 }` (sparse):** Only one ACTIVE cycle per user is allowed. The `sparse` modifier means if a user has no cycle doc, they won't match — the app creates one on first claim.
- **StreakClaim `{ userId: 1, cycleId: 1, day: 1 }` (unique):** Enforces one claim per user per day per cycle. The unique index catches race conditions at the DB level.
- **StreakClaim `{ userId: 1, idempotencyKey: 1 }` (sparse):** If a client sends the same `Idempotency-Key` header, the second request will fail at the DB level with a duplicate key error, which is caught and returned as `ALREADY_CLAIMED`.

## Dev Time-Travel Offset

When `NODE_ENV !== 'production'` and `ENABLE_DEV_TIME_TRAVEL=true`:

- `clock.now()` returns `new Date(Date.now() + offsetMs)` where offset is set via `POST /api/dev/time-travel {hours}`
- This offset is stored in process memory and does not persist across process restarts
- The offset is per-process, not per-user — useful for local testing only
- `POST /api/dev/time-reset` clears the offset

When `NODE_ENV !== 'production'` and `ENABLE_DEV_TIME_TRAVEL=false`:

- `clock.now()` returns the real current time
- Dev time-travel is disabled

To test missed-day detection:

1. Claim Day 1: `POST /api/daily-streak/claim` (body `{ day: 1 }`)
2. Advance time by 25 hours: `POST /api/dev/time-travel { "hours": 25 }`
3. Fetch streak: `GET /api/daily-streak` → verify `wasReset: true`, streak reset to Day 1
4. Claim Day 1 (post-reset): should succeed, wallet increases by Day 1 reward again
5. Reset the dev offset: `POST /api/dev/time-reset`
6. Optional: Advance 60 hours to test the full 24h interval + 24h window reset

---

# Authentication

### POST /api/auth/register

Register a new user.

**Request:**

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "StrongPass123"
}
```

**Response:**

```json
{
  "success": true,
  "token": "jwt.token.here",
  "user": {
    "id": "user-id",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

### POST /api/auth/login

Login user.

**Request:**

```json
{
  "email": "john@example.com",
  "password": "StrongPass123"
}
```

**Response:**

```json
{
  "success": true,
  "token": "jwt.token.here",
  "user": {
    "id": "user-id",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

### POST /api/auth/google

Google Sign-In with ID token.

**Request:**

```json
{
  "credential": "eyJhbGciOiJSUzI1NiIs..."
}
```

**Response:**

```json
{
  "success": true,
  "token": "jwt.token.here",
  "user": {
    "id": "user-id",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

**Error Responses:**

| Status | Code                 | Message                          |
| ------ | -------------------- | -------------------------------- |
| 400    | VALIDATION_ERROR     | "Google credential is required." |
| 401    | INVALID_GOOGLE_TOKEN | "Google sign-in failed."         |
| 403    | USER_DISABLED        | "Your account is disabled."      |

### GET /api/auth/me

Get current user info.

**Response:**

```json
{
  "success": true,
  "user": {
    "id": "user-id",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

## Streak API

_(Same as above)_

## Wallet API

_(Same as above)_

## Health

_(Same as above)_

## Google OAuth Setup

_(Same as above)_

## Forgot Password / Reset Password

_(Same as above)_

## Day States

_(Same as above)_

## Relationship Chain (Traceability)

_(Same as above)_

## Partial Indexes & Concurrency

_(Same as above)_

## Dev Time-Travel Offset

_(Same as above)_
