const { body, validationResult } = require("express-validator");

/**
 * Runs after the validation chains: turns validation errors into a clean 400 response.
 */
exports.handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  const first = errors.array()[0];
  return res.status(400).json({
    success: false,
    code: "VALIDATION_ERROR",
    message: first.msg,
    errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
  });
};

/**
 * Register validation
 */
exports.registerValidate = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ max: 80 })
    .withMessage("Name is too long"),
  body("email")
    .isEmail()
    .withMessage("Valid email required")
    .normalizeEmail({ gmail_remove_dots: false }),
  body("password")
    .isString()
    .isLength({ min: 6, max: 128 })
    .withMessage("Password must be at least 6 characters"),
  exports.handleValidation,
];

/**
 * Login validation
 */
exports.loginValidate = [
  body("email")
    .isEmail()
    .withMessage("Valid email required")
    .normalizeEmail({ gmail_remove_dots: false }),
  body("password").isString().notEmpty().withMessage("Password is required"),
  exports.handleValidation,
];

/**
 * Claim validation — only an optional `day` hint and an optional idempotencyKey are accepted.
 * Amount / currency / reward fields sent by the client are ignored entirely.
 */
exports.claimValidate = [
  body("day")
    .optional({ nullable: true })
    .isInt({ min: 1, max: 365 })
    .withMessage("day must be a positive integer")
    .toInt(),
  body("idempotencyKey")
    .optional({ nullable: true })
    .isString()
    .isLength({ max: 128 })
    .withMessage("Invalid idempotencyKey"),
  exports.handleValidation,
];
