// ─────────────────────────────────────────────────────
// 📦 DEPENDENCIES
// ─────────────────────────────────────────────────────
const express = require("express");
const path = require("path");
const mongoose = require("mongoose");
const dotenv = require("dotenv");

// Load environment variables from .env file
dotenv.config();

// ─────────────────────────────────────────────────────
// 🚀 INITIALIZE EXPRESS APP
// ─────────────────────────────────────────────────────
const app = express();

// ─────────────────────────────────────────────────────
// 🛠️ MIDDLEWARE
// ─────────────────────────────────────────────────────

// Parse JSON request bodies (for API calls)
app.use(express.json());

// Parse URL-encoded form data (for HTML form submissions)
app.use(express.urlencoded({ extended: true }));

// Serve static files (CSS, JS, images) from /public
app.use(express.static(path.join(__dirname, "public")));

// ─────────────────────────────────────────────────────
// 🎨 SET UP EJS VIEW ENGINE (ready for future use!)
// ─────────────────────────────────────────────────────
// When you're ready to use dynamic templates with res.render():
//   1. Rename .html files to .ejs
//   2. Uncomment the lines below
//   3. Replace res.sendFile() with res.render()
//
// app.set("view engine", "ejs");
// app.set("views", path.join(__dirname, "views"));
//
// ─────────────────────────────────────────────────────
// 🌿 CONNECT TO MONGODB
// ─────────────────────────────────────────────────────
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/securevote";

mongoose
  .connect(MONGO_URI)
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err.message);
    console.log("⚠️  The server will still start, but database features won't work.");
    console.log("   Make sure MongoDB is running or update MONGO_URI in .env");
  });

// ─────────────────────────────────────────────────────
// 📍 ROUTES
// ─────────────────────────────────────────────────────

// ---- API Routes (for AJAX / fetch requests) ----
const authRoutes = require("./routes/auth");
app.use("/api/auth", authRoutes);

const electionRoutes = require("./routes/elections");
app.use("/api/elections", electionRoutes);

const votingRoutes = require("./routes/voting");
app.use("/api", votingRoutes);

// 📊 Analytics, Audit Logs & Voter Eligibility
const analyticsRoutes = require("./routes/analytics");
app.use("/api/analytics", analyticsRoutes);

// 📦 CSV Exports
const exportRoutes = require("./routes/exports");
app.use("/api/exports", exportRoutes);

// ---- Page Routes (serve HTML/EJS views) ----

// 🏠 Home page
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "index.html"));
});

// 👤 Citizen Login page
app.get("/citizen/login", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "citizen", "login.html"));
});

// 👤 Citizen Register page
app.get("/citizen/register", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "citizen", "register.html"));
});

// 👤 Citizen Dashboard page
app.get("/citizen/dashboard", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "citizen", "dashboard.html"));
});

// 🔐 Citizen Forgot Password page
app.get("/citizen/forgot-password", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "citizen", "forgot-password.html"));
});

// 🏛️ Admin Login page
app.get("/admin/login", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "admin", "login.html"));
});

// 🏛️ Admin Register page
app.get("/admin/register", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "admin", "register.html"));
});

// 🏛️ Admin Dashboard page
app.get("/admin/dashboard", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "admin", "dashboard.html"));
});

// 👤 Citizen Profile page
app.get(["/citizen/profile", "/citizen/profile/", "/citizen/profile.html"], (req, res) => {
  res.sendFile(path.resolve(__dirname, "views", "citizen", "profile.html"));
});

// The Digital ID is a tab on the profile page. Preserve a dedicated URL for
// dashboard links and bookmarked Digital ID pages.
app.get(["/citizen/digital-id", "/citizen/digital-id/"], (req, res) => {
  res.redirect("/citizen/profile#digital-id");
});

// 🏛️ Admin Elections page
app.get("/admin/elections", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "admin", "elections.html"));
});

// 👤 Citizen Elections page
app.get("/citizen/elections", (req, res) => {
  res.sendFile(path.resolve(__dirname, "views", "citizen", "elections.html"));
});
app.get("/citizen/elections/", (req, res) => {
  res.sendFile(path.resolve(__dirname, "views", "citizen", "elections.html"));
});

// 👤 Citizen Election details page
app.get("/citizen/elections/:id", (req, res) => {
  res.sendFile(path.resolve(__dirname, "views", "citizen", "election-details.html"));
});
app.get("/citizen/elections/:id/", (req, res) => {
  res.sendFile(path.resolve(__dirname, "views", "citizen", "election-details.html"));
});

// 👤 Citizen My Votes page
app.get("/citizen/my-votes", (req, res) => {
  res.sendFile(path.resolve(__dirname, "views", "citizen", "my-votes.html"));
});
app.get("/citizen/my-votes/", (req, res) => {
  res.sendFile(path.resolve(__dirname, "views", "citizen", "my-votes.html"));
});

// 👤 Citizen Announcements page
app.get("/citizen/announcements", (req, res) => {
  res.sendFile(path.resolve(__dirname, "views", "citizen", "announcements.html"));
});
app.get("/citizen/announcements/", (req, res) => {
  res.sendFile(path.resolve(__dirname, "views", "citizen", "announcements.html"));
});

// ---- 404 Handler ----
// If no route matched, show a friendly 404 page
app.use((req, res) => {
  res.status(404).send(`
    <h1>404 — Page Not Found 🙈</h1>
    <p>The page <strong>${req.originalUrl}</strong> doesn't exist.</p>
    <a href="/">Go back home</a>
  `);
  
});

// ---- Error Handler ----
app.use((err, req, res, next) => {
  console.error("💥 Server Error:", err.stack);    res.status(500).send(`
    <h1>500 — Something went wrong 💥</h1>
    <p>${err.message}</p>
    <p style="color:#888; font-size:14px;">Check the terminal for error details.</p>
    <a href="/">Go back home</a>
  `);
});

// ─────────────────────────────────────────────────────
// ⏰ Start the Status Scheduler
const { startScheduler } = require("./services/scheduler");
const { ensureDemoElection } = require("./services/demoData");
startScheduler();

(async () => {
  try {
    await ensureDemoElection();
    console.log("✅ Demo election ready for citizen voting flow");
  } catch (error) {
    console.log("⚠️ Demo election bootstrap skipped:", error.message);
  }
})();

// 🚪 START THE SERVER
// ─────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
  console.log(`📖 Press Ctrl+C to stop the server`);
});
