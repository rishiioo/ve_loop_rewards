const AuditLog = require("../models/AuditLog");

/**
 * Log an audit event.
 * session is optional — pass one only if the log must commit/rollback with a transaction.
 * Audit logging must never break the main flow, so failures are swallowed (and printed).
 */
exports.log = async (event, userId, details = {}, session) => {
  try {
    await AuditLog.create(
      [{ userId, event, details }],
      session ? { session } : undefined,
    );
  } catch (error) {
    console.error("Audit log failed:", error.message);
  }
};
