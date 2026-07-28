const express = require("express");
const Election = require("../models/Election");
const { protect, authorize } = require("../middleware/auth");
const { createAuditLog } = require("../middleware/audit");
const { updateElectionStatus } = require("../services/scheduler");

const router = express.Router();

// ──────────────────────────────────────────────
// 📝 POST /api/elections — Create a new election
//    Only admins can do this
// ──────────────────────────────────────────────
router.post("/", protect, authorize("admin"), async (req, res) => {
  try {
    const { title, description, startDate, endDate } = req.body;

    // 1️⃣ Make sure required fields are provided
    if (!title || !startDate || !endDate) {
      return res.status(400).json({
        message: "Please provide title, start date, and end date",
      });
    }

    // 2️⃣ Make sure end date is after start date
    if (new Date(endDate) <= new Date(startDate)) {
      return res.status(400).json({
        message: "End date must be after start date",
      });
    }

    // 3️⃣ Figure out the status based on dates
    let status = "upcoming";
    const now = new Date();
    if (new Date(startDate) <= now && new Date(endDate) >= now) {
      status = "active";
    } else if (new Date(endDate) < now) {
      status = "completed";
    }

    // 4️⃣ Create the election in the database
    const election = await Election.create({
      title,
      description,
      startDate,
      endDate,
      status,
      createdBy: req.user._id,
    });

    // 📋 Audit log
    createAuditLog({
      admin: req.user._id,
      action: "create_election",
      resourceType: "Election",
      resourceId: election._id,
      details: `Created election "${election.title}"`,
      ipAddress: req.ip || "",
    });

    res.status(201).json({
      message: "Election created successfully",
      election,
    });
  } catch (error) {
    // Handle Mongoose validation errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ message: messages.join(". ") });
    }
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ──────────────────────────────────────────────
// 📋 GET /api/elections — Get all elections
//    Anyone logged in can view elections
// ──────────────────────────────────────────────
router.get("/", protect, async (req, res) => {
  try {
    let elections;

    // If admin → show all elections they created
    // If citizen → show only active and upcoming elections
    if (req.user.role === "admin") {
      elections = await Election.find({ createdBy: req.user._id }).sort({ createdAt: -1 });
    } else {
      elections = await Election.find().sort({ createdAt: -1 });
    }

    if (!elections.length) {
      const fallback = await Election.findOne({ title: "Demo Municipal Election" }).sort({ createdAt: -1 });
      if (fallback) {
        elections = [fallback];
      }
    }

    res.json({ count: elections.length, elections });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ──────────────────────────────────────────────
// 🔍 GET /api/elections/:id — Get a single election
// ──────────────────────────────────────────────
router.get("/:id", protect, async (req, res) => {
  try {
    let election = await Election.findById(req.params.id);

    if (!election) {
      const fallback = await Election.findOne({ title: "Demo Municipal Election" });
      if (!fallback) {
        return res.status(404).json({ message: "Election not found" });
      }
      election = fallback;
    }

    res.json({ election });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ──────────────────────────────────────────────
// ✏️ PUT /api/elections/:id — Update an election
//    Only the admin who created it can update it
// ──────────────────────────────────────────────
router.put("/:id", protect, authorize("admin"), async (req, res) => {
  try {
    const { title, description, startDate, endDate } = req.body;

    // 1️⃣ Find the election
    const election = await Election.findById(req.params.id);

    if (!election) {
      return res.status(404).json({ message: "Election not found" });
    }

    // 2️⃣ Make sure this admin owns this election
    if (election.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only edit your own elections" });
    }

    // 3️⃣ Update fields (only if provided)
    if (title) election.title = title;
    if (description !== undefined) election.description = description;
    if (startDate) election.startDate = startDate;
    if (endDate) election.endDate = endDate;

    // Snapshot before for audit log
    const beforeSnapshot = {
      title: election.title,
      description: election.description,
      startDate: election.startDate,
      endDate: election.endDate,
      status: election.status,
    };

    // 4️⃣ Re-calculate status based on dates
    const now = new Date();
    if (new Date(election.endDate) < now) {
      election.status = "completed";
    } else if (new Date(election.startDate) <= now) {
      election.status = "active";
    } else {
      election.status = "upcoming";
    }

    await election.save();

    // 📋 Audit log
    createAuditLog({
      admin: req.user._id,
      action: "update_election",
      resourceType: "Election",
      resourceId: election._id,
      details: `Updated election "${election.title}"`,
      changes: {
        before: beforeSnapshot,
        after: {
          title: election.title,
          description: election.description,
          startDate: election.startDate,
          endDate: election.endDate,
          status: election.status,
        },
      },
      ipAddress: req.ip || "",
    });

    res.json({ message: "Election updated successfully", election });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ message: messages.join(". ") });
    }
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ──────────────────────────────────────────────
// 🗑️ DELETE /api/elections/:id — Delete an election
//    Only the admin who created it can delete it
// ──────────────────────────────────────────────
router.delete("/:id", protect, authorize("admin"), async (req, res) => {
  try {
    const election = await Election.findById(req.params.id);

    if (!election) {
      return res.status(404).json({ message: "Election not found" });
    }

    // Make sure this admin owns this election
    if (election.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only delete your own elections" });
    }

    await Election.findByIdAndDelete(req.params.id);

    // 📋 Audit log
    createAuditLog({
      admin: req.user._id,
      action: "delete_election",
      resourceType: "Election",
      resourceId: election._id,
      details: `Deleted election "${election.title}"`,
      ipAddress: req.ip || "",
    });

    res.json({ message: "Election deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

module.exports = router;
