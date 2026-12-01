# Frontend Integration — Next.js 16 + React 19

## Base API URL

The frontend uses `NEXT_PUBLIC_API_URL` for all backend requests (not `VITE_API_URL`).

- **Development:** `NEXT_PUBLIC_API_URL=http://localhost:5000`
- **Production:** Set to your backend URL without `/api` suffix (e.g. `https://ve-loop-rewards.onrender.com`)

## apiClient.js Behavior

All API calls go through `frontend/services/apiClient.js`. The base URL is computed as:

```js
const BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/api\/?$/, "")
  .replace(/\/$/, "");
```

Every request is constructed as `${BASE}${path}`, so paths should start with `/` (e.g. `/api/daily-streak/claim`).

**Request unwrapping:** The backend returns `{ success, data, code, message }`. The client automatically unwraps this envelope — calling code gets only the `data` payload.

**Error handling:** Responses with `success: false` throw `ApiError` with the `code` and `message` from the backend. Network errors throw `ApiError` with code `"NETWORK_ERROR"`.

## JWT Authentication

- The JWT token is stored in `localStorage` under the key `"veloop_token"` (defined as `TOKEN_KEY` in `apiClient.js`).
- Every authenticated request (except public health checks) includes the `Authorization: Bearer <token>` header.
- The token is retrieved by `getToken()` which reads `localStorage.getItem(TOKEN_KEY)`.
- If `typeof window === "undefined"` (e.g., SSR or test environment), `getToken()` returns `null`.

## Error Codes

Common backend error codes and their meanings:

| Code | Meaning |
| ---- | ------- |
| `UNAUTHENTICATED` | Missing or invalid token — `401` |
| `CORS_BLOCKED` | Origin not allowed — `403` |
| `RATE_LIMITED` | Too many requests — `429` |
| `VALIDATION_ERROR` | Invalid request data — `400` |
| `ALREADY_CLAIMED` | Reward already claimed this cycle — `409` |
| `NOT_YET_AVAILABLE` | Cannot claim yet — waiting for `nextClaimAt` — `409` |
| `INVALID_TOKEN` | Invalid or expired reset token — `400` |
| `DUPLICATE` | Duplicate claim via idempotency key — `409` |

## Environment Variables

| Variable | Description | Example |
| -------- | ----------- | ------- |
| `NEXT_PUBLIC_API_URL` | Base backend URL (no `/api` suffix) | `http://localhost:5000` |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google OAuth client ID (prefixed for Next.js) | `your-google-client-id` |

## Dev Environment

- Set `.env.local` with `NEXT_PUBLIC_API_URL=http://localhost:5000`
- Do NOT set `NEXT_PUBLIC_API_URL` in the backend (Render/Railway) env list
- Requests go directly to the backend URL; no Vercel `/api` rewrite is needed

## Public Endpoints (no auth required)

- `GET /api/health` — API health check

## Auth-Protected Endpoints

All other API endpoints require a valid JWT Bearer token:
- Auth: `register`, `login`, `google`, `me`, `forgot-password`, `reset-password`
- Streak: `daily-streak`, `daily-streak/status`, `daily-streak/claim`, `daily-streak/history`, `daily-streak/ack-reset`
- Wallet: `wallet`