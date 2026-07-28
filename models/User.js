const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// ──────────────────────────────────────────────
// 📋 User Schema
// ──────────────────────────────────────────────
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Please provide a name"],
      trim: true,
      maxlength: [50, "Name cannot be more than 50 characters"],
    },
    email: {
      type: String,
      required: [true, "Please provide an email"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        "Please provide a valid email",
      ],
    },
    mobile: {
      type: String,
      trim: true,
    },
    dateOfBirth: {
      type: Date,
    },
    gender: {
      type: String,
      enum: ["male", "female", "other", "prefer-not-to-say"],
    },
    aadhaarNumber: {
      type: String,
      trim: true,
    },
    voterId: {
      type: String,
      trim: true,
    },
    state: {
      type: String,
      trim: true,
    },
    district: {
      type: String,
      trim: true,
    },
    constituency: {
      type: String,
      trim: true,
    },
    houseNumber: {
      type: String,
      trim: true,
    },
    street: {
      type: String,
      trim: true,
    },
    city: {
      type: String,
      trim: true,
    },
    pincode: {
      type: String,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Please provide a password"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false, // ❗ IMPORTANT: Password won't be returned in queries by default
    },
    role: {
      type: String,
      enum: ["citizen", "admin"],
      default: "citizen",
    },
    // ──────────────────────────────────────────────
    // 🔐 Security Questions (for password reset)
    // ──────────────────────────────────────────────
    securityQuestions: {
      type: [
        {
          question: {
            type: String,
            required: true,
            trim: true,
          },
          answer: {
            type: String,
            required: true,
          },
        },
      ],
      validate: {
        validator: function (questions) {
          return questions.length >= 2;
        },
        message: "Please provide at least 2 security questions",
      },
      select: false, // ❗ Security question answers hidden by default
    },

    // ──────────────────────────────────────────────
    // 🔑 Password Reset Token (for verified resets)
    // ──────────────────────────────────────────────
    resetPasswordToken: {
      type: String,
    },
    resetPasswordExpire: {
      type: Date,
    },
  },
  { timestamps: true } // Adds createdAt and updatedAt automatically
);

// ──────────────────────────────────────────────
// 🔒 Pre-save Hook: Hash password before saving
// ──────────────────────────────────────────────
userSchema.pre("save", async function () {
  // Only hash if password was modified (not on every save)
  if (!this.isModified("password")) return;

  try {
    const salt = await bcrypt.genSalt(10); // 10 rounds of salt
    this.password = await bcrypt.hash(this.password, salt);
  } catch (error) {
    throw error;
  }
});

// ──────────────────────────────────────────────
// 🔒 Pre-save Hook: Hash security question answers
// ──────────────────────────────────────────────
userSchema.pre("save", async function () {
  if (!this.isModified("securityQuestions")) return;

  try {
    const salt = await bcrypt.genSalt(10);
    for (const sq of this.securityQuestions) {
      // Only hash if the answer looks like plain text (not already hashed)
      if (!sq.answer.startsWith("$2a$") && !sq.answer.startsWith("$2b$")) {
        sq.answer = await bcrypt.hash(sq.answer, salt);
      }
    }
  } catch (error) {
    throw error;
  }
});

// ──────────────────────────────────────────────
// ✅ Instance Method: Compare passwords
// ──────────────────────────────────────────────
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// ──────────────────────────────────────────────
// ✅ Instance Method: Compare security question answer
// ──────────────────────────────────────────────
userSchema.methods.compareSecurityAnswer = async function (answer, hashedAnswer) {
  return await bcrypt.compare(answer, hashedAnswer);
};

// ──────────────────────────────────────────────
// 🏗️ Create the model
// ──────────────────────────────────────────────
const User = mongoose.model("User", userSchema);

module.exports = User;
