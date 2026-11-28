const express = require('express')
const router = express.Router()
const {
  getStreakState,
  calculateCurrentDay,
  checkEligibility,
  claimReward,
  resetStreak,
  buildClientView,
} = require('../services/streak.service')
const { protect } = require('../middleware/auth')
const { log } = require('../services/audit.service')
const mongoose = require('mongoose')

/**
 * GET /api/daily-streak
 * Full state response matching the frontend StreakData type exactly.
 */
router.get('/', protect, async (req, res, next) => {
  try {
    const userId = req.user._id
    const state = await buildClientView(userId)
    if (!state) {
      const err = new Error('User not found')
      err.code = 'USER_NOT_FOUND'
      err.statusCode = 404
      return next(err)
    }
    res.json({
      success: true,
      data: state,
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/daily-streak/status
 * Lightweight: { serverTime, streak:{currentStreak,currentDay,canClaim,nextClaimAt,status,wasReset} }
 */
router.get('/status', protect, async (req, res, next) => {
  try {
    const userId = req.user._id
    const currentDayInfo = await calculateCurrentDay(userId)
    const now = clock.now()

    // We need the full cycle info for status
    const cycle = await require('../models/StreakCycle').findOne({ userId, status: 'ACTIVE' }).lean()

    const lastClaimedDay = cycle ? cycle.lastClaimedDay : 0
    const wasReset = currentDayInfo.wasReset

    // Build lightweight response
    const response = {
      serverTime: now.toISOString(),
      streak: {
        currentStreak: lastClaimedDay,
        currentDay: currentDayInfo.currentDay,
        canClaim: currentDayInfo.canClaim,
        nextClaimAt: currentDayInfo.nextClaimAt,
        status: cycle ? (cycle.status || 'ACTIVE') : 'ACTIVE',
        wasReset,
      },
    }

    res.json({
      success: true,
      data: response,
    })
  } catch (error) {
    next(error)
  }
})

/**
 * POST /api/daily-streak/claim
 * JWT required, rate-limited
 * Full claim transaction.
 */
router.post('/claim', protect, async (req, res, next) => {
  try {
    const userId = req.user._id
    const day = req.body.day // client may send day, but server derives it
    const ip = req.ip || '0.0.0.0'
    const userAgent = req.get('User-Agent') || ''
    const requestId = req.headers['x-request-id'] || `${userId}-${Date.now()}`

    // Rate limit: claim endpoint is already limited by express-rate-limit globally
    // But we can add specific logging here

    // Attempt the claim transaction
    const result = await claimReward(userId, day, { ip, userAgent, requestId })

    if (result.success === false) {
      // Handle known error codes
      const err = new Error(result.message || 'Validation error')
      err.code = result.code || 'VALIDATION_ERROR'
      err.statusCode = result.statusCode || 409
      return next(err)
    }

    // Success — return full state
    res.json({
      success: true,
      data: result,
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/daily-streak/history
 * Paginated claims with reward + transaction info
 */
router.get('/history', protect, async (req, res, next) => {
  try {
    const userId = req.user._id
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 20
    const skip = (page - 1) * limit

    const claims = await require('../models/StreakClaim')
      .find({ userId })
      .populate('rewardId', 'day rewardType currency amount title subtitle assetType badge isUltimate')
      .populate('cycleId', 'cycleNumber status lastClaimedDay')
      .sort({ claimedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean()

    const total = await require('../models/StreakClaim').countDocuments({ userId })

    // Transform claims for response
    const transformed = claims.map(c => ({
      claimId: c.claimId,
      day: c.day,
      reward: {
        day: c.rewardId.day,
        amount: c.rewardId.amount,
        currency: c.rewardId.currency,
        title: c.rewardId.title,
        subtitle: c.rewardId.subtitle,
        assetType: c.rewardId.assetType,
        badge: c.rewardId.badge,
        isUltimate: Boolean(c.rewardId.isUltimate),
      },
      status: c.status,
      claimedAt: c.claimedAt,
      transactionId: c.transactionId,
      idempotencyKey: c.idempotencyKey,
    }))

    res.json({
      success: true,
      data: {
        claims: transformed,
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * POST /api/daily-streak/ack-reset
 * Clears resetNoticePending (so wasReset stops being true after user acknowledges)
 */
router.post('/ack-reset', protect, async (req, res, next) => {
  try {
    const userId = req.user._id

    // Find the active cycle and clear resetNoticePending
    await require('../models/StreakCycle').updateOne(
      { userId, status: 'ACTIVE' },
      { resetNoticePending: false },
    )

    // Also update wasReset in the response on next fetch
    res.json({
      success: true,
      data: { resetAcknowledged: true },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/wallet
 */
router.get('/wallet', protect, async (req, res, next) => {
  try {
    const userId = req.user._id
    const WalletModel = require('../models/Wallet')
    const wallet = await WalletModel.findOne({ userId }).lean()

    if (!wallet) {
      const err = new Error('Wallet not found')
      err.code = 'WALLET_NOT_FOUND'
      err.statusCode = 404
      return next(err)
    }

    res.json({
      success: true,
      data: {
        VES: wallet.balances.VES,
        INR: wallet.balances.INR,
      },
    })
  } catch (error) {
    next(error)
  }
})

module.exports = router