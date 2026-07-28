// ──────────────────────────────────────────────
// ⏰ Scheduler Service — Auto-Update Election Statuses
// ──────────────────────────────────────────────
const cron = require("node-cron");
const Election = require("../models/Election");

// ── Helper: Update individual election status based on dates ──
async function updateElectionStatus(election) {
  const now = new Date();
  const start = new Date(election.startDate);
  const end = new Date(election.endDate);

  let newStatus = election.status;

  if (end < now && election.status !== "completed") {
    newStatus = "completed";
  } else if (start <= now && end >= now && election.status !== "active") {
    newStatus = "active";
  } else if (start > now && election.status !== "upcoming") {
    newStatus = "upcoming";
  }

  if (newStatus !== election.status) {
    election.status = newStatus;
    await election.save();
    console.log(`⏰ Election "${election.title}" → ${newStatus}`);
    return true;
  }
  return false;
}

// ── Run the update on all elections ──────────
async function updateAllElectionStatuses() {
  try {
    const elections = await Election.find({});
    let updatedCount = 0;

    for (const election of elections) {
      const changed = await updateElectionStatus(election);
      if (changed) updatedCount++;
    }

    if (updatedCount > 0) {
      console.log(`⏰ Status updater: ${updatedCount} election(s) updated`);
    }
  } catch (error) {
    console.error("⏰ Status updater error:", error.message);
  }
}

// ── Run every minute ⏱️ ──────────────────────
function startScheduler() {
  // Run every minute to check for status changes
  cron.schedule("* * * * *", () => {
    updateAllElectionStatuses();
  });

  console.log("⏰ Status scheduler started (runs every minute)");

  // Also run immediately on start
  updateAllElectionStatuses();
}

module.exports = {
  startScheduler,
  updateAllElectionStatuses,
  updateElectionStatus,
};
