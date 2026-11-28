const { body, param, query } = require('express-validator')

/**
 * Register validation
 */
exports.registerValidate = [
  body('name').notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
]

/**
 * Login validation
 */
exports.loginValidate = [
  body('email').isEmail().withMessage('Valid email required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
]

/**
 * Claim validation (zod-like using express-validator)
 */
exports.claimValidate = [
  body('idempotencyKey').optional().isString(),
]