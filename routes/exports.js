// ──────────────────────────────────────────────
// 📦 Export Routes — CSV Downloads
// ──────────────────────────────────────────────
const express = require("express");
const Election = require("../models/Election");
const Candidate = require("../models/Candidate");
const Vote = require("../models/Vote");
const AuditLog = require("../models/AuditLog");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

// ── Helper: Convert array of objects to CSV string ──
function toCSV(headers, rows) {
  const escape = (val) => {
    if (val == null) return "";
    const str = String(val);
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headerLine = headers.map((h) => escape(h.label || h)).join(",");
  const dataLines = rows.map((row) =>
    headers.map((h) => escape(row[h.key])).join(",")
  );

  return [headerLine, ...dataLines].join("\n");
}

// ──────────────────────────────────────────────
// 📥 GET /api/exports/results/:electionId — Export election results CSV
// ──────────────────────────────────────────────
router.get("/results/:electionId", protect, async (req, res) => {
  try {
    const election = await Election.findById(req.params.electionId);
    if (!election) {
      return res.status(404).json({ message: "Election not found" });
    }

    // Get vote counts grouped by candidate
    const voteCounts = await Vote.aggregate([
      { $match: { election: election._id } },
      { $group: { _id: "$candidate", votes: { $sum: 1 } } },
    ]);

    const countMap = {};
    voteCounts.forEach((vc) => {
      countMap[vc._id.toString()] = vc.votes;
    });

    const candidates = await Candidate.find({ election: req.params.electionId });
    const totalVotes = voteCounts.reduce((sum, vc) => sum + vc.votes, 0);

    const rows = candidates
      .map((c) => ({
        name: c.name,
        party: c.party || "Independent",
        symbol: c.symbol || "📋",
        votes: countMap[c._id.toString()] || 0,
        percentage:
          totalVotes > 0
            ? ((countMap[c._id.toString()] || 0) / totalVotes * 100).toFixed(1)
            : "0.0",
      }))
      .sort((a, b) => b.votes - a.votes);

    // Add a summary row
    rows.push({
      name: "TOTAL",
      party: "",
      symbol: "",
      votes: totalVotes,
      percentage: "100.0",
    });

    const headers = [
      { key: "name", label: "Candidate Name" },
      { key: "party", label: "Party" },
      { key: "symbol", label: "Symbol" },
      { key: "votes", label: "Votes" },
      { key: "percentage", label: "Percentage (%)" },
    ];

    const csv = toCSV(headers, rows);

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${election.title.replace(/[^a-zA-Z0-9]/g, "_")}_results.csv"`
    );
    res.send(csv);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ──────────────────────────────────────────────
// 📥 GET /api/exports/voters — Export voter list (admin only)
// ──────────────────────────────────────────────
router.get("/voters", protect, authorize("admin"), async (req, res) => {
  try {
    const User = require("../models/User");
    const voters = await User.find({ role: "citizen" }).select(
      "name email mobile state district constituency"
    );

    const headers = [
      { key: "name", label: "Name" },
      { key: "email", label: "Email" },
      { key: "mobile", label: "Mobile" },
      { key: "state", label: "State" },
      { key: "district", label: "District" },
      { key: "constituency", label: "Constituency" },
    ];

    const rows = voters.map((v) => ({
      name: v.name,
      email: v.email,
      mobile: v.mobile || "",
      state: v.state || "",
      district: v.district || "",
      constituency: v.constituency || "",
    }));

    const csv = toCSV(headers, rows);

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="securevote_voters_${new Date().toISOString().split("T")[0]}.csv"`
    );
    res.send(csv);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ──────────────────────────────────────────────
// 📥 GET /api/exports/audit-logs — Export audit logs CSV (admin only)
// ──────────────────────────────────────────────
router.get("/audit-logs", protect, authorize("admin"), async (req, res) => {
  try {
    const logs = await AuditLog.find({})
      .populate("admin", "name email")
      .sort({ createdAt: -1 })
      .limit(1000);

    const headers = [
      { key: "date", label: "Date" },
      { key: "adminName", label: "Admin Name" },
      { key: "adminEmail", label: "Admin Email" },
      { key: "action", label: "Action" },
      { key: "resourceType", label: "Resource" },
      { key: "details", label: "Details" },
    ];

    const rows = logs.map((log) => ({
      date: new Date(log.createdAt).toISOString(),
      adminName: log.admin?.name || "Unknown",
      adminEmail: log.admin?.email || "Unknown",
      action: log.action,
      resourceType: log.resourceType,
      details: log.details || "",
    }));

    const csv = toCSV(headers, rows);

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="securevote_audit_logs_${new Date().toISOString().split("T")[0]}.csv"`
    );
    res.send(csv);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

module.exports = router;
