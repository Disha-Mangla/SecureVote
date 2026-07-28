const mongoose = require("mongoose");

// ──────────────────────────────────────────────
// 📋 Audit Log Schema — Track Admin Actions
// ──────────────────────────────────────────────
const auditLogSchema = new mongoose.Schema(
  {
    // 👤 Who performed the action?
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // 🏷️ Action performed (e.g. "create_election", "delete_candidate", "update_election")
    action: {
      type: String,
      required: true,
      trim: true,
    },

    // 📦 The resource type (e.g. "Election", "Candidate", "User")
    resourceType: {
      type: String,
      required: true,
      trim: true,
    },

    // 🔗 The resource ID that was acted upon
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
    },

    // 📝 Details about what changed
    details: {
      type: String,
      trim: true,
    },

    // 📊 Before/After snapshot (for updates)
    changes: {
      before: { type: mongoose.Schema.Types.Mixed },
      after: { type: mongoose.Schema.Types.Mixed },
    },

    // 🌐 IP address of the requester
    ipAddress: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// Index for fast lookups
auditLogSchema.index({ admin: 1, createdAt: -1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ resourceType: 1 });
auditLogSchema.index({ createdAt: -1 });

const AuditLog = mongoose.model("AuditLog", auditLogSchema);

module.exports = AuditLog;
