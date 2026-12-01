# API Documentation

## Base URL

`http://localhost:5000` (or `NEXT_PUBLIC_API_URL` from env, without `/api` suffix)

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

### POST /api/auth/forgot-password

Request password reset link.

**Request (body):**

```json
{
  "email": "john@example.com"
}
```

**Response:**

```json
{
  "success": true,
  "message":
    "If an account with that email exists, a password reset link has been sent."
}
```

**Behavior:** Returns the same response for existing and non-existing emails (no enumeration).

### GET /api/auth/reset-password

Verify reset token.

**Query Parameters:**

- `token`: the password-reset token

**Response:**

- **Valid token:** `200` with `{ success: true, userId: "...", message: "Token is valid. Please send a POST with the new password." }`
- **Missing token:** `400` with `{ success: false, code: "MISSING_TOKEN", message: "Password‑reset token is required." }`
- **Invalid/expired token:** `400` with `{ success: false, code: "INVALID_TOKEN", message: "Invalid or expired reset token." }`

### POST /api/auth/reset-password

Set new password.

**Request (body):**

```json
{
  "token": "...",
  "newPassword": "NewStrongPass123"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Your password has been reset successfully. You can now log in."
}
```

**Error Responses:**

| Status | Code                | Message                                                   |
| ------ | ------------------- | --------------------------------------------------------- |
| 400    | VALIDATION_ERROR    | "Token and new password are required."                    |
| 400    | INVALID_TOKEN     | "Invalid or expired reset token."                        |
| 400    | VALIDATION_ERROR    | "Password must be between 6 and 128 characters."         |

**Behavior:** The reset token can only be used once. After successful reset, the token is invalidated.

## Streak API

### GET /api/daily-streak

Get full streak state.

**Response:** See the "Day States" table below for status values.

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

**Idempotency-Key header:** Optional. A fresh Idempotency-Key per user click makes accidental retries safe. If the same key is used, the second request returns the original response with no second credit.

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
| 409    | ALREADY_CLAIMED     | "This reward has already been claimed."                   |
| 409    | NOT_YET_AVAILABLE   | "Your next reward is not available yet."                  |
| 409    | STREAK_RESET        | "Your streak has been reset. Start again from Day 1."     |
| 409    | INVALID_DAY         | "Cannot claim Day N. Previous day must be claimed first." |
| 422    | VALIDATION_ERROR    | "Invalid request data."                                   |
| 429    | RATE_LIMITED        | "Too many claim attempts. Please slow down."              |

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

## Dev-only (NODE_ENV !== production + ENABLE_DEV_TIME_TRAVEL=true)

### POST /api/dev/time-travel { hours }

Advance clock offset — for testing missed-day detection only.

### POST /api/dev/time-reset

Clear clock offset.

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

### Day States

| Status | Meaning |
| ------ | ------- |
| `ACTIVE` | Streak is active, can claim current day |
| `TODAY` | Current day's reward is available for claiming |
| `CLAIMED` | Reward has already been claimed this cycle |
| `LOCKED` | Reward is not yet available (cooldown in progress) |
| `MISSED` | Day was missed (no claim within window) |
| `CYCLE_COMPLETED` | Day 7 completed, new cycle starts |

## Password-Reset Flow

The password-reset flow consists of two endpoints:

1. **Forgot password:** `POST /api/auth/forgot-password` — sends a reset link to the email if the account exists. Returns the same response regardless of whether the email exists (to prevent email enumeration).

2. **Reset password:** 
   - `GET /api/auth/reset-password?token=...` — verifies the token is valid and has purpose `reset-password`. Returns `userId` if valid.
   - `POST /api/auth/reset-password` — body `{ token, newPassword }`. Hashes and saves the new password. The token is invalidated after single use.

The reset token **cannot** be used as a Bearer token for login or other authenticated routes.

## Idempotency-Key Header on /claim

The `POST /api/daily-streak/claim` endpoint accepts an optional `Idempotency-Key` header. Key behaviors:

- A fresh key per click makes accidental retries safe
- The same key on a second request returns the original response with no second credit
- If no key is provided, the server generates one from `userId + Date.now()` or the `Idempotency-Key` body field
- Protection is enforced at the database level via a unique sparse index on `{ userId: 1, idempotencyKey: 1 }`