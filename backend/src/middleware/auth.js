const { verifyToken } = require("../config/jwt");
const User = require("../models/User");

/**
 * Auth middleware — verifies JWT and loads user.
 * Attaches req.user with the verified user document.
 * All streak routes require this middleware.
 * Rejects tokens that carry a `purpose` claim (so a reset token can't be used as a login token).
 */
exports.protect = async (req, res, next) => {
  try {
    let token;

    // Get token from Authorization header
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      const err = new Error("Please log in to continue.");
      err.code = "UNAUTHENTICATED";
      err.statusCode = 401;
      return res
        .status(401)
        .json({
          success: false,
          code: "UNAUTHENTICATED",
          message: err.message,
        });
    }

    // Verify token
    const decoded = verifyToken(token);

    // Reject tokens that carry a purpose claim (reset tokens are not login tokens)
    if (decoded.purpose) {
      return res.status(400).json({
        success: false,
        code: "INVALID_TOKEN",
        message: "This token cannot be used for authentication.",
      });
    }

    // Attach user to request (excludes passwordHash)
    req.user = await User.findById(decoded.id).select("-passwordHash");

    if (!req.user) {
      const err = new Error("User not found.");
      err.code = "UNAUTHENTICATED";
      err.statusCode = 401;
      return res
        .status(401)
        .json({
          success: false,
          code: "UNAUTHENTICATED",
          message: err.message,
        });
    }

    // Only process if user is active
    if (!req.user.isActive) {
      const err = new Error("Your account is disabled.");
      err.code = "USER_DISABLED";
      err.statusCode = 403;
      return res
        .status(403)
        .json({ success: false, code: "USER_DISABLED", message: err.message });
    }

    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError") {
      const err = new Error("Invalid token.");
      err.code = "INVALID_TOKEN";
      err.statusCode = 401;
      return res
        .status(401)
        .json({ success: false, code: "INVALID_TOKEN", message: err.message });
    }
    if (error.name === "TokenExpiredError") {
      const err = new Error("Token expired.");
      err.code = "TOKEN_EXPIRED";
      err.statusCode = 401;
      return res
        .status(401)
        .json({ success: false, code: "TOKEN_EXPIRED", message: err.message });
    }
    next(error);
  }
};

/**
 * Optional: restrict to specific roles
 */
exports.restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      const err = new Error(
        "You do not have permission to perform this action.",
      );
      err.code = "FORBIDDEN";
      err.statusCode = 403;
      return res
        .status(403)
        .json({ success: false, code: "FORBIDDEN", message: err.message });
    }
    next();
  };
};
