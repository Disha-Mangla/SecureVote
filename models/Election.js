const mongoose = require("mongoose");

// ──────────────────────────────────────────────
// 📋 Election Schema — Blueprint for an Election
// ──────────────────────────────────────────────
const electionSchema = new mongoose.Schema(
  {
    // 👑 Who created this election? (reference to the admin User)
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // 📝 Election title — e.g. "General Election 2024"
    title: {
      type: String,
      required: [true, "Please provide an election title"],
      trim: true,
      maxlength: [100, "Title cannot be more than 100 characters"],
    },

    // 📖 Election description — what this election is about
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot be more than 500 characters"],
    },

    // 🗓️ When does voting start?
    startDate: {
      type: Date,
      required: [true, "Please provide a start date"],
    },

    // 🗓️ When does voting end?
    endDate: {
      type: Date,
      required: [true, "Please provide an end date"],
    },

    // 📊 Current status of the election
    // - "upcoming": Not started yet
    // - "active": Voting is open
    // - "completed": Voting has ended
    status: {
      type: String,
      enum: ["upcoming", "active", "completed"],
      default: "upcoming",
    },
  },
  { timestamps: true } // Automatically adds createdAt and updatedAt
);

// ──────────────────────────────────────────────
// 🏗️ Create the model from the schema
// ──────────────────────────────────────────────
const Election = mongoose.model("Election", electionSchema);

module.exports = Election;
