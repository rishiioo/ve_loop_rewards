# Frontend Integration Guide

## Base URL

All API calls should use `NEXT_PUBLIC_API_URL` from your environment variables.

Default: `http://localhost:5000/api`

Set in `.env`:

```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

## Attaching the Bearer Token

Attach the JWT token to API requests. The `apiClient` wrapper handles this automatically when `auth: true` (default).

```tsx
import { request } from "@/services/apiClient";

// auth: true (default) - token is attached automatically
const res = await request("/api/daily-streak");
// auth: false - no token attached (e.g., auth public endpoints)
const res = await request("/api/auth/forgot-password", { auth: false });
```

## Calling the Streak Endpoints

### 1. On component mount — fetch streak state

```tsx
import useSWR from "swr";
import { useAuth } from "@/auth-provider";

export function useStreak() {
  const { session } = useAuth();

  // Redirect to login if no session
  const { data, error, isLoading, mutate } = useSWR(
    session ? "/api/daily-streak" : null,
    async () => {
      const res = await fetch("/api/daily-streak", {
        headers: { Authorization: `Bearer ${session.user.token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch streak");
      return res.json();
    },
    { revalidateOnFocus: false },
  );

  return { data, error, isLoading, mutate };
}
```

### 2. On "Claim Now" button click

```tsx
async function handleClaim() {
  setClaiming(true);
  try {
    const res = await fetch("/api/daily-streak/claim", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.user.token}`,
      },
    });
    const json = await res.json();

    if (res.status === 401) {
      navigate("/login", { replace: true });
      return;
    }

    if (res.status === 409) {
      const err = json;
      if (err.code === "ALREADY_CLAIMED") {
        setFriendlyError("This reward has already been claimed. Refreshing…");
      } else if (err.code === "NOT_YET_AVAILABLE") {
        setFriendlyError(
          "Your next reward is not available yet. Please check back soon.",
        );
      } else if (err.code === "STREAK_RESET") {
        setFriendlyError("Your streak has been reset. Start again from Day 1.");
      } else {
        setFriendlyError(
          err.message || "We couldn't claim that reward right now.",
        );
      }
      await mutate(); // refetch state
      return;
    }

    if (!res.ok) throw new Error("Failed to claim reward");

    // On success, refetch the full streak state
    await mutate();
    setClaiming(false);
  } catch (err) {
    setFriendlyError(err instanceof Error ? err.message : "Unexpected error");
    setClaiming(false);
  }
}
```

### 3. Status endpoint when countdown reaches zero

```tsx
const { data: statusData } = useSWR(
  "/api/daily-streak/status",
  async () => {
    const res = await fetch("/api/daily-streak/status", {
      headers: { Authorization: `Bearer ${session.user.token}` },
    });
    if (!res.ok) throw new Error("Failed to fetch status");
    return res.json();
  },
  { revalidateOnFocus: false },
);
```

### 4. Mapping error codes to UI variants

| Error Code          | UI Variant               | Message                                               |
| ------------------- | ------------------------ | ----------------------------------------------------- |
| `ALREADY_CLAIMED`   | `claimedAction` / banner | "This reward has already been claimed."               |
| `NOT_YET_AVAILABLE` | `lockedAction`           | "Your next reward is not available yet."              |
| `STREAK_RESET`      | `resetBanner`            | "Your streak has been reset. Start again from Day 1." |
| `UNAUTHENTICATED`   | redirect to login        | "Please log in to continue."                          |

### 5. History endpoint

```tsx
const { data } = useSWR(
  "/api/daily-streak/history?page=1&limit=20",
  async () => {
    const res = await fetch("/api/daily-streak/history?page=1&limit=20", {
      headers: { Authorization: `Bearer ${session.user.token}` },
    });
    if (!res.ok) throw new Error("Failed to fetch history");
    return res.json();
  },
  { revalidateOnFocus: false },
);
```

### 6. Wallet endpoint

```tsx
const { data: walletData } = useSWR(
  "/api/wallet",
  async () => {
    const res = await fetch("/api/wallet", {
      headers: { Authorization: `Bearer ${session.user.token}` },
    });
    if (!res.ok) throw new Error("Failed to fetch wallet");
    return res.json();
  },
  { revalidateOnFocus: false },
);
```

## Summary of Environment Variables

Set these in your frontend `.env` file:

```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_GOOGLE_CLIENT_ID=test-client-id.apps.googleusercontent.com
```

The backend expects the following environment variables in `.env`:

```
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/veloop-rewards
JWT_SECRET=your-jwt-secret-key-change-in-production
JWT_EXPIRES_IN=1d
FRONTEND_URL=http://localhost:3000
DEFAULT_START_BALANCE=0
ENABLE_DEV_TIME_TRAVEL=false
```

## Dev Time-Travel Testing

When `NODE_ENV !== 'production'` AND `ENABLE_DEV_TIME_TRAVEL=true`, the following dev routes are available (protected by JWT):

- `POST /api/dev/time-travel { hours }` — advances the server clock by the specified hours (for testing missed-day detection)
- `POST /api/dev/time-reset` — clears the dev offset, returning the clock to real time

To test missed-day detection:

1. Claim Day 1: `POST /api/daily-streak/claim` (body `{ day: 1 }`)
2. Advance time by 25 hours: `POST /api/dev/time-travel { "hours": 25 }`
3. Fetch streak: `GET /api/daily-streak` → verify `wasReset: true`, streak reset to Day 1
4. Claim Day 1 (post-reset): should succeed, wallet increases by Day 1 reward again
5. Reset the dev offset: `POST /api/dev/time-reset`
6. Optional: Advance 60 hours to test the full 24h interval + 24h window reset
