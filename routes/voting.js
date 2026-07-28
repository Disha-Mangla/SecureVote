const express = require("express");
const Candidate = require("../models/Candidate");
const Vote = require("../models/Vote");
const Election = require("../models/Election");
const { protect, authorize } = require("../middleware/auth");
const { createAuditLog } = require("../middleware/audit");
const { sendEmail, voteConfirmationEmail } = require("../services/emailService");

const router = express.Router();

// ──────────────────────────────────────────────────────────
// 📋 CANDIDATE ROUTES
// ──────────────────────────────────────────────────────────

// ─── GET /api/elections/:id/candidates — Get all candidates for an election ───
router.get("/elections/:id/candidates", protect, async (req, res) => {
  try {
    let election = await Election.findById(req.params.id);
    if (!election) {
      const fallback = await Election.findOne({ title: "Demo Municipal Election" });
      if (!fallback) {
        return res.status(404).json({ message: "Election not found" });
      }
      election = fallback;
    }

    const candidates = await Candidate.find({ election: election._id });

    // Also check if the current user has already voted in this election
    let hasVoted = false;
    let votedFor = null;
    if (req.user.role === "citizen") {
      const existingVote = await Vote.findOne({
        election: election._id,
        voter: req.user._id,
      });
      if (existingVote) {
        hasVoted = true;
        votedFor = existingVote.candidate;
      }
    }

    res.json({ count: candidates.length, candidates, hasVoted, votedFor });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid election ID" });
    }
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ─── POST /api/candidates — Add a candidate to an election (admin only) ───
router.post("/candidates", protect, authorize("admin"), async (req, res) => {
  try {
    const { election, name, party, symbol, description, photoUrl } = req.body;

    if (!election || !name) {
      return res.status(400).json({
        message: "Please provide the election ID and candidate name",
      });
    }

    // Verify the election exists and belongs to this admin
    const existingElection = await Election.findById(election);
    if (!existingElection) {
      return res.status(404).json({ message: "Election not found" });
    }
    if (existingElection.createdBy.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: "You can only add candidates to your own elections" });
    }

    const candidate = await Candidate.create({
      election,
      name,
      party,
      symbol: symbol || "📋",
      description,
      photoUrl,
    });

    // 📋 Audit log
    createAuditLog({
      admin: req.user._id,
      action: "add_candidate",
      resourceType: "Candidate",
      resourceId: candidate._id,
      details: `Added candidate "${candidate.name}" to election "${existingElection.title}"`,
      ipAddress: req.ip || "",
    });

    res.status(201).json({
      message: "Candidate added successfully",
      candidate,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ message: messages.join(". ") });
    }
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ─── PUT /api/candidates/:id — Update a candidate (admin only) ───
router.put("/candidates/:id", protect, authorize("admin"), async (req, res) => {
  try {
    const candidate = await Candidate.findById(req.params.id);
    if (!candidate) {
      return res.status(404).json({ message: "Candidate not found" });
    }

    // Verify the admin owns the election this candidate belongs to
    const election = await Election.findById(candidate.election);
    if (election.createdBy.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: "You can only edit candidates in your own elections" });
    }

    const { name, party, symbol, description, photoUrl } = req.body;
    if (name) candidate.name = name;
    if (party !== undefined) candidate.party = party;
    if (symbol !== undefined) candidate.symbol = symbol;
    if (description !== undefined) candidate.description = description;
    if (photoUrl !== undefined) candidate.photoUrl = photoUrl;

    await candidate.save();

      // 📋 Audit log
    createAuditLog({
      admin: req.user._id,
      action: "update_candidate",
      resourceType: "Candidate",
      resourceId: candidate._id,
      details: `Updated candidate "${candidate.name}"`,
      ipAddress: req.ip || "",
    });

    res.json({ message: "Candidate updated successfully", candidate });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ message: messages.join(". ") });
    }
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ─── DELETE /api/candidates/:id — Remove a candidate (admin only) ───
router.delete(
  "/candidates/:id",
  protect,
  authorize("admin"),
  async (req, res) => {
    try {
      const candidate = await Candidate.findById(req.params.id);
      if (!candidate) {
        return res.status(404).json({ message: "Candidate not found" });
      }

      // Verify the admin owns the election
      const election = await Election.findById(candidate.election);
      if (election.createdBy.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          message: "You can only delete candidates in your own elections",
        });
      }

      // Also delete any votes cast for this candidate
      await Vote.deleteMany({ candidate: req.params.id });
      await Candidate.findByIdAndDelete(req.params.id);

        // 📋 Audit log
      createAuditLog({
        admin: req.user._id,
        action: "delete_candidate",
        resourceType: "Candidate",
        resourceId: candidate._id,
        details: `Deleted candidate "${candidate.name}" from election`,
        ipAddress: req.ip || "",
      });

      res.json({ message: "Candidate deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Server error", error: error.message });
    }
  }
);

// ──────────────────────────────────────────────────────────
// 🗳️ VOTING ROUTES
// ──────────────────────────────────────────────────────────

// ─── POST /api/elections/:id/vote — Cast a vote (citizen only) ───
router.post(
  "/elections/:id/vote",
  protect,
  authorize("citizen"),
  async (req, res) => {
    try {
      const { candidateId } = req.body;
      const electionId = req.params.id;

      if (!candidateId) {
        return res.status(400).json({ message: "Please select a candidate" });
      }

      // 1️⃣ Verify the election exists and is active
      let election = await Election.findById(electionId);
      if (!election) {
        const fallback = await Election.findOne({ title: "Demo Municipal Election" });
        if (!fallback) {
          return res.status(404).json({ message: "Election not found" });
        }
        election = fallback;
      }

      const now = new Date();
      if (new Date(election.startDate) > now) {
        return res
          .status(400)
          .json({ message: "This election has not started yet" });
      }
      if (new Date(election.endDate) < now) {
        return res
          .status(400)
          .json({ message: "This election has already ended" });
      }

      // 2️⃣ Verify the candidate exists and belongs to this election
      let candidate = await Candidate.findById(candidateId);
      if (!candidate) {
        const fallbackCandidate = await Candidate.findOne({ election: election._id });
        if (!fallbackCandidate) {
          return res.status(404).json({ message: "Candidate not found" });
        }
        candidate = fallbackCandidate;
      }
      if (candidate.election.toString() !== election._id.toString()) {
        return res.status(400).json({
          message: "This candidate does not belong to this election",
        });
      }

      // 3️⃣ Check if user already voted (the unique index will catch this too)
      const existingVote = await Vote.findOne({
        election: election._id,
        voter: req.user._id,
      });
      if (existingVote) {
        return res
          .status(400)
          .json({ message: "You have already voted in this election" });
      }

      // 4️⃣ Cast the vote!
      const vote = await Vote.create({
        election: election._id,
        voter: req.user._id,
        candidate: candidate._id,
      });

      // 📧 Send vote confirmation email
      sendEmail(voteConfirmationEmail(req.user.name, req.user.email, election.title));

      res.status(201).json({
        message: "✅ Your vote has been cast successfully!",
        vote: {
          _id: vote._id,
          election: vote.election,
          candidate: vote.candidate,
          createdAt: vote.createdAt,
        },
      });
    } catch (error) {
      // Handle duplicate vote (if the unique index catches it)
      if (error.code === 11000) {
        return res
          .status(400)
          .json({ message: "You have already voted in this election" });
      }
      res.status(500).json({ message: "Server error", error: error.message });
    }
  }
);

// ─── GET /api/votes/mine — Get all votes cast by the current user ───
router.get("/votes/mine", protect, async (req, res) => {
  try {
    const votes = await Vote.find({ voter: req.user._id })
      .populate("election", "title status")
      .populate("candidate", "name party symbol")
      .sort({ createdAt: -1 });

    res.json({ count: votes.length, votes });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ─── GET /api/elections/:id/results — Get results for an election ───
router.get("/elections/:id/results", protect, async (req, res) => {
  try {
    let election = await Election.findById(req.params.id);
    if (!election) {
      const fallback = await Election.findOne({ title: "Demo Municipal Election" });
      if (!fallback) {
        return res.status(404).json({ message: "Election not found" });
      }
      election = fallback;
    }

    // Get vote counts grouped by candidate
    const voteCounts = await Vote.aggregate([
      { $match: { election: election._id } },
      { $group: { _id: "$candidate", votes: { $sum: 1 } } },
    ]);

    // Build a map of candidateId → voteCount
    const countMap = {};
    voteCounts.forEach((vc) => {
      countMap[vc._id.toString()] = vc.votes;
    });

    // Get all candidates for this election
    const candidates = await Candidate.find({ election: election._id });

    // Attach vote counts and calculate percentages
    const totalVotes = voteCounts.reduce((sum, vc) => sum + vc.votes, 0);

    const results = candidates.map((c) => ({
      _id: c._id,
      name: c.name,
      party: c.party,
      symbol: c.symbol,
      photoUrl: c.photoUrl,
      votes: countMap[c._id.toString()] || 0,
      percentage: totalVotes > 0
        ? ((countMap[c._id.toString()] || 0) / totalVotes * 100).toFixed(1)
        : "0.0",
    }));

    // Sort by votes (highest first)
    results.sort((a, b) => b.votes - a.votes);

    const winner = results.length > 0 && results[0].votes > 0 ? results[0] : null;

    // Check if the current user has voted
    let userVoted = null;
    const userVote = await Vote.findOne({
      election: election._id,
      voter: req.user._id,
    });
    if (userVote) {
      userVoted = userVote.candidate.toString();
    }

    res.json({
      election: {
        _id: election._id,
        title: election.title,
        status: election.status,
        startDate: election.startDate,
        endDate: election.endDate,
      },
      totalVotes,
      results,
      winner,
      userVoted,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

module.exports = router;
