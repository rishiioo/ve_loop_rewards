// Core time helper — single source of truth for all streak time decisions.
// In production: returns new Date() (server time).
// In dev only (NODE_ENV !== 'production' + ENABLE_DEV_TIME_TRAVEL=true):
//   POST /api/dev/time-travel advances an offset, POST /api/dev/time-reset clears it.
// All business logic in services/streak.service.js uses only clock.now().
// Never use client-supplied timestamps.

let devOffset = 0;

const timeTravelEnabled = () =>
  process.env.NODE_ENV !== "production" &&
  process.env.ENABLE_DEV_TIME_TRAVEL === "true";

exports.timeTravelEnabled = timeTravelEnabled;

exports.now = () => {
  if (timeTravelEnabled() && devOffset !== 0) {
    return new Date(Date.now() + devOffset);
  }
  return new Date();
};

exports.getDevOffset = () => devOffset;

exports.setDevOffset = (offsetMs) => {
  devOffset = offsetMs;
};

exports.clearDevOffset = () => {
  devOffset = 0;
};
