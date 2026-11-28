const express = require('express')
const router = express.Router()
const {
  registerValidate,
  loginValidate,
} = require('../validators/user.validator')
const User = require('../models/User')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { log } = require('../services/audit.service')

/**
 * POST /api/auth/register
 * { name, email, password }
 */
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() })
    if (existingUser) {
      const err = new Error('Email already registered.')
      err.code = 'EMAIL_EXISTS'
      err.statusCode = 409
      return res.status(409).json({ success: false, code: 'EMAIL_EXISTS', message: err.message })
    }

    // Hash password
    const salt = await bcrypt.genSalt(10)
    const passwordHash = await bcrypt.hash(password, salt)

    // Create user
    const user = await User.create([
      {
        name,
        email: email.toLowerCase(),
        passwordHash,
      },
    ], { lean: true })

    // Create wallet with default balance
    const defaultBalance = Number(process.env.DEFAULT_START_BALANCE || 0)
    await require('../models/Wallet').create([
      {
        userId: user._id,
        balances: { VES: defaultBalance, INR: 0 },
      },
    ])

    // Log registration
    await log('AUTH', user._id, { event: 'AUTH_REGISTER', email: user.email }, undefined)

    // Create JWT token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'your-jwt-secret-key-change-in-production', {
      expiresIn: process.env.JWT_EXPIRES_IN || '1d',
    })

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * POST /api/auth/login
 * { email, password }
 */
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash')
    if (!user) {
      const err = new Error('Invalid email or password.')
      err.code = 'INVALID_CREDENTIALS'
      err.statusCode = 401
      return res.status(401).json({ success: false, code: 'INVALID_CREDENTIALS', message: err.message })
    }

    // Compare password
    const isMatch = await user.comparePassword(password)
    if (!isMatch) {
      const err = new Error('Invalid email or password.')
      err.code = 'INVALID_CREDENTIALS'
      err.statusCode = 401
      return res.status(401).json({ success: false, code: 'INVALID_CREDENTIALS', message: err.message })
    }

    // Create JWT token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'your-jwt-secret-key-change-in-production', {
      expiresIn: process.env.JWT_EXPIRES_IN || '1d',
    })

    // Log login
    await log('AUTH', user._id, { event: 'AUTH_LOGIN', email: user.email }, undefined)

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    })
  } catch (error) {
    next(error)
  }
})

/**
 * GET /api/auth/me
 */
router.get('/me', async (req, res, next) => {
  try {
    if (!req.user) {
      const err = new Error('Please log in to continue.')
      err.code = 'UNAUTHENTICATED'
      err.statusCode = 401
      return res.status(401).json({ success: false, code: 'UNAUTHENTICATED', message: err.message })
    }
    res.json({
      success: true,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
      },
    })
  } catch (error) {
    next(error)
  }
})

module.exports = router