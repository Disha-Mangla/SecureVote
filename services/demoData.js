const Election = require("../models/Election");
const Candidate = require("../models/Candidate");
const User = require("../models/User");

async function ensureDemoElection() {
  let adminUser = await User.findOne({ role: "admin" });
  if (!adminUser) {
    adminUser = await User.create({
      name: "Demo Admin",
      email: "admin@securevote.local",
      password: "Admin@123",
      role: "admin",
    });
  }

  const existingElection = await Election.findOne().sort({ createdAt: -1 });

  if (existingElection) {
    let candidates = await Candidate.find({ election: existingElection._id }).sort({ createdAt: 1 });

    if (!candidates.length) {
      candidates = [
        await Candidate.create({
          election: existingElection._id,
          name: "Demo Candidate",
          party: "People's Alliance",
          symbol: "🗳️",
          description: "A sample candidate so the voting flow is immediately usable.",
        }),
      ];
    }

    return { election: existingElection, candidates };
  }

  const now = new Date();
  const startDate = new Date(now);
  startDate.setDate(startDate.getDate() - 1);

  const endDate = new Date(now);
  endDate.setDate(endDate.getDate() + 7);

  const election = await Election.create({
    createdBy: adminUser._id,
    title: "Demo Municipal Election",
    description: "A ready-to-use sample election for testing the citizen voting experience.",
    startDate,
    endDate,
    status: "active",
  });

  const candidates = [
    await Candidate.create({
      election: election._id,
      name: "Aarav Sharma",
      party: "People's Alliance",
      symbol: "🗳️",
      description: "Focused on transparent local governance and digital services.",
    }),
    await Candidate.create({
      election: election._id,
      name: "Meera Iyer",
      party: "Citizens' Voice",
      symbol: "🌿",
      description: "Committed to public welfare, education, and clean administration.",
    }),
  ];

  return { election, candidates };
}

module.exports = { ensureDemoElection };
