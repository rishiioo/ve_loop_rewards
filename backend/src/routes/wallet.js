const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth");
const Wallet = require("../models/Wallet");

/**
 * GET /api/wallet
 * Get user wallet balance
 */
router.get("/", protect, async (req, res, next) => {
  try {
    const wallet = await Wallet.findOne({ userId: req.user._id }).lean();
    if (!wallet) {
      const err = new Error("Wallet not found");
      err.code = "WALLET_NOT_FOUND";
      err.statusCode = 404;
      return next(err);
    }
    res.json({
      success: true,
      data: {
        VES: wallet.balances.VES,
        INR: wallet.balances.INR,
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
