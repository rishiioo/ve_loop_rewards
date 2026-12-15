const mongoose = require("mongoose");
const clock = require("../utils/clock");
const User = require("../models/User");
const StreakConfig = require("../models/StreakConfig");
const StreakCycle = require("../models/StreakCycle");
const StreakReward = require("../models/StreakReward");
const StreakClaim = require("../models/StreakClaim");
const { getOrCreateWallet, credit } = require("./wallet.service");
const { newId } = require("./transaction.service");
const { log } = require("./audit.service");
const { STREAK_CONFIG } = require("../config/defaults");

const HOUR_MS = 60 * 60 * 1000;

function httpError(statusCode, code, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

async function getConfig(session) {
  const config = await StreakConfig.findOne({ active: true })
    .session(session || null)
    .lean();
  return config || STREAK_CONFIG;
}

/**
 * Make sure the user has exactly one ACTIVE cycle and apply the lazy missed-day reset.
 *
 *  - no cycle at all             -> create cycle #1
 *  - last cycle COMPLETED        -> start next cycle (Day 1 only claimable once the 24h interval passed)
 *  - ACTIVE cycle, window missed -> mark BROKEN, start a new cycle, resetNoticePending = true
 *
 * Safe to call concurrently: the partial unique index guarantees one ACTIVE cycle per user,
 * and a lost race simply re-reads the winner's cycle.
 */
async function resolveCycle(userId, now, session) {
  const opts = session ? { session } : undefined;
  let cycle = await StreakCycle.findOne({ userId, status: "ACTIVE" }).session(
    session || null,
  );

  if (cycle) {
    const windowMissed =
      cycle.lastClaimedAt &&
      cycle.claimWindowEndsAt &&
      now > cycle.claimWindowEndsAt;
    if (!windowMissed) return { cycle, wasReset: false };

    // Streak broken — only the request that flips ACTIVE -> BROKEN creates the new cycle
    const res = await StreakCycle.updateOne(
      { _id: cycle._id, status: "ACTIVE" },
      { status: "BROKEN", endedAt: now, resetNoticePending: true },
      opts,
    );
    if (res.modifiedCount === 1) {
      const [fresh] = await StreakCycle.create(
        [
          {
            userId,
            cycleNumber: (cycle.cycleNumber || 0) + 1,
            status: "ACTIVE",
            lastClaimedDay: 0,
            resetNoticePending: true,
            startedAt: now,
          },
        ],
        opts,
      );
      await log("STREAK_RESET", userId, {
        reason: "Missed day detected",
        brokenCycleId: cycle._id,
        resetAt: now,
      });
      return { cycle: fresh, wasReset: true };
    }
    cycle = await StreakCycle.findOne({ userId, status: "ACTIVE" }).session(
      session || null,
    );
    return { cycle, wasReset: Boolean(cycle && cycle.resetNoticePending) };
  }

  // No ACTIVE cycle: either brand-new user, or the previous cycle was COMPLETED
  const last = await StreakCycle.findOne({ userId })
    .sort({ cycleNumber: -1 })
    .session(session || null)
    .lean();
  try {
    const completed = last && last.status === "COMPLETED";
    const [fresh] = await StreakCycle.create(
      [
        {
          userId,
          cycleNumber: last ? last.cycleNumber + 1 : 1,
          status: "ACTIVE",
          lastClaimedDay: 0,
          startedAt: now,
          // after a completed cycle, Day 1 of the next one respects the normal 24h interval
          nextClaimAt: completed ? last.nextClaimAt : undefined,
          claimWindowEndsAt: completed ? last.claimWindowEndsAt : undefined,
        },
      ],
      opts,
    );
    return { cycle: fresh, wasReset: false };
  } catch (error) {
    // lost the race against a concurrent request — use the cycle it created
    if (error.code === 11000 && !session) {
      cycle = await StreakCycle.findOne({ userId, status: "ACTIVE" });
      if (cycle) return { cycle, wasReset: Boolean(cycle.resetNoticePending) };
    }
    throw error;
  }
}

function canClaimNow(cycle, now) {
  return !cycle.nextClaimAt || now >= cycle.nextClaimAt;
}

function toRewardView(r) {
  return {
    day: r.day,
    amount: r.amount,
    currency: r.currency,
    title: r.title,
    subtitle: r.subtitle,
    assetType: r.assetType,
  };
}

/**
 * Get the full streak state for a user (shape matches the frontend StreakData type).
 * Used by GET /api/daily-streak
 */
exports.getStreakState = async (userId) => {
  const user = await User.findById(userId).lean();
  if (!user) return null;

  const now = clock.now();
  const config = await getConfig();
  const rewardsConfig = await StreakReward.find({ active: true })
    .sort({ day: 1 })
    .lean();

  const { cycle, wasReset } = await resolveCycle(userId, now);

  const totalDays = config.totalDays;
  const lastClaimedDay = cycle.lastClaimedDay || 0;
  const currentDay = Math.min(lastClaimedDay + 1, totalDays);
  const canClaim = canClaimNow(cycle, now);

  const rewards = [];
  let totalEarnedVES = 0;
  for (let day = 1; day <= totalDays; day++) {
    const r = rewardsConfig.find((x) => x.day === day);
    if (!r) continue;
    let status = "LOCKED";
    if (day <= lastClaimedDay) status = "CLAIMED";
    else if (day === currentDay && canClaim) status = "TODAY";
    // Add to total only if claimed/today AND paid in VES (gift cards pay INR, not VEs)
    if ((status === "CLAIMED" || status === "TODAY") && r.currency === "VES") {
      totalEarnedVES += r.amount;
    }
    rewards.push({
      day,
      status,
      badge: r.badge || null,
      isUltimate: Boolean(r.isUltimate),
      reward: {
        amount: r.amount,
        currency: r.currency,
        title: r.title,
        subtitle: r.subtitle,
        assetType: r.assetType,
      },
    });
  }

  const nextRewardDoc = rewardsConfig.find((x) => x.day === currentDay);
  const ultimateDoc =
    rewardsConfig.find((x) => x.isUltimate) ||
    rewardsConfig.find((x) => x.day === totalDays);
  const wallet = await getOrCreateWallet(userId);

  return {
    serverTime: now.toISOString(),
    walletBalance: wallet.balances.VES,
    wallet: { VES: wallet.balances.VES, INR: wallet.balances.INR },
    streak: {
      currentStreak: lastClaimedDay,
      currentDay,
      checkedIn: lastClaimedDay,
      totalRewards: totalEarnedVES,
      canClaim,
      // null means "claimable now"
      nextClaimAt:
        canClaim || !cycle.nextClaimAt ? null : cycle.nextClaimAt.toISOString(),
      wasReset: wasReset || Boolean(cycle.resetNoticePending),
      status: cycle.status,
    },
    nextReward: nextRewardDoc ? toRewardView(nextRewardDoc) : null,
    ultimateReward: ultimateDoc ? toRewardView(ultimateDoc) : null,
    rewards,
  };
};

/**
 * Lightweight status for GET /api/daily-streak/status
 */
exports.getStatus = async (userId) => {
  const now = clock.now();
  const config = await getConfig();
  const { cycle, wasReset } = await resolveCycle(userId, now);
  const canClaim = canClaimNow(cycle, now);
  return {
    serverTime: now.toISOString(),
    streak: {
      currentStreak: cycle.lastClaimedDay || 0,
      currentDay: Math.min((cycle.lastClaimedDay || 0) + 1, config.totalDays),
      canClaim,
      nextClaimAt:
        canClaim || !cycle.nextClaimAt ? null : cycle.nextClaimAt.toISOString(),
      status: cycle.status,
      wasReset: wasReset || Boolean(cycle.resetNoticePending),
    },
  };
};

/**
 * Calculate the current claimable day (kept for backwards compatibility).
 */
exports.calculateCurrentDay = async (userId) => {
  const status = await exports.getStatus(userId);
  return {
    currentDay: status.streak.currentDay,
    canClaim: status.streak.canClaim,
    nextClaimAt: status.streak.nextClaimAt,
    wasReset: status.streak.wasReset,
  };
};

/**
 * Check eligibility for claiming `day` (read-only helper, the claim transaction re-checks everything).
 */
exports.checkEligibility = async (userId, day) => {
  const now = clock.now();
  const config = await getConfig();
  const { cycle } = await resolveCycle(userId, now);

  const expectedDay = (cycle.lastClaimedDay || 0) + 1;
  if (day !== expectedDay) {
    return {
      eligible: false,
      reason: "INVALID_DAY",
      message: `Cannot claim Day ${day}. Day ${expectedDay} must be claimed next.`,
    };
  }
  if (cycle.status !== "ACTIVE") {
    return {
      eligible: false,
      reason: "CYCLE_NOT_ACTIVE",
      message: `Current cycle is ${cycle.status}`,
    };
  }
  if (!canClaimNow(cycle, now)) {
    return {
      eligible: false,
      reason: "NOT_YET_AVAILABLE",
      message: "Your next reward is not available yet.",
    };
  }
  if (day > config.totalDays) {
    return {
      eligible: false,
      reason: "DAY_EXCEEDS_TOTAL",
      message: `Day ${day} exceeds total days ${config.totalDays}`,
    };
  }
  const reward = await StreakReward.findOne({ day, active: true }).lean();
  if (!reward) {
    return {
      eligible: false,
      reason: "REWARD_NOT_FOUND",
      message: `No reward configured for Day ${day}`,
    };
  }
  return { eligible: true };
};

/**
 * Claim a reward — the full transaction (POST /api/daily-streak/claim).
 *
 * The server always derives the day (lastClaimedDay + 1). A client-sent `day` is only a hint:
 * if it differs, the request is rejected with 409 INVALID_DAY (or STREAK_RESET if the streak
 * has just been reset because a day was missed).
 */
exports.claimReward = async (userId, clientDay, opts = {}) => {
  const {
    ip = "0.0.0.0",
    userAgent = "",
    requestId = `${userId}-${Date.now()}`,
    idempotencyKey,
  } = opts;

  // Audit the request OUTSIDE the transaction so it survives rollbacks
  await log("STREAK_CLAIM_REQUEST", userId, {
    requestedDay: clientDay,
    ip,
    userAgent,
    requestId,
    idempotencyKey,
  });

  // Idempotent replay: same key => no second credit, same (current) state
  if (idempotencyKey) {
    const existing = await StreakClaim.findOne({
      userId,
      idempotencyKey,
    }).lean();
    if (existing) {
      await log("DUPLICATE_CLAIM", userId, {
        code: "ALREADY_CLAIMED",
        requestedDay: clientDay,
        reason: "idempotent replay",
      });
      const state = await exports.getStreakState(userId);
      state.idempotent = true;
      state.claimSummary = {
        day: existing.day,
        transactionId: existing.transactionId,
        idempotent: true,
      };
      return state;
    }
  }

  const session = await mongoose.startSession();
  let summary = null;

  try {
    await session.withTransaction(async () => {
      summary = null;
      const now = clock.now();
      const config = await getConfig(session);

      // (b) lazy missed-day check (may reset)
      const { cycle, wasReset } = await resolveCycle(userId, now, session);

      // (c) server-derived day
      const effectiveDay = (cycle.lastClaimedDay || 0) + 1;

      if (clientDay != null && Number(clientDay) !== effectiveDay) {
        if (wasReset) {
          // keep the reset (commit) but tell the client the streak restarted
          await log("STREAK_CLAIM_REJECTED", userId, {
            code: "STREAK_RESET",
            requestedDay: clientDay,
          });
          summary = {
            rejected: httpError(
              409,
              "STREAK_RESET",
              "Your streak has been reset. Start again from Day 1.",
            ),
          };
          return;
        }
        await log("INVALID_CLAIM", userId, {
          code: "INVALID_DAY",
          requestedDay: clientDay,
        });
        throw httpError(
          409,
          "INVALID_DAY",
          `Cannot claim Day ${clientDay}. Day ${effectiveDay} must be claimed next.`,
        );
      }

      // (d) validations
      if (effectiveDay > config.totalDays) {
        await log("INVALID_CLAIM", userId, {
          code: "DAY_EXCEEDS_TOTAL",
          requestedDay: clientDay,
        });
        throw httpError(
          409,
          "DAY_EXCEEDS_TOTAL",
          "All days of this cycle are already claimed.",
        );
      }
      if (!canClaimNow(cycle, now)) {
        await log("INVALID_CLAIM", userId, {
          code: "NOT_YET_AVAILABLE",
          requestedDay: clientDay,
        });
        throw httpError(
          409,
          "NOT_YET_AVAILABLE",
          "Your next reward is not available yet.",
        );
      }

      const reward = await StreakReward.findOne({
        day: effectiveDay,
        active: true,
      })
        .session(session)
        .lean();
      if (!reward) {
        await log("INVALID_CLAIM", userId, {
          code: "REWARD_NOT_FOUND",
          requestedDay: clientDay,
        });
        throw httpError(
          409,
          "REWARD_NOT_FOUND",
          `No reward configured for Day ${effectiveDay}`,
        );
      }

      // (e) ATOMIC GUARD on the cycle — only one concurrent request can move lastClaimedDay forward
      const nextClaimAt = new Date(
        now.getTime() + config.claimIntervalHours * HOUR_MS,
      );
      const update = {
        lastClaimedDay: effectiveDay,
        lastClaimedAt: now,
        nextClaimAt,
        claimWindowEndsAt: new Date(
          nextClaimAt.getTime() + config.claimWindowHours * HOUR_MS,
        ),
        resetNoticePending: false,
        $inc: { version: 1 },
      };
      if (effectiveDay === config.totalDays) {
        update.status = "COMPLETED";
        update.endedAt = now;
      }

      const updatedCycle = await StreakCycle.findOneAndUpdate(
        {
          _id: cycle._id,
          userId,
          status: "ACTIVE",
          lastClaimedDay: effectiveDay - 1,
        },
        update,
        { new: true, session },
      );
      if (!updatedCycle) {
        await log("DUPLICATE_CLAIM", userId, {
          code: "ALREADY_CLAIMED",
          requestedDay: clientDay,
        });
        throw httpError(
          409,
          "ALREADY_CLAIMED",
          "This reward has already been claimed.",
        );
      }

      // (f) StreakClaim FIRST — its unique indexes (user+cycle+day, user+idempotencyKey) stop duplicates
      // before any money moves, even if a retry/crash happens outside a transaction
      const transactionId = newId("txn");
      await StreakClaim.create(
        [
          {
            userId,
            cycleId: updatedCycle._id,
            day: effectiveDay,
            rewardId: reward._id,
            rewardSnapshot: {
              rewardType: reward.rewardType,
              currency: reward.currency,
              amount: reward.amount,
            },
            status: "SUCCESS",
            claimedAt: now,
            transactionId,
            idempotencyKey: idempotencyKey || undefined,
          },
        ],
        { session },
      );

      // (g) credit wallet (+ WalletTransaction) from the DB reward — never from client input
      await credit({
        userId,
        currency: reward.currency,
        amount: reward.amount,
        source: "DAILY_STREAK",
        rewardType: reward.rewardType,
        description: reward.description,
        metadata: reward.metadata,
        streakDay: effectiveDay,
        transactionId,
        session,
      });

      summary = {
        day: effectiveDay,
        reward: reward.title,
        rewardAmount: reward.amount,
        rewardCurrency: reward.currency,
        transactionId,
        wasReset,
      };
    });
  } catch (error) {
    if (error.code === 11000) {
      await log("DUPLICATE_CLAIM", userId, {
        code: "ALREADY_CLAIMED",
        requestedDay: clientDay,
        from: "duplicate-key",
      });
      throw httpError(
        409,
        "ALREADY_CLAIMED",
        "This reward has already been claimed.",
      );
    }
    if (error.statusCode) throw error;
    console.error("Claim failed:", error);
    throw httpError(
      500,
      "SERVER_ERROR",
      "Unable to process your reward. Please try again.",
    );
  } finally {
    await session.endSession();
  }

  if (summary && summary.rejected) throw summary.rejected;

  // Audit success AFTER commit (and without the finished session)
  await log("STREAK_CLAIM_SUCCESS", userId, { ...summary, requestId });

  const state = await exports.getStreakState(userId);
  state.claimSummary = summary;
  return state;
};

/**
 * Force a reset of the active cycle (admin/dev helper).
 */
exports.resetStreak = async (userId) => {
  const now = clock.now();
  const active = await StreakCycle.findOne({ userId, status: "ACTIVE" });
  const last =
    active || (await StreakCycle.findOne({ userId }).sort({ cycleNumber: -1 }));

  if (active) {
    await StreakCycle.updateOne(
      { _id: active._id, status: "ACTIVE" },
      { status: "BROKEN", endedAt: now, resetNoticePending: true },
    );
  }
  await StreakCycle.create({
    userId,
    cycleNumber: last ? last.cycleNumber + 1 : 1,
    status: "ACTIVE",
    lastClaimedDay: 0,
    resetNoticePending: true,
    startedAt: now,
  });
  await log("STREAK_RESET", userId, { reason: "Manual reset", resetAt: now });
  return { success: true, wasReset: true };
};

/**
 * Client view — matches the StreakData frontend type.
 */
exports.buildClientView = async (userId) => exports.getStreakState(userId);
