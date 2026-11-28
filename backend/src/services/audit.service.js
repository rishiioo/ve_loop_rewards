const AuditLog = require('../models/AuditLog')

/**
 * Log an audit event.
 * session is optional — if not provided, the log is written outside a transaction.
 */
exports.log = async (event, userId, details, session) => {
  const logEntry = new AuditLog({
    userId,
    event,
    details,
  })

  if (session) {
    await logEntry.save({ session })
  } else {
    await logEntry.save()
  }
}