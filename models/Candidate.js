const mongoose = require("mongoose");

// ──────────────────────────────────────────────
// 📋 Candidate Schema
// ──────────────────────────────────────────────
const candidateSchema = new mongoose.Schema(
  {
    // 🗳️ Which election is this candidate running in?
    election: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Election",
      required: [true, "Candidate must belong to an election"],
    },

    // 👤 Candidate's full name
    name: {
      type: String,
      required: [true, "Please provide the candidate's name"],
      trim: true,
      maxlength: [100, "Name cannot be more than 100 characters"],
    },

    // 🏛️ Political party (if applicable)
    party: {
      type: String,
      trim: true,
      maxlength: [100, "Party name cannot be more than 100 characters"],
    },

    // 🔵 Party symbol / icon (emoji or image URL)
    symbol: {
      type: String,
      trim: true,
      default: "📋",
    },

    // 📖 Brief description / manifesto
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot be more than 500 characters"],
    },

    // 🖼️ Candidate photo URL
    photoUrl: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// Index for fast lookup
candidateSchema.index({ election: 1 });

// ──────────────────────────────────────────────
// 🏗️ Create the model
// ──────────────────────────────────────────────
const Candidate = mongoose.model("Candidate", candidateSchema);

module.exports = Candidate;
