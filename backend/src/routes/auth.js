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
const { verifyGoogleToken } = require('../services/google-auth.service')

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
    // Google-only accounts have no passwordHash, so skip bcrypt for them (avoids a 500)
    const isMatch = user && user.passwordHash ? await user.comparePassword(password) : false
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
 * POST /api/auth/google
 * { credential }  <- Google ID token from the frontend GoogleLogin button
 */
router.post('/google', authLimiter, async (req, res, next) => {
  try {
    const { credential } = req.body
    if (typeof credential !== 'string' || !credential) {
      return res.status(400).json({ success: false, code: 'VALIDATION_ERROR', message: 'Google credential is required.' })
    }

    let g
    try {
      g = await verifyGoogleToken(credential)
    } catch {
      return res.status(401).json({ success: false, code: 'INVALID_GOOGLE_TOKEN', message: 'Google sign-in failed.' })
    }

    let user = await User.findOne({ $or: [{ googleId: g.googleId }, { email: g.email }] })
    let isNew = false

    if (!user) {
      user = await User.create({ name: g.name, email: g.email, googleId: g.googleId })
      const defaultBalance = Number(process.env.DEFAULT_START_BALANCE || 0)
      await Wallet.create({ userId: user._id, balances: { VES: defaultBalance, INR: 0 } })
      isNew = true
    } else if (!user.googleId) {
      // Existing email/password user: link their Google account (email is verified by Google)
      user.googleId = g.googleId
      await user.save()
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, code: 'USER_DISABLED', message: 'Your account is disabled.' })
    }

    await log(isNew ? 'AUTH_REGISTER' : 'AUTH_LOGIN', user._id, { email: user.email, provider: 'google' })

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

module.exports = router
