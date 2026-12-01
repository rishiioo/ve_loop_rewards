# Frontend Integration Guide

## Base URL

All API calls should use `NEXT_PUBLIC_API_URL` from your environment variables.

Default: `http://localhost:5000/api`

Set in `.env`:

````
NEXT_PUBLIC_API_URL=http://localhost:5000/api

All API calls should use `NEXT_PUBLIC_API_URL` from your environment variables.

Default: `http://localhost:5000/api`

Set in `.env`:
## Attaching the Bearer Token
## Calling the Streak Endpoints

### 1. On component mount — fetch streak state
```tsx
import useSWR from 'swr'
import { useAuth } from './auth-provider'

export function useStreak() {
  const { session } = useAuth()

  // Redirect to login if no session
### 2. On \"Claim Now\" button click
```tsx
async function handleClaim() {
  setClaiming(true)
  try {
    const res = await fetch('/api/daily-streak/claim', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.user.token}`,
      },
### 3. Status endpoint when countdown reaches zero
```tsx
const { data: statusData } = useSWR(
  '/api/daily-streak/status',
  async () => {
    const res = await fetch('/api/daily-streak/status', {
      headers: { Authorization: `Bearer ${session.user.token}` }
    })
    if (!res.ok) throw new Error('Failed to fetch status')
    return res.json()
  },
### 4. Mapping error codes to UI variants

| Error Code | UI Variant | Message |
|---|---|---|
| `ALREADY_CLAIMED` | `claimedAction` / banner | "This reward has already been claimed." |
| `NOT_YET_AVAILABLE` | `lockedAction` | "Your next reward is not available yet." |
| `STREAK_RESET` | `resetBanner` | "Your streak has been reset. Start again from Day 1." |
| `UNAUTHENTICATED` | redirect to login | "Please log in to continue." |
````

{ revalidateOnFocus: false }
)

### 5. History endpoint

````tsx
const { data } = useSWR(
  '/api/daily-streak/history?page=1&limit=20',
  async () => {
    const res = await fetch('/api/daily-streak/history?page=1&limit=20', {
      headers: { Authorization: `Bearer ${session.user.token}` }
    })
    if (!res.ok) throw new Error('Failed to fetch history')
    return res.json()
  },
### 6. Wallet endpoint
```tsx
const { data: walletData } = useSWR(
  '/api/wallet',
  async () => {
    const res = await fetch('/api/wallet', {
      headers: { Authorization: `Bearer ${session.user.token}` }
    })
    if (!res.ok) throw new Error('Failed to fetch wallet')
    return res.json()
  },
  { revalidateOnFocus: false }
## Summary of Manual Diff (copy-paste ready)

In your existing `main.tsx` or wherever the `StreakScreen` is rendered, ensure:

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
````

1. **Auth provider wraps the app** — the `AppRouter` already uses `useAuth` from `./auth-provider`
2. **SWR key uses `/api/daily-streak`** — not the hardcoded `streak-data.ts` import
3. **Claim handler calls `/api/daily-streak/claim`** with Bearer token (see `handleClaim` above)
4. **After successful claim, mutate/refetch** so the UI updates with the new state
5. **Use `/api/daily-streak/status`** when the countdown hits zero to get fresh `nextClaimAt`
6. **`NEXT_PUBLIC_API_URL`** must be set in your frontend `.env`

The `StreakData` type from `streak-screen.tsx` line 12 must match the backend response fields exactly:

- `serverTime: string`
- `walletBalance: number`
- `streak: { currentStreak, currentDay, checkedIn, totalRewards, status, nextClaimAt, wasReset }`
- `nextReward: { day, amount, currency, title }`
- `ultimateReward: { day, amount, currency, title, subtitle }`
- `rewards: RewardItem[]` where each has `day`, `status`, `badge`, `isUltimate`, `reward: { amount, currency, title, subtitle, assetType }`

If there are type mismatches, adjust the backend response fields to match the frontend type definitions exactly.

## Backend Configuration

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

```
)
```

```
  { revalidateOnFocus: false }
)
```

```

```

```
    })

    if (res.status === 401) {
      navigate('/login', { replace: true })
      return
    }

    if (res.status === 409) {
      const err = await res.json()
      if (err.code === 'ALREADY_CLAIMED') {
        setFriendlyError('This reward has already been claimed. Refreshing…')
      } else if (err.code === 'NOT_YET_AVAILABLE') {
        setFriendlyError('Your next reward is not available yet. Please check back soon.')
      } else if (err.code === 'STREAK_RESET') {
        setFriendlyError('Your streak has been reset. Start again from Day 1.')
      } else {
        setFriendlyError(err.message || \"We couldn't claim that reward right now.\")
      }
      await mutate() // refetch state
      return
    }

    if (!res.ok) throw new Error('Failed to claim reward')

    // On success, refetch the full streak state
    await mutate()
    setClaiming(false)
  } catch (err) {
    setFriendlyError(err instanceof Error ? err.message : 'Unexpected error')
    setClaiming(false)
  }
}
```

```
  useEffect(() => {
    if (!session) navigate('/login', { replace: true })
  }, [session, navigate])

  const { data, error, isLoading, mutate } = useSWR(
    session ? '/api/daily-streak' : null,
    async () => {
      const res = await fetch('/api/daily-streak', {
        headers: { Authorization: `Bearer ${session.user.token}` }
      })
      if (!res.ok) throw new Error('Failed to fetch streak')
      return res.json()
    },
    { revalidateOnFocus: false }
  )

  return { data, error, isLoading, mutate }
}
```

The frontend uses SWR for data fetching. The auth context provides a `token` state.

Attach the token to every request via an interceptor:

```tsx
// In services/apiClient.ts (new file you can create)
import useAuth from "./auth-provider";

const { token } = useAuth();

// Create axios instance or fetch wrapper with auth header
if (token) {
  apiClient.defaults.headers.common["Authorization"] = `Bearer ${token}`;
}
```

Or manually in each SWR mutate call:

```tsx
await mutate(yourFn(), {
  onError: (err) => {
    if (err.status === 401) navigate("/login", { replace: true });
  },
});
```

NEXT_PUBLIC_API_URL=http://localhost:5000/api

# Frontend Integration Guide
