const express = require("express");
const rateLimit = require("express-rate-limit");
const router = express.Router();

const {
  buildClientView,
  getStatus,
  claimReward,
} = require("../services/streak.service");
const { protect } = require("../middleware/auth");
const { claimValidate } = require("../validators/user.validator");
const StreakCycle = require("../models/StreakCycle");
const StreakClaim = require("../models/StreakClaim");

// Extra limiter just for claiming
const claimLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req.user ? String(req.user._id) : req.ip),
  message: {
    success: false,
    code: "RATE_LIMITED",
    message: "Too many claim attempts. Please slow down.",
  },
});

/**
 * GET /api/daily-streak
 * Full state response matching the frontend StreakData type.
 */
router.get("/", protect, async (req, res, next) => {
  try {
    const state = await buildClientView(req.user._id);
    if (!state) {
      const err = new Error("User not found");
      err.code = "USER_NOT_FOUND";
      err.statusCode = 404;
      return next(err);
    }
    res.json({ success: true, data: state });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/daily-streak/status
 * Lightweight: { serverTime, streak:{currentStreak,currentDay,canClaim,nextClaimAt,status,wasReset} }
 */
router.get("/status", protect, async (req, res, next) => {
  try {
    res.json({ success: true, data: await getStatus(req.user._id) });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/daily-streak/claim
 * Optional body: { day, idempotencyKey } — optional header: Idempotency-Key
 * The server derives the day; amounts/currencies from the client are ignored.
 */
router.post(
  "/claim",
  protect,
  claimLimiter,
  claimValidate,
  async (req, res, next) => {
    try {
      const userId = req.user._id;
      const result = await claimReward(userId, req.body.day, {
        ip: req.ip || "0.0.0.0",
        userAgent: req.get("User-Agent") || "",
        requestId: req.headers["x-request-id"] || `${userId}-${Date.now()}`,
        idempotencyKey:
          req.get("Idempotency-Key") || req.body.idempotencyKey || undefined,
      });
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * GET /api/daily-streak/history
 * Paginated claims with reward info
 */
router.get("/history", protect, async (req, res, next) => {
  try {
    const userId = req.user._id;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 20, 1),
      100,
    );
    const skip = (page - 1) * limit;

    const [claims, total] = await Promise.all([
      StreakClaim.find({ userId })
        .populate(
          "rewardId",
          "day rewardType currency amount title subtitle assetType badge isUltimate",
        )
        .populate("cycleId", "cycleNumber status lastClaimedDay")
        .sort({ claimedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      StreakClaim.countDocuments({ userId }),
    ]);

    const transformed = claims.map((c) => {
      const r = c.rewardId || {};
      return {
        claimId: c._id,
        day: c.day,
        cycleNumber: c.cycleId ? c.cycleId.cycleNumber : undefined,
        reward: {
          day: r.day,
          amount: c.rewardSnapshot ? c.rewardSnapshot.amount : r.amount,
          currency: c.rewardSnapshot ? c.rewardSnapshot.currency : r.currency,
          title: r.title,
          subtitle: r.subtitle,
          assetType: r.assetType,
          badge: r.badge || null,
          isUltimate: Boolean(r.isUltimate),
        },
        status: c.status,
        claimedAt: c.claimedAt,
        transactionId: c.transactionId,
        idempotencyKey: c.idempotencyKey || null,
      };
    });

    res.json({
      success: true,
      data: {
        claims: transformed,
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/daily-streak/ack-reset
 * Clears resetNoticePending (so wasReset stops being true after the user acknowledges)
 */
router.post("/ack-reset", protect, async (req, res, next) => {
  try {
    await StreakCycle.updateOne(
      { userId: req.user._id, status: "ACTIVE" },
      { resetNoticePending: false },
    );
    res.json({ success: true, data: { resetAcknowledged: true } });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
