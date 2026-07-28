const express = require("express");
const Election = require("../models/Election");
const Candidate = require("../models/Candidate");
const Vote = require("../models/Vote");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

// ──────────────────────────────────────────────
// 📊 GET /api/analytics/turnout — Voter turnout stats
// ──────────────────────────────────────────────
router.get("/turnout", protect, async (req, res) => {
  try {
    const elections = await Election.find({});
    const totalVoters = await User.countDocuments({ role: "citizen" });

    const turnoutData = await Promise.all(
      elections.map(async (election) => {
        const voteCount = await Vote.countDocuments({ election: election._id });
        const candidates = await Candidate.countDocuments({ election: election._id });

        return {
          _id: election._id,
          title: election.title,
          status: election.status,
          startDate: election.startDate,
          endDate: election.endDate,
          voteCount,
          candidateCount: candidates,
          turnoutPercentage: totalVoters > 0
            ? ((voteCount / totalVoters) * 100).toFixed(1)
            : "0.0",
        };
      })
    );

    const totalVotesCast = turnoutData.reduce((sum, e) => sum + e.voteCount, 0);
    const activeElections = elections.filter(
      (e) => new Date(e.startDate) <= new Date() && new Date(e.endDate) >= new Date()
    ).length;

    res.json({
      totalElections: elections.length,
      totalVoters,
      totalVotesCast,
      activeElections,
      overallTurnoutPercentage:
        totalVoters > 0
          ? ((totalVotesCast / totalVoters) * 100).toFixed(1)
          : "0.0",
      elections: turnoutData,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ──────────────────────────────────────────────
// 📊 GET /api/analytics/constituency/:name — Turnout by constituency
// ──────────────────────────────────────────────
router.get("/constituency/:name", protect, async (req, res) => {
  try {
    const constituency = req.params.name;
    const voters = await User.countDocuments({
      role: "citizen",
      constituency: { $regex: new RegExp(constituency, "i") },
    });

    // Get elections relevant to this constituency (or all elections)
    const elections = await Election.find({ status: { $in: ["active", "completed"] } });
    const electionData = await Promise.all(
      elections.map(async (election) => {
        const voteCount = await Vote.countDocuments({ election: election._id });
        return {
          _id: election._id,
          title: election.title,
          status: election.status,
          voteCount,
          voterCount: voters,
        };
      })
    );

    res.json({
      constituency,
      voterCount: voters,
      elections: electionData,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ──────────────────────────────────────────────
// 📋 GET /api/audit-logs — View audit logs (admin only)
// ──────────────────────────────────────────────
router.get("/audit-logs", protect, authorize("admin"), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const logs = await AuditLog.find({})
      .populate("admin", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await AuditLog.countDocuments({});

    res.json({
      count: logs.length,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      logs,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ──────────────────────────────────────────────
// 📋 GET /api/audit-logs/recent — Last 10 logs for dashboard widget
// ──────────────────────────────────────────────
router.get("/audit-logs/recent", protect, authorize("admin"), async (req, res) => {
  try {
    const logs = await AuditLog.find({})
      .populate("admin", "name email")
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({ logs });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ──────────────────────────────────────────────
// ✅ GET /api/eligibility/:electionId — Check voter eligibility
// ──────────────────────────────────────────────
router.get("/eligibility/:electionId", protect, async (req, res) => {
  try {
    let election = await Election.findById(req.params.electionId);
    if (!election) {
      const fallback = await Election.findOne({ title: "Demo Municipal Election" });
      if (!fallback) {
        return res.status(404).json({ message: "Election not found" });
      }
      election = fallback;
    }

    const user = req.user;
    const issues = [];

    // 1️⃣ Age check: Must be 18+
    const dob = user.dateOfBirth;
    const calculateAge = (birthDate) =>
      Math.floor((new Date() - new Date(birthDate)) / (365.25 * 24 * 60 * 60 * 1000));

    if (dob) {
      const age = calculateAge(dob);
      if (age < 18) {
        issues.push(`You must be at least 18 years old to vote (current age: ${age})`);
      }
    } else {
      issues.push("Date of birth is required to verify age eligibility");
    }

    // 2️⃣ Already voted check
    const existingVote = await Vote.findOne({
      election: election._id,
      voter: user._id,
    });
    if (existingVote) {
      issues.push("You have already voted in this election");
    }

    // 3️⃣ Election status check
    const now = new Date();
    if (new Date(election.startDate) > now) {
      issues.push("This election has not started yet");
    }
    if (new Date(election.endDate) < now) {
      issues.push("This election has already ended");
    }

    res.json({
      eligible: issues.length === 0,
      issues,
      election: {
        _id: election._id,
        title: election.title,
        status: election.status,
        startDate: election.startDate,
        endDate: election.endDate,
      },
      voterAge: dob ? calculateAge(dob) : null,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid election ID" });
    }
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

module.exports = router;
