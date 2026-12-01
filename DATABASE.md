# Database Design Documentation

## Collection Schemas

### User

```javascript
{
  name: String (required),
  email: String (unique, lowercase, required),
  passwordHash: String (required),
  role: Enum ['user', 'admin'] (default: 'user'),
  isActive: Boolean (default: true),
  googleId: String,
  createdAt: Date
}
```

**Indexes:** `email` (unique, sparse)

### Wallet

```javascript
{
  userId: ObjectId (ref: User, unique, required),
  balances: {
    VES: Number (default: 0, min: 0),
    INR: Number (default: 0, min: 0)
  },
  updatedAt: Date
}
```

**Indexes:** `userId` (unique)

### StreakConfig

```javascript
{
  totalDays: Number (default: 7),
  claimIntervalHours: Number (default: 24),
  claimWindowHours: Number (default: 24),
  resetPolicy: Enum ['RESET_TO_DAY_1'] (default: 'RESET_TO_DAY_1'),
  cycleCompletionPolicy: Enum ['START_NEW_CYCLE'] (default: 'START_NEW_CYCLE'),
  active: Boolean (default: true),
  createdAt: Date
}
```

**Notes:** Singleton config — only one active doc expected. Upsert on `{} `filter.

### StreakReward

```javascript
{
  day: Number (required, unique),
  rewardType: Enum ['VES', 'GIFT_CARD'] (required),
  currency: Enum ['VES', 'INR'] (required),
  amount: Number (required),
  title: String (required),
  subtitle: String (required),
  assetType: Enum ['coin', 'gift', 'gift-card', 'crown'] (required),
  badge: Enum [null, 'Gift Card', 'Coin', 'VIP'],
  isUltimate: Boolean (default: false),
  active: Boolean (default: true),
  description: String,
  metadata: Mixed,
  createdAt: Date
}
```

**Indexes:** `day` (unique)

### StreakCycle

```javascript
{
  userId: ObjectId (ref: User, required),
  cycleNumber: Number (required),
  status: Enum ['ACTIVE', 'COMPLETED', 'BROKEN'] (default: 'ACTIVE'),
  lastClaimedDay: Number (default: 0),
  lastClaimedAt: Date,
  nextClaimAt: Date,
  claimWindowEndsAt: Date,
  startedAt: Date (default: Date.now),
  endedAt: Date,
  resetNoticePending: Boolean (default: false),
  version: Number (default: 0)
}
```

**Indexes:**

- `{ userId: 1, status: 1 }` (unique, partial, name: `one_active_cycle_per_user`) — ensures one ACTIVE cycle per user.
- `{ userId: 1, cycleNumber: -1 }`

### StreakClaim

```javascript
{
  userId: ObjectId (ref: User, required),
  cycleId: ObjectId (ref: StreakCycle, required),
  day: Number (required),
  rewardId: ObjectId (ref: StreakReward, required),
  rewardSnapshot: {
    rewardType: Enum ['VES', 'GIFT_CARD'] (required),
    currency: Enum ['VES', 'INR'] (required),
    amount: Number (required)
  },
  status: Enum ['SUCCESS'] (default: 'SUCCESS'),
  claimedAt: Date (default: Date.now),
  transactionId: String,
  idempotencyKey: String
}
```

**Indexes:**

- `{ userId: 1, cycleId: 1, day: 1 }` (unique) — prevents duplicate claims same day
- `{ userId: 1, idempotencyKey: 1 }` (unique, sparse) — idempotent claim protection

### WalletTransaction

```javascript
{
  transactionId: String (required, unique),
  userId: ObjectId (ref: User, required),
  currency: Enum ['VES', 'INR'] (required),
  type: Enum ['CREDIT', 'DEBIT'] (required),
  amount: Number (required),
  rewardType: Enum ['VES', 'GIFT_CARD'],
  description: String,
  metadata: Mixed,
  source: Enum ['DAILY_STREAK', 'PURCHASE', 'ADJUSTMENT', 'REFUND'] (required),
  streakDay: Number,
  referenceId: String (e.g. "STREAK-ABC12DEF"),
  balanceBefore: Number (required),
  balanceAfter: Number (required),
  status: Enum ['PENDING', 'COMPLETED', 'FAILED'] (default: 'COMPLETED'),
  createdAt: Date (default: Date.now)
}
```

**Indexes:** `transactionId` (unique)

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

- **StreakCycle `{ userId: 1, status: 1 }` (sparse, name: `one_active_cycle_per_user`):** Only one ACTIVE cycle per user is allowed. The `sparse` modifier means if a user has no cycle doc, they won't match — the app creates one on first claim.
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
