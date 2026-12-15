require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const morgan = require("morgan");
const xss = require("xss-clean");
const mongoSanitize = require("express-mongo-sanitize");

const app = express();

// Needed when running behind a proxy (Render / Railway / Vercel) so rate limiting sees real IPs
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

// Security headers + CORS
app.use(helmet());

// Allowed browser origins: the configured FRONTEND_URL (comma-separated list allowed),
// every Vercel deployment of this project (production alias + per-deploy preview URLs),
// and localhost for local development.
const allowlist = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""))
  .filter(Boolean);

const LOCAL_HOST = /^http:\/\/localhost:(3000|3001)$/;

function isOriginAllowed(origin) {
  if (!origin) return true; // same-origin / non-browser clients (curl, server-to-server)
  const normalized = origin.replace(/\/$/, "");
  if (allowlist.includes(normalized)) return true;
  if (LOCAL_HOST.test(normalized)) return true;
  // Vercel preview URLs that start with this project's name
  if (/^https:\/\/ve-loop-rewards[a-z0-9-]*\.vercel\.app$/.test(normalized))
    return true;
  return false;
}

app.use(
  cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin)) return callback(null, true);
      const err = new Error("Origin not allowed");
      err.statusCode = 403;
      err.code = "CORS_BLOCKED";
      return callback(err);
    },
    credentials: false,
  }),
);

// Body parsing
app.use(express.json({ limit: "10kb" }));

// Sanitization
app.use(mongoSanitize());
// xss-clean HTML-escapes strings (e.g. "<" in a password), so skip it for the auth routes
const xssClean = xss();
app.use((req, res, next) =>
  req.path.startsWith("/api/auth") ? next() : xssClean(req, res, next),
);

// Rate limiting
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === "production" ? 300 : 2000,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      code: "RATE_LIMITED",
      message: "Too many requests. Please try again later.",
    },
  }),
);

// Dev logging
if (process.env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

// Root — friendly landing so visiting http://localhost:5000 doesn't look broken.
app.get("/", (req, res) => {
  res.json({
    success: true,
    name: "VELoop Rewards API",
    docs: "/api/health",
  });
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "API is healthy" });
});

// Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/daily-streak", require("./routes/dailyStreak"));
app.use("/api/wallet", require("./routes/wallet"));

// Dev-only time travel routes (missed-day testing) — never mounted in production
if (process.env.NODE_ENV !== "production") {
  app.use("/api/dev", require("./routes/dev"));
}

// 404
app.use((req, res) => {
  res
    .status(404)
    .json({ success: false, code: "NOT_FOUND", message: "Not found" });
});

// Central error handler — never leaks MongoServerError / CastError internals
app.use((err, req, res, next) => {
  // eslint-disable-line no-unused-vars
  let status = err.statusCode || err.status || 500;
  let code =
    err.code && typeof err.code === "string" ? err.code : "SERVER_ERROR";
  let message = err.message || "Internal Server Error";

  if (err.type === "entity.parse.failed") {
    status = 400;
    code = "INVALID_JSON";
    message = "Invalid JSON body.";
  } else if (err.type === "entity.too.large") {
    status = 413;
    code = "PAYLOAD_TOO_LARGE";
    message = "Request body too large.";
  } else if (err.code === 11000) {
    status = 409;
    code = "DUPLICATE";
    message = "Duplicate entry.";
  } else if (err.name === "ValidationError") {
    status = 400;
    code = "VALIDATION_ERROR";
  } else if (err.name === "CastError") {
    status = 400;
    code = "INVALID_ID";
    message = "Invalid identifier.";
  }

  if (status >= 500) {
    console.error("⚠️ Error handler:", err.stack || err.message);
    if (process.env.NODE_ENV === "production")
      message = "Internal Server Error";
  }

  res.status(status).json({ success: false, code, message });
});

module.exports = app;
