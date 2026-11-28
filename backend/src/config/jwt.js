const jwt = require('jsonwebtoken')

const DEV_FALLBACK_SECRET = 'dev-only-insecure-secret-change-me'

const getSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production')
  }
  return DEV_FALLBACK_SECRET
}

const getExpiresIn = () => process.env.JWT_EXPIRES_IN || '1d'

exports.signToken = (payload) => jwt.sign(payload, getSecret(), { expiresIn: getExpiresIn() })
exports.verifyToken = (token) => jwt.verify(token, getSecret())
