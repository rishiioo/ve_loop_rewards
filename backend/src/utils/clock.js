// Core time helper — single source of truth for all streak time decisions.
// In production: returns new Date() (server time).
// In dev only (NODE_ENV !== 'production' + ENABLE_DEV_DEV_TIME_TRAVEL=true):
//   A protected dev route (POST /api/dev/time-travel) can advance an offset,
//   and POST /api/dev/time-reset clears it.
// All business logic in services/streak.service.js uses only clock.now().
// Never use client-supplied timestamps.

let devOffset = null

exports.now = () => {
  if (
    process.env.NODE_ENV !== 'production' &&
    process.env.ENABLE_DEV_TIME_TRAVEL === 'true' &&
    devOffset != null
  ) {
    return new Date(Date.now() + devOffset)
  }
  return new Date()
}

exports.setDevOffset = (offsetMs) => {
  devOffset = offsetMs
}

exports.clearDevOffset = () => {
  devOffset = null
}