const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const router = express.Router();

const {
  registerValidate,
  loginValidate,
} = require("../validators/user.validator");
const User = require("../models/User");
const Wallet = require("../models/Wallet");
const { signToken } = require("../config/jwt");
const { protect } = require("../middleware/auth");
const { log } = require("../services/audit.service");
const { verifyGoogleToken } = require("../services/google-auth.service");

// Stricter limiter for credential endpoints (brute-force protection)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "production" ? 20 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: "RATE_LIMITED",
    message: "Too many attempts. Please try again later.",
  },
});

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
});

/**
 * POST /api/auth/register
 * { name, email, password }
 */
router.post(
  "/register",
  authLimiter,
  registerValidate,
  async (req, res, next) => {
    try {
      const { name, email, password } = req.body;

      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res
          .status(409)
          .json({
            success: false,
            code: "EMAIL_EXISTS",
            message: "Email already registered.",
          });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await User.create({ name, email, passwordHash });

      const defaultBalance = Number(process.env.DEFAULT_START_BALANCE || 0);
      await Wallet.create({
        userId: user._id,
        balances: { VES: defaultBalance, INR: 0 },
      });

      await log("AUTH_REGISTER", user._id, { email: user.email });

      res
        .status(201)
        .json({
          success: true,
          token: signToken({ id: user._id }),
          user: publicUser(user),
        });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * POST /api/auth/login
 * { email, password }
 */
router.post("/login", authLimiter, loginValidate, async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+passwordHash");
    // Google-only accounts have no passwordHash, so skip bcrypt for them (avoids a 500)
    const isMatch =
      user && user.passwordHash ? await user.comparePassword(password) : false;
    if (!user || !isMatch) {
      return res
        .status(401)
        .json({
          success: false,
          code: "INVALID_CREDENTIALS",
          message: "Invalid email or password.",
        });
    }
    if (!user.isActive) {
      return res
        .status(403)
        .json({
          success: false,
          code: "USER_DISABLED",
          message: "Your account is disabled.",
        });
    }

    await log("AUTH_LOGIN", user._id, { email: user.email });

    res.json({
      success: true,
      token: signToken({ id: user._id }),
      user: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/google
 * { credential }  <- Google ID token from the frontend GoogleLogin button
 */
router.post("/google", authLimiter, async (req, res, next) => {
  try {
    const { credential } = req.body;
    if (typeof credential !== "string" || !credential) {
      return res
        .status(400)
        .json({
          success: false,
          code: "VALIDATION_ERROR",
          message: "Google credential is required.",
        });
    }

    let g;
    try {
      g = await verifyGoogleToken(credential);
    } catch {
      return res
        .status(401)
        .json({
          success: false,
          code: "INVALID_GOOGLE_TOKEN",
          message: "Google sign-in failed.",
        });
    }

    let user = await User.findOne({
      $or: [{ googleId: g.googleId }, { email: g.email }],
    });
    let isNew = false;

    if (!user) {
      user = await User.create({
        name: g.name,
        email: g.email,
        googleId: g.googleId,
      });
      const defaultBalance = Number(process.env.DEFAULT_START_BALANCE || 0);
      await Wallet.create({
        userId: user._id,
        balances: { VES: defaultBalance, INR: 0 },
      });
      isNew = true;
    } else if (!user.googleId) {
      // Existing email/password user: link their Google account (email is verified by Google)
      user.googleId = g.googleId;
      await user.save();
    }

    if (!user.isActive) {
      return res
        .status(403)
        .json({
          success: false,
          code: "USER_DISABLED",
          message: "Your account is disabled.",
        });
    }

    await log(isNew ? "AUTH_REGISTER" : "AUTH_LOGIN", user._id, {
      email: user.email,
      provider: "google",
    });

    res.json({
      success: true,
      token: signToken({ id: user._id }),
      user: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
});

/* ------------------------------------------------------------------------- *
 *  POST /api/auth/forgot-password
 *  { email }
 * ------------------------------------------------------------------------- */
router.post("/forgot-password", authLimiter, async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        code: "VALIDATION_ERROR",
        message: "Valid email address is required",
      });
    }

    const user = await User.findOne({ email }).select("_id name email");
    if (!user) {
      return res.json({
        success: true,
        message:
          "If an account with that email exists, a password reset link has been sent.",
      });
    }

    const token = signToken(
      { id: user._id, purpose: "reset-password" },
      { expiresIn: "1h" },
    );

    const frontendUrl = (
      process.env.FRONTEND_URL || "https://ve-loop-rewards-ten.vercel.app"
    ).split(",")[0];
    const resetLink = `${frontendUrl}/reset-password?token=${token}`;

    if (process.env.RESEND_API_KEY) {
      const { Resend } = require("resend");
      const resend = new Resend(process.env.RESEND_API_KEY);
      await resend.emails.send({
        from: process.env.FROM_EMAIL || "no-reply@yourapp.com",
        to: user.email,
        subject: "Reset your password",
        html: `<p>Click <a href="${resetLink}">here</a> to reset your password.</p>
                 <p>This link will expire in 1 hour.</p>`,
      });
    } else {
      console.log(
        `[DEV/FALLBACK] Password reset link for ${user.email}: ${resetLink}`,
      );
    }

    return res.json({
      success: true,
      message:
        "If an account with that email exists, a password reset link has been sent.",
    });
  } catch (error) {
    next(error);
  }
});

/* ------------------------------------------------------------------------- *
 *  GET /api/auth/reset-password?token=...
 * ------------------------------------------------------------------------- */
router.get("/reset-password", async (req, res) => {
  const { token } = req.query;
  if (!token) {
    return res.status(400).json({
      success: false,
      code: "MISSING_TOKEN",
      message: "Password‑reset token is required.",
    });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.purpose !== "reset-password") {
      return res.status(400).json({
        success: false,
        code: "INVALID_TOKEN",
        message: "Invalid or expired reset token.",
      });
    }
    return res.json({
      success: true,
      userId: payload.id,
      message: "Token is valid. Please send a POST with the new password.",
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      code: "INVALID_TOKEN",
      message: "Invalid or expired reset token.",
    });
  }
});

/* ------------------------------------------------------------------------- *
 *  POST /api/auth/reset-password
 *  { token, newPassword }
 * ------------------------------------------------------------------------- */
router.post("/reset-password", authLimiter, async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        code: "VALIDATION_ERROR",
        message: "Token and new password are required.",
      });
    }

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (verifyErr) {
      return res.status(400).json({
        success: false,
        code: "INVALID_TOKEN",
        message: "Invalid or expired reset token.",
      });
    }

    // Reject tokens that don't have purpose: reset-password
    if (payload.purpose !== "reset-password") {
      return res.status(400).json({
        success: false,
        code: "INVALID_TOKEN",
        message: "Invalid or expired reset token.",
      });
    }

    // Enforce password min length of 6 and max 128
    if (newPassword.length < 6 || newPassword.length > 128) {
      return res.status(400).json({
        success: false,
        code: "VALIDATION_ERROR",
        message: "Password must be between 6 and 128 characters.",
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    const user = await User.findByIdAndUpdate(
      payload.id,
      { passwordHash: hashedPassword },
      { new: true },
    ).select("+passwordHash");

    if (!user) {
      return res.status(404).json({
        success: false,
        code: "USER_NOT_FOUND",
        message: "User not found.",
      });
    }

    return res.json({
      success: true,
      message: "Your password has been reset successfully. You can now log in.",
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/auth/me
 */
router.get("/me", protect, (req, res) => {
  res.json({ success: true, user: publicUser(req.user) });
});

module.exports = router;
