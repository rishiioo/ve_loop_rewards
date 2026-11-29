const express = require('express')
const bcrypt = require('bcryptjs')
const rateLimit = require('express-rate-limit')
const router = express.Router()

const { registerValidate, loginValidate } = require('../validators/user.validator')
const User = require('../models/User')
const Wallet = require('../models/Wallet')
const { signToken } = require('../config/jwt')
const { protect } = require('../middleware/auth')
const { log } = require('../services/audit.service')
const { googleAuth, googleCallback } = require('../services/google-auth.service')

// Stricter limiter for credential endpoints (brute-force protection)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 20 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, code: 'RATE_LIMITED', message: 'Too many attempts. Please try again later.' },
})

const publicUser = (user) => ({ id: user._id, name: user.name, email: user.email, role: user.role })

/**
 * POST /api/auth/register
 * { name, email, password }
 */
router.post('/register', authLimiter, registerValidate, async (req, res, next) => {
  try {
    const { name, email, password } = req.body

    const existingUser = await User.findOne({ email })
    if (existingUser) {
      return res.status(409).json({ success: false, code: 'EMAIL_EXISTS', message: 'Email already registered.' })
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const user = await User.create({ name, email, passwordHash })

    const defaultBalance = Number(process.env.DEFAULT_START_BALANCE || 0)
    await Wallet.create({ userId: user._id, balances: { VES: defaultBalance, INR: 0 } })

    await log('AUTH_REGISTER', user._id, { email: user.email })

    res.status(201).json({ success: true, token: signToken({ id: user._id }), user: publicUser(user) })
  } catch (error) {
    next(error)
  }
})

/**
 * POST /api/auth/login
 * { email, password }
 */
router.post('/login', authLimiter, loginValidate, async (req, res, next) => {
  try {
    const { email, password } = req.body

    const user = await User.findOne({ email }).select('+passwordHash')
    const isMatch = user ? await user.comparePassword(password) : false
    if (!user || !isMatch) {
      return res.status(401).json({ success: false, code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' })
    }
    if (!user.isActive) {
      return res.status(403).json({ success: false, code: 'USER_DISABLED', message: 'Your account is disabled.' })
    }

    await log('AUTH_LOGIN', user._id, { email: user.email })

    res.json({ success: true, token: signToken({ id: user._id }), user: publicUser(user) })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/auth/me
 */
router.get('/me', protect, (req, res) => {
  res.json({ success: true, user: publicUser(req.user) })
})

/**
 * GET /api/auth/google
 * Initiate Google OAuth login
 */
router.get('/google', googleAuth)

/**
 * GET /api/auth/google/callback
 * Google OAuth callback handler
 */
router.get('/google/callback', googleCallback)

module.exports = router
