---
name: fix-streak-hooks
description: Fixed React hook ordering issue in StreakScreen component
---
Fixed the "React has detected a change in the order of Hooks called by StreakScreen" error in `frontend/components/streak-screen.tsx`.

**Root cause:** The `useMemo` callback at line 252 was conditionally rendering JSX based on `item.status`. This caused varying numbers and orders of hook calls across renders, violating React's Rules of Hooks.

**Fix:** Separated data computation from JSX rendering:
1. `useMemo` now returns plain objects with `actionLabel`, `actionIcon`, `isDisabled` strings — **no JSX** inside the callback
2. JSX is rendered in the component's return statement based on these simple string values
3. This ensures consistent hook call order on every render

**Key changes:**
- `streak-screen.tsx:252-292`: `useMemo` maps rewards to plain data only
- `streak-screen.tsx:483-496`: JSX renders icons/labels from the plain data
- Dependencies updated to `[data?.rewards, claiming, remaining, data?.streak.currentDay]`
- Cleaned up unused `formatTimer` helper
- Removed unused `claimStreak`/`formatTimer` references