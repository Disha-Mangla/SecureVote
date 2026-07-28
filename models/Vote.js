const mongoose = require("mongoose");

// ──────────────────────────────────────────────
// 📋 Vote Schema
// ──────────────────────────────────────────────
const voteSchema = new mongoose.Schema(
  {
    // 🗳️ Which election was this vote cast in?
    election: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Election",
      required: [true, "Vote must belong to an election"],
    },

    // 👤 Who cast this vote?
    voter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Vote must belong to a user"],
    },

    // ✅ Who did they vote for?
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Candidate",
      required: [true, "Vote must belong to a candidate"],
    },
  },
  { timestamps: true }
);

// ──────────────────────────────────────────────
// 🔒 UNIQUE CONSTRAINT: One vote per voter per election
// ──────────────────────────────────────────────
// This prevents double voting — a user can only vote once in each election
voteSchema.index({ election: 1, voter: 1 }, { unique: true });

// Also index by voter for quick "my votes" lookup
voteSchema.index({ voter: 1 });

// ──────────────────────────────────────────────
// 🏗️ Create the model
// ──────────────────────────────────────────────
const Vote = mongoose.model("Vote", voteSchema);

module.exports = Vote;
