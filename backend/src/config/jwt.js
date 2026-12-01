const jwt = require("jsonwebtoken");

const DEV_FALLBACK_SECRET = "dev-only-insecure-secret-change-me";

const getSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET must be set in production");
  }
  return DEV_FALLBACK_SECRET;
};

const getExpiresIn = () => process.env.JWT_EXPIRES_IN || "1d";

/**
 * signToken(payload, options?) - accepts optional expiresIn override
 * Usage: signToken({ id, purpose: 'reset-password' }, { expiresIn: '1h' })
 */
exports.signToken = (payload, options = {}) =>
  jwt.sign(payload, getSecret(), {
    expiresIn: options.expiresIn || getExpiresIn(),
  });
exports.verifyToken = (token) => jwt.verify(token, getSecret());
