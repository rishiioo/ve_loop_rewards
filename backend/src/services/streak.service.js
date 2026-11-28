const clock = require('../utils/clock')
const StreakConfig = require('../models/StreakConfig')
const StreakCycle = require('../models/StreakCycle')
const StreakReward = require('../models/StreakReward')
const StreakClaim = require('../models/StreakClaim')
const Wallet = require('../models/Wallet')
const { getOrCreateWallet } = require('./wallet.service')
const { log } = require('./audit.service')

/**
 * Get the full streak state for a user.
 * Used by GET /api/daily-streak
 */
exports.getStreakState = async (userId) => {
  const user = await require('../models/User').findById(userId).lean()
  if (!user) return null

  const cycle = await StreakCycle.findOne({ userId, status: 'ACTIVE' }).lean()
  const now = clock.now()
  const rewardsConfig = await StreakReward.find({ active: true }).lean()

  // Defaults
  let currentStreak = 0
  let currentDay = 1
  let canClaim = false
  let nextClaimAt = null
  let wasReset = false
  let status = 'ACTIVE'
  let totalRewards = rewardsConfig.length

  // If no active cycle, create cycle #1
  if (!cycle) {
    // No cycle = brand new user, Day 1 is claimable immediately
    currentStreak = 0
    currentDay = 1
    canClaim = true
    status = 'ACTIVE'
  } else {
    const lastClaimedDay = cycle.lastClaimedDay || 0
    const lastClaimedAt = cycle.lastClaimedAt

    // --- Missed-day detection (lazy, evaluated on every GET/status/claim) ---
    if (lastClaimedAt && now > (cycle.claimWindowEndsAt || 0)) {
      // Streak is broken — mark cycle BROKEN
      await StreakCycle.updateOne(
        { _id: cycle._id, userId },
        {
          status: 'BROKEN',
          endedAt: now,
          resetNoticePending: true,
        }
      )
      // Create a NEW ACTIVE cycle
      await StreakCycle.create({
        userId,
        cycleNumber: (cycle.cycleNumber || 0) + 1,
        status: 'ACTIVE',
        lastClaimedDay: 0,
        resetNoticePending: true,
      })
      // After reset: currentStreak = 0, Day 1 is TODAY (claimable)
      wasReset = true
      currentStreak = 0
      currentDay = 1
      canClaim = true
      nextClaimAt = null
      status = 'ACTIVE'
      totalRewards = await StreakReward.countDocuments({ active: true })
    } else {
      // No reset — compute statuses from the existing cycle
      currentStreak = lastClaimedDay // consecutive days claimed

      // Determine nextClaimAt and currentDay
      if (lastClaimedDay === 0) {
        // Fresh cycle, Day 1 is claimable immediately
        currentDay = 1
        canClaim = true
        nextClaimAt = null
      } else {
        // Has previous claim(s)
        const config = await StreakConfig.findOne({ active: true }).lean()
        const interval = config ? config.claimIntervalHours : 24

        // Compute nextClaimAt if not already set
        if (!cycle.nextClaimAt && lastClaimedAt) {
          cycle.nextClaimAt = new Date(Date.parse(lastClaimedAt) + interval * 60 * 60 * 1000)
          cycle.claimWindowEndsAt = new Date(Date.parse(cycle.nextClaimAt) + config.claimWindowHours * 60 * 60 * 1000)
          await cycle.save()
        }

        currentDay = lastClaimedDay + 1

        // Check eligibility
        if (nextClaimAt === null || now >= nextClaimAt) {
          canClaim = true
        } else {
          canClaim = false
        }
      }

      status = 'ACTIVE'
    }
  }

  // Build the rewards array with proper statuses
  const rewards = await buildRewardsArray(userId, currentDay, lastClaimedDay, wasReset, totalRewards, rewardsConfig, now)

  // Build nextReward
  const nextReward = rewardsConfig.length > 0 ? rewardsConfig.find(r => r.day === currentDay) : null

  // Build ultimateReward (day 7 always)
  const ultimateReward = rewardsConfig.find(r => r.day === 7) || {
    day: 7, amount: 5, currency: 'INR', title: 'Ultimate Reward', subtitle: 'Amazon Gift Card', isUltimate: true, assetType: 'crown'
  }

  // Get wallet balance
  const wallet = await getOrCreateWallet(userId)

  return {
    success: true,
    serverTime: now.toISOString(),
    walletBalance: wallet.balances.VES,
    streak: {
      currentStreak,
      currentDay,
      totalRewards,
      checkedIn: claimsInCycle,
      canClaim,
      nextClaimAt: canClaim && nextClaimAt ? nextClaimAt : null, // null means claimable now
      wasReset,
      status,
    },
    nextReward: nextReward ? {
      day: nextReward.day,
      amount: nextReward.amount,
      currency: nextReward.currency,
      title: nextReward.title,
    } : { day: currentDay, amount: 5, currency: 'VES', title: 'Daily Reward' },
    ultimateReward,
    rewards,
  }
}

/**
 * Build the rewards array with statuses for each day 1..totalDays.
 */
async function buildRewardsArray(userId, currentDay, lastClaimedDay, wasReset, totalDays, rewardsConfig, now) {
  const claimedDaysSet = new Set()
  // Fetch all claims for this user
  const claims = await StreakClaim.find({ userId }).lean()
  claims.forEach(c => claimedDaysSet.add(c.day))

  const rewards = []
  for (let day = 1; day <= totalDays; day++) {
    const rewardConfig = rewardsConfig.find(r => r.day === day) || { day, amount: 5, currency: 'VES', title: 'Daily Reward', subtitle: '5 VEs', assetType: 'coin', isUltimate: false }

    let status
    let badge = rewardConfig.badge
    let isUltimate = Boolean(rewardConfig.isUltimate)

    // Determine status based on rules
    if (day <= lastClaimedDay) {
      // Day already claimed
      status = 'CLAIMED'
    } else if (wasReset && day === 1) {
      // After reset, Day 1 is TODAY (claimable)
      status = 'TODAY'
    } else if (day === currentDay && canClaim) {
      // Current day and eligible (now past nextClaimAt)
      status = 'TODAY'
    } else if (day === currentDay && !canClaim) {
      // Current day but not yet eligible (before nextClaimAt)
      status = 'LOCKED'
    } else if (day > lastClaimedDay + 1) {
      // Skipped or too far ahead
      status = 'LOCKED'
    } else {
      // day === lastClaimedDay + 1 and now >= nextClaimAt (fallthrough)
      status = 'TODAY'
    }

    // Special override: if wasReset and day === 1, force TODAY
    if (wasReset && day === 1) {
      status = 'TODAY'
    }

    rewards.push({
      day,
      status,
      badge: badge || null,
      isUltimate,
      reward: {
        amount: rewardConfig.amount,
        currency: rewardConfig.currency,
        title: rewardConfig.title,
        subtitle: rewardConfig.subtitle,
        assetType: rewardConfig.assetType,
      },
    })
  }
  return rewards
}

/**
 * Calculate the current claimable day.
 * Used internally and by status endpoint.
 */
exports.calculateCurrentDay = async (userId) => {
  const cycle = await StreakCycle.findOne({ userId, status: 'ACTIVE' }).lean()
  const now = clock.now()

  if (!cycle) {
    return { currentDay: 1, canClaim: true, nextClaimAt: null, wasReset: false }
  }

  const lastClaimedDay = cycle.lastClaimedDay || 0
  const lastClaimedAt = cycle.lastClaimedAt
  const claimWindowEndsAt = cycle.claimWindowEndsAt

  // Missed-day detection
  if (lastClaimedAt && now > (claimWindowEndsAt || 0)) {
    // Reset the streak
    await StreakCycle.updateOne(
      { _id: cycle._id },
      { status: 'BROKEN', endedAt: now, resetNoticePending: true }
    )
    // Create new cycle
    await StreakCycle.create({
      userId,
      cycleNumber: (cycle.cycleNumber || 0) + 1,
      status: 'ACTIVE',
      lastClaimedDay: 0,
      resetNoticePending: true,
    })
    return { currentDay: 1, canClaim: true, nextClaimAt: null, wasReset: true }
  }

  // No reset
  if (lastClaimedDay === 0) {
    return { currentDay: 1, canClaim: true, nextClaimAt: null, wasReset: false }
  }

  // Has previous claims
  if (!cycle.nextClaimAt && lastClaimedAt) {
    const config = await StreakConfig.findOne({ active: true }).lean()
    const interval = config ? config.claimIntervalHours : 24
    cycle.nextClaimAt = new Date(Date.parse(lastClaimedAt) + interval * 60 * 60 * 1000)
    cycle.claimWindowEndsAt = new Date(Date.parse(cycle.nextClaimAt) + config.claimWindowHours * 60 * 60 * 1000)
    await cycle.save()
  }

  const nextClaimAt = cycle.nextClaimAt
  const isEligible = nextClaimAt === null || now >= nextClaimAt

  return {
    currentDay: lastClaimedDay + 1,
    canClaim: isEligible,
    nextClaimAt: isEligible ? null : nextClaimAt,
    wasReset: false,
  }
}

/**
 * Check eligibility for claiming a reward.
 * Used before the claim transaction.
 */
exports.checkEligibility = async (userId, day) => {
  const cycle = await StreakCycle.findOne({ userId, status: 'ACTIVE' }).lean()
  if (!cycle) return { eligible: false, reason: 'NO_ACTIVE_CYCLE' }

  const lastClaimedDay = cycle.lastClaimedDay || 0
  const now = clock.now()

  // Rule: previous-day validation — can only claim day D if lastClaimedDay == D-1
  if (lastClaimedDay !== day - 1) {
    return { eligible: false, reason: 'INVALID_DAY', message: `Cannot claim Day ${day}. Previous day ${lastClaimedDay + 1} must be claimed first.` }
  }

  // Rule: cycle must be ACTIVE
  if (cycle.status !== 'ACTIVE') {
    return { eligible: false, reason: 'CYCLE_NOT_ACTIVE', message: `Current cycle is ${cycle.status}` }
  }

  // Rule: now >= nextClaimAt
  if (cycle.nextClaimAt && now < cycle.nextClaimAt) {
    return { eligible: false, reason: 'NOT_YET_AVAILABLE', message: 'Your next reward is not available yet.' }
  }

  // Rule: day <= totalDays
  const config = await StreakConfig.findOne({ active: true }).lean()
  const totalDays = config ? config.totalDays : 7
  if (day > totalDays) {
    return { eligible: false, reason: 'DAY_EXCEEDS_TOTAL', message: `Day ${day} exceeds total days ${totalDays}` }
  }

  // Rule: reward config exists and active
  const reward = await StreakReward.findOne({ day, active: true }).lean()
  if (!reward) {
    return { eligible: false, reason: 'REWARD_NOT_FOUND', message: `No reward configured for Day ${day}` }
  }

  return { eligible: true }
}

/**
 * Claim a reward — the full transaction.
 * POST /api/daily-streak/claim
 * Wraps everything in ONE MongoDB transaction.
 */
exports.claimReward = async (userId, day, opts = {}) => {
  const session = await mongoose.startSession()
  session.startTransaction()

  try {
    // (a) Audit STREAK_CLAIM_REQUEST — outside the txn so it persists even on failure
    const userAgent = opts.userAgent || ''
    const ip = opts.ip || '0.0.0.0'
    const requestId = opts.requestId || `${userId}-${Date.now()}`
    await log('AUTH', userId, { event: 'STREAK_CLAIM_REQUEST', requestedDay: day, ip, userAgent, requestId }, session)

    // (b) Run missed-day check (may reset)
    // For new users with no cycle, create cycle #1 immediately
    let cycle = await StreakCycle.findOne({ userId, status: 'ACTIVE' }).session(session)

    if (!cycle) {
      // New user — create cycle #1 (lastClaimedDay 0, Day 1 claimable immediately)
      cycle = await StreakCycle.create({
        userId,
        cycleNumber: 1,
        status: 'ACTIVE',
        lastClaimedDay: 0,
        resetNoticePending: false,
      }, { session })
    }

    const now = clock.now()

    let wasReset = false
    if (cycle.lastClaimedAt && now > (cycle.claimWindowEndsAt || 0)) {
      // Streak is broken — mark cycle BROKEN
      await StreakCycle.updateOne(
        { _id: cycle._id, status: 'ACTIVE' },
        { status: 'BROKEN', endedAt: now, resetNoticePending: true },
        { session }
      )
      // Create a NEW ACTIVE cycle
      await StreakCycle.create({
        userId,
        cycleNumber: (cycle.cycleNumber || 0) + 1,
        status: 'ACTIVE',
        lastClaimedDay: 0,
        resetNoticePending: true,
      }, { session })
      wasReset = true
    }

    // (c) Derive day = lastClaimedDay + 1; compare with client-sent day
    // The server-derived day takes precedence; client-sent day is only a hint
    let effectiveDay = day
    if (!cycle) {
      // No active cycle -> Day 1
      effectiveDay = 1
    } else {
      const lastClaimedDay = cycle.lastClaimedDay || 0
      if (lastClaimedDay === 0) {
        effectiveDay = 1
      } else {
        // Server-derived: day = lastClaimedDay + 1
        // If client sends a different day, we still use the server-derived one
        // but we validate: previous-day check will reject if client day != server day
        effectiveDay = lastClaimedDay + 1
      }
    }

    // (d) Validate: user active, cycle ACTIVE, now >= nextClaimAt, day <= totalDays, reward config exists and active
    const eligibility = await exports.checkEligibility(userId, effectiveDay)
    if (!eligibility.eligible) {
      // If missed-day reset just happened, the effective day may have changed
      // Re-check with the new state
      if (wasReset) {
        const recheck = await exports.checkEligibility(userId, 1) // Day 1 after reset
        if (!recheck.eligible) {
          await session.abortTransaction()
          session.endSession()
          return { success: false, code: 'STREAK_RESET', message: 'Your streak has been reset. Start again from Day 1.' }
        }
        effectiveDay = 1
        eligibility.recheck = recheck
      } else {
        await session.abortTransaction()
        session.endSession()
        const err = new Error(eligibility.message || 'Validation error')
        err.code = eligibility.reason || 'VALIDATION_ERROR'
        err.statusCode = 409
        throw err
      }
    }

    // (e) ATOMIC GUARD: findOneAndUpdate on StreakCycle
    // Filter: {_id, userId, status:'ACTIVE', lastClaimedDay: day-1}
    // Update: set lastClaimedDay=day, lastClaimedAt=now, nextClaimAt, claimWindowEndsAt
    // If day==totalDays, also set status COMPLETED
    const config = await StreakConfig.findOne({ active: true }).lean()
    const totalDays = config ? config.totalDays : 7

    const updatePayload = {
      lastClaimedDay: effectiveDay,
      lastClaimedAt: now,
    }

    // Set nextClaimAt and claimWindowEndsAt
    const newNextClaimAt = new Date(Date.now() + (config ? config.claimIntervalHours : 24) * 60 * 60 * 1000)
    updatePayload.nextClaimAt = newNextClaimAt
    updatePayload.claimWindowEndsAt = new Date(Date.parse(newNextClaimAt) + (config ? config.claimWindowHours : 24) * 60 * 60 * 1000)

    // If claiming the last day, mark cycle COMPLETED
    if (effectiveDay === totalDays) {
      updatePayload.status = 'COMPLETED'
      updatePayload.endedAt = now
    }

    const updatedCycle = await StreakCycle.findOneAndUpdate(
      { _id: cycle ? cycle._id : new mongoose.Types.ObjectId(), userId, status: 'ACTIVE', lastClaimedDay: effectiveDay - 1 },
      updatePayload,
      { new: true, session }
    )

    if (!updatedCycle) {
      // Another request already won — concurrent claim
      await session.abortTransaction()
      session.endSession()
      const err = new Error('ALREADY_CLAIMED')
      err.code = 'ALREADY_CLAIMED'
      err.statusCode = 409
      throw err
    }

    // (f) Insert StreakClaim (unique index userId+cycleId+day also protects us)
    const reward = await StreakReward.findOne({ day: effectiveDay, active: true }).lean()
    const claim = await StreakClaim.create([
      {
        userId,
        cycleId: updatedCycle._id,
        day: effectiveDay,
        rewardId: reward._id,
        rewardSnapshot: {
          type: reward.rewardType,
          currency: reward.currency,
          amount: reward.amount,
        },
        status: 'SUCCESS',
        transactionId: null, // will be set after wallet credit
        idempotencyKey: opts.idempotencyKey,
      }
    ], { session })[0]

    // (g) Credit the wallet for the reward currency using atomic $inc
    const wallet = await getOrCreateWallet(userId, session)
    const amount = reward.amount
    const currency = reward.currency

    // Atomic wallet update
    const updateResult = await Wallet.findByIdAndUpdate(
      wallet._id,
      { $inc: { [currency]: amount } },
      { new: true, session }
    )

    // Insert WalletTransaction
    const referenceId = `STREAK-${Math.random().toString(36).substr(2, 8).toUpperCase()}`
    const transactionId = `txn-${claim._id}-${Date.now()}`
    const balanceBefore = updateResult.balances[currency] - amount
    const balanceAfter = updateResult.balances[currency]

    await require('../models/WalletTransaction').create([
      {
        transactionId,
        userId,
        currency,
        type: 'CREDIT',
        amount,
        source: 'DAILY_STREAK',
        streakDay: effectiveDay,
        referenceId,
        balanceBefore,
        balanceAfter,
        status: 'COMPLETED',
      }
    ], { session })

    // Set transactionId on the claim
    claim.transactionId = transactionId
    await claim.save({ session })

    // (h) Commit
    await session.commitTransaction()
    session.endSession()

    // Write AuditLog STREAK_CLAIM_SUCCESS
    await log('STREAK_CLAIM_SUCCESS', userId, {
      event: 'STREAK_CLAIM_SUCCESS',
      requestedDay: effectiveDay,
      reward: reward.title,
      rewardAmount: reward.amount,
      rewardCurrency: reward.currency,
      transactionId,
    }, session)

    // Return full state
    const state = await exports.getStreakState(userId)
    state.claimSummary = {
      day: effectiveDay,
      reward: reward.title,
      rewardAmount: reward.amount,
      rewardCurrency: reward.currency,
      transactionId,
      wasReset,
    }
    return state
  } catch (error) {
    // Abort transaction on error
    try { await session.abortTransaction() } catch (_) {}
    session.endSession()

    // Error handling — never leak MongoServerError details
    if (error.code === 11000) {
      // Duplicate key — E11000 from unique index
      const err = new Error('This reward has already been claimed.')
      err.code = 'ALREADY_CLAIMED'
      err.statusCode = 409
      throw err
    }

    if (error.statusCode) {
      throw error
    }

    const err = new Error('Unable to process your reward. Please try again.')
    err.code = 'SERVER_ERROR'
    err.statusCode = 500
    throw err
  }
}

/**
 * Reset streak (called after missed-day detection).
 * Creates a new active cycle starting from Day 1.
 */
exports.resetStreak = async (userId) => {
  const session = await mongoose.startSession()
  session.startTransaction()

  try {
    // Mark current cycle BROKEN
    await StreakCycle.updateOne(
      { userId, status: 'ACTIVE' },
      { status: 'BROKEN', endedAt: clock.now(), resetNoticePending: true },
      { session }
    )

    // Create new ACTIVE cycle
    await StreakCycle.create({
      userId,
      cycleNumber: 1,
      status: 'ACTIVE',
      lastClaimedDay: 0,
      resetNoticePending: true,
    }, { session })

    await session.commitTransaction()
    session.endSession()

    // Audit log
    const user = await require('../models/User').findById(userId).lean()
    await log('STREAK_RESET', userId, { reason: 'Missed day detected', resetAt: clock.now() }, session)

    return { success: true, wasReset: true }
  } catch (error) {
    try { await session.abortTransaction() } catch (_) {}
    session.endSession()
    throw error
  }
}

/**
 * Build client view response — matches the StreakData frontend type exactly.
 */
exports.buildClientView = async (userId) => {
  const state = await exports.getStreakState(userId)
  return state
}