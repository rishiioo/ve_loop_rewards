const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const clock = require("../utils/clock");

// Dev-only time travel (needs NODE_ENV !== 'production' AND ENABLE_DEV_TIME_TRAVEL=true)
const guard = (req, res, next) => {
  if (!clock.timeTravelEnabled()) {
    return res.status(403).json({
      success: false,
      code: "DEV_TIME_TRAVEL_DISABLED",
      message:
        "Set ENABLE_DEV_TIME_TRAVEL=true (non-production only) to use time travel.",
    });
  }
  next();
};

/**
 * POST /api/dev/time-travel { hours }
 * Advances the server clock by `hours` (cumulative; negative values move it back).
 */
router.post("/time-travel", protect, guard, (req, res) => {
  const { hours } = req.body;
  if (typeof hours !== "number" || !Number.isFinite(hours)) {
    return res
      .status(400)
      .json({
        success: false,
        code: "VALIDATION_ERROR",
        message: "Hours parameter is required and must be a number",
      });
  }
  clock.setDevOffset(clock.getDevOffset() + hours * 60 * 60 * 1000);
  res.json({
    success: true,
    data: {
      addedHours: hours,
      totalOffsetHours: clock.getDevOffset() / (60 * 60 * 1000),
      newServerTime: clock.now().toISOString(),
      message: `Clock advanced by ${hours} hour(s). Use /api/dev/time-reset to clear.`,
    },
  });
});

/**
 * POST /api/dev/time-reset
 */
router.post("/time-reset", protect, guard, (req, res) => {
  clock.clearDevOffset();
  res.json({
    success: true,
    data: {
      message:
        "Dev time-travel offset cleared. Server clock now uses real time.",
    },
  });
});

module.exports = router;
