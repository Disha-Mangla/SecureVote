const crypto = require("crypto");
const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { protect } = require("../middleware/auth");
const { sendEmail, welcomeEmail } = require("../services/emailService");

const router = express.Router();

// ──────────────────────────────────────────────
// 📝 POST /api/auth/register - Create a new CITIZEN user
// ──────────────────────────────────────────────
// ⚠️ SECURITY: We do NOT accept `role` from the request body.
//    Users always register as "citizen" by default.
//    Admin accounts require a special secret code (see register-admin route).
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, mobile, dateOfBirth, gender, aadhaarNumber, voterId, state, district, constituency, houseNumber, street, city, pincode, securityQuestions } = req.body;

    // 1️⃣ Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "A user with this email already exists" });
    }

    // 2️⃣ Build user data — only include fields that have values
    const userData = {
      name,
      email,
      password,
      role: "citizen",
    };

    // Only add optional fields if they have values (prevents empty string cast errors)
    if (mobile) userData.mobile = mobile;
    if (dateOfBirth) userData.dateOfBirth = dateOfBirth;
    if (gender) userData.gender = gender;
    if (aadhaarNumber) userData.aadhaarNumber = aadhaarNumber;
    if (voterId) userData.voterId = voterId;
    if (state) userData.state = state;
    if (district) userData.district = district;
    if (constituency) userData.constituency = constituency;
    if (houseNumber) userData.houseNumber = houseNumber;
    if (street) userData.street = street;
    if (city) userData.city = city;
    if (pincode) userData.pincode = pincode;
    if (securityQuestions && Array.isArray(securityQuestions) && securityQuestions.length >= 2) {
      userData.securityQuestions = securityQuestions;
    }

    // 3️⃣ Create user
    const user = await User.create(userData);

    // 3️⃣ Generate a JWT token
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" } // Token expires in 7 days
    );

    // 4️⃣ Send welcome email notification
    sendEmail(welcomeEmail(user.name, user.email));

    // 5️⃣ Send back success response
    res.status(201).json({
      message: "User registered successfully",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    // Handle Mongoose validation errors nicely
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ message: messages.join(". ") });
    }
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ──────────────────────────────────────────────
// 🔑 POST /api/auth/login - Authenticate user
// ──────────────────────────────────────────────
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1️⃣ Check if email and password were provided
    if (!email || !password) {
      return res.status(400).json({ message: "Please provide email and password" });
    }

    // 2️⃣ Find user by email
    //    We use .select("+password") because password has select: false in the schema
    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // 3️⃣ Compare the provided password with the stored hash
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // 4️⃣ Generate JWT token
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // 5️⃣ Send back success response
    res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ──────────────────────────────────────────────
// 👤 GET /api/auth/me - Get current logged-in user (full profile)
//    (Protected route — requires valid JWT)
//    The protect middleware already fetches the user via req.user
// ──────────────────────────────────────────────
router.get("/me", protect, async (req, res) => {
  res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      mobile: req.user.mobile,
      dateOfBirth: req.user.dateOfBirth,
      gender: req.user.gender,
      role: req.user.role,
      aadhaarNumber: req.user.aadhaarNumber,
      voterId: req.user.voterId,
      houseNumber: req.user.houseNumber,
      street: req.user.street,
      city: req.user.city,
      state: req.user.state,
      district: req.user.district,
      constituency: req.user.constituency,
      pincode: req.user.pincode,
      createdAt: req.user.createdAt,
    },
  });
});

// ──────────────────────────────────────────────
// 🏛️ POST /api/auth/register-admin - Create an ADMIN user
// ──────────────────────────────────────────────
// Requires a secret admin code (stored in .env) to prevent
// regular users from registering as administrators.
router.post("/register-admin", async (req, res) => {
  try {
    const { name, email, password, adminCode } = req.body;

    // 1️⃣ Check if admin registration is configured
    if (!process.env.ADMIN_SECRET_CODE) {
      return res.status(500).json({ message: "Admin registration is not configured (missing ADMIN_SECRET_CODE in .env)" });
    }

    // 2️⃣ Verify admin secret code
    if (adminCode !== process.env.ADMIN_SECRET_CODE) {
      return res.status(403).json({ message: "Invalid admin registration code" });
    }

    // 2️⃣ Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "A user with this email already exists" });
    }

    // 3️⃣ Create user with admin role
    const user = await User.create({ name, email, password, role: "admin" });

    // 4️⃣ Generate JWT token
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // 5️⃣ Send welcome email notification
    sendEmail(welcomeEmail(user.name, user.email));

    res.status(201).json({
      message: "Admin registered successfully",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ message: messages.join(". ") });
    }
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ──────────────────────────────────────────────
// 🔐 POST /api/auth/set-security-questions — Set or update security questions
//    (Protected route — user must be logged in)
// ──────────────────────────────────────────────
router.post("/set-security-questions", protect, async (req, res) => {
  try {
    const { questions } = req.body;

    if (!questions || !Array.isArray(questions) || questions.length < 2) {
      return res.status(400).json({ message: "Please provide at least 2 security questions with answers" });
    }

    // Validate each question has question and answer
    for (const q of questions) {
      if (!q.question || !q.answer || q.answer.length < 2) {
        return res.status(400).json({ message: "Each security question must have a question and answer (min 2 chars)" });
      }
    }

    // Re-fetch user with hidden fields (securityQuestions has select: false)
    const user = await User.findById(req.user._id).select("+securityQuestions");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.securityQuestions = questions;
    await user.save();

    res.json({ message: "Security questions saved successfully" });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ message: messages.join(". ") });
    }
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ──────────────────────────────────────────────
// 📧 POST /api/auth/forgot-password — Generate reset token for email
//    (No auth required — this is for lost passwords)
//    Uses the email notification service to send the token.
// ──────────────────────────────────────────────
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Please provide your email address" });
    }

    // Find user
    const user = await User.findOne({ email });

    if (!user) {
      // Don't reveal if email exists — security best practice
      return res.status(200).json({
        message: "If an account with this email exists, a reset link will be provided.",
        hasToken: false,
      });
    }

    // ✅ Account found! Generate a reset token directly
    const resetToken = crypto.randomBytes(32).toString("hex");

    user.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");
    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000; // 15 minutes

    await user.save();

    res.json({
      message: "✅ Account found! You can now reset your password.",
      hasToken: true,
      resetToken,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ──────────────────────────────────────────────
// 🔑 POST /api/auth/reset-password — Reset password with token
//    (No auth required — you have the reset token)
// ──────────────────────────────────────────────
router.post("/reset-password", async (req, res) => {
  try {
    const { resetToken, password } = req.body;

    if (!resetToken || !password) {
      return res.status(400).json({ message: "Please provide reset token and new password" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }      // Hash the token and find the user
      const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired reset token" });
    }

    // Reset the password
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;

    await user.save();

    // Generate a new JWT so the user is logged in after reset
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      message: "✅ Password reset successful! You are now logged in.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ──────────────────────────────────────────────
// ✏️ PUT /api/auth/profile — Update user profile
//    (Protected route — user must be logged in)
// ──────────────────────────────────────────────
router.put("/profile", protect, async (req, res) => {
  try {
    const { name, mobile, dateOfBirth, gender, houseNumber, street, city, state, district, constituency, pincode } = req.body;

    // Build update object — only include provided fields
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (mobile !== undefined) updates.mobile = mobile;
    if (dateOfBirth !== undefined) updates.dateOfBirth = dateOfBirth;
    if (gender !== undefined) updates.gender = gender;
    if (houseNumber !== undefined) updates.houseNumber = houseNumber;
    if (street !== undefined) updates.street = street;
    if (city !== undefined) updates.city = city;
    if (state !== undefined) updates.state = state;
    if (district !== undefined) updates.district = district;
    if (constituency !== undefined) updates.constituency = constituency;
    if (pincode !== undefined) updates.pincode = pincode;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: "No fields to update" });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      message: "Profile updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        dateOfBirth: user.dateOfBirth,
        gender: user.gender,
        role: user.role,
        houseNumber: user.houseNumber,
        street: user.street,
        city: user.city,
        state: user.state,
        district: user.district,
        constituency: user.constituency,
        pincode: user.pincode,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ message: messages.join(". ") });
    }
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ──────────────────────────────────────────────
// 🔑 PUT /api/auth/change-password — Change password
//    (Protected route — user must be logged in)
// ──────────────────────────────────────────────
router.put("/change-password", protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Please provide current and new password" });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters" });
    }

    // Fetch user with current password
    const user = await User.findById(req.user._id).select("+password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    // Set new password
    user.password = newPassword;
    await user.save();

    // Generate new token
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      message: "✅ Password changed successfully",
      token,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

module.exports = router;
