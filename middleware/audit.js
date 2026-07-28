// ──────────────────────────────────────────────
// 📋 Audit Log Middleware
// ──────────────────────────────────────────────
// Tracks admin actions by creating AuditLog entries.
// Use this after any admin CRUD operation.
const AuditLog = require("../models/AuditLog");

// ── Create an audit log entry ─────────────────
async function createAuditLog({
  admin,
  action,
  resourceType,
  resourceId = null,
  details = "",
  changes = null,
  ipAddress = "",
}) {
  try {
    await AuditLog.create({
      admin,
      action,
      resourceType,
      resourceId,
      details,
      changes,
      ipAddress,
    });
  } catch (error) {
    console.error("❌ Audit log error:", error.message);
    // Don't throw — audit logging should never break the main operation
  }
}

// ── Middleware factory: log after route handler ──
function audit(action, resourceType) {
  return async (req, res, next) => {
    // Store original json method to intercept the response
    const originalJson = res.json.bind(res);

    res.json = function (body) {
      // Only log on success (status 2xx)
      if (res.statusCode >= 200 && res.statusCode < 300) {
        let resourceId = null;

        // Try to extract resource ID from response
        if (body?.election?._id) resourceId = body.election._id;
        else if (body?.candidate?._id) resourceId = body.candidate._id;
        else if (req.params?.id) resourceId = req.params.id;

        createAuditLog({
          admin: req.user?._id,
          action,
          resourceType,
          resourceId,
          details: body?.message || `${action} successful`,
          ipAddress: req.ip || req.connection?.remoteAddress || "",
        });
      }

      return originalJson(body);
    };

    next();
  };
}

module.exports = { createAuditLog, audit };
