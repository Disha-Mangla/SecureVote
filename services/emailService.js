// ──────────────────────────────────────────────
// 📧 Email Notification Service
// ──────────────────────────────────────────────
const nodemailer = require("nodemailer");

// ── Email Transporter ─────────────────────────
// Uses environment variables for configuration.
// Supports Gmail, SendGrid, or any SMTP provider.
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || "smtp.gmail.com",
  port: parseInt(process.env.EMAIL_PORT || "587"),
  secure: process.env.EMAIL_SECURE === "true",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ── Verify connection on startup ──────────────
if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  transporter.verify((error) => {
    if (error) {
      console.log("⚠️ Email service: connection verification failed —", error.message);
      console.log("   Emails will be logged to console instead.");
    } else {
      console.log("✅ Email service ready");
    }
  });
} else {
  console.log("📧 Email service: not configured (no EMAIL_USER/PASS in .env)");
  console.log("   Emails will be logged to console instead.");
}

// ── Helper: Send or log email ────────────────
async function sendEmail({ to, subject, html }) {
  // If email is not configured, log it
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log("─── 📧 EMAIL NOTIFICATION ───");
    console.log(`   To: ${to}`);
    console.log(`   Subject: ${subject}`);
    console.log(`   Body preview: ${html.replace(/<[^>]+>/g, "").substring(0, 200)}...`);
    console.log("─────────────────────────────");
    return { success: true, logged: true };
  }

  try {
    const info = await transporter.sendMail({
      from: `"SecureVote" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
    console.log(`📧 Email sent: ${info.messageId} → ${to}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("❌ Failed to send email:", error.message);
    return { success: false, error: error.message };
  }
}

// ── Email Templates ──────────────────────────

function welcomeEmail(name, email) {
  return {
    to: email,
    subject: "Welcome to SecureVote — Your Account is Ready!",
    html: `
      <div style="font-family: 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto;">
        <div style="background: #1F5E43; padding: 24px; border-radius: 16px 16px 0 0; text-align: center;">
          <h1 style="color: #fff; margin: 0; font-size: 24px;">🏛️ SecureVote</h1>
        </div>
        <div style="background: #fff; padding: 32px 28px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 16px 16px;">
          <h2 style="color: #1F5E43; margin-top: 0;">Welcome, ${name}! 🎉</h2>
          <p style="color: #444; line-height: 1.7;">Your SecureVote account has been created successfully. You can now participate in elections securely from anywhere.</p>
          <div style="background: #F8F6F1; border-radius: 12px; padding: 16px 20px; margin: 20px 0;">
            <p style="margin: 0; color: #666; font-size: 14px;">🔐 <strong>Pro tip:</strong> Set up your security questions if you haven't already — they help you recover your account.</p>
          </div>
          <a href="${process.env.BASE_URL || "http://localhost:3000"}/citizen/dashboard"
             style="display: inline-block; background: #1F5E43; color: #fff; padding: 14px 32px;
                    border-radius: 12px; text-decoration: none; font-weight: 600; margin-top: 8px;">
            Go to Dashboard →
          </a>
          <p style="color: #999; font-size: 12px; margin-top: 24px;">SecureVote — Democracy Begins With Trust</p>
        </div>
      </div>
    `,
  };
}

function voteConfirmationEmail(name, email, electionTitle) {
  return {
    to: email,
    subject: "✅ Vote Confirmed — SecureVote",
    html: `
      <div style="font-family: 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto;">
        <div style="background: #1F5E43; padding: 24px; border-radius: 16px 16px 0 0; text-align: center;">
          <h1 style="color: #fff; margin: 0; font-size: 24px;">🏛️ SecureVote</h1>
        </div>
        <div style="background: #fff; padding: 32px 28px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 16px 16px;">
          <div style="text-align: center; font-size: 48px; margin-bottom: 16px;">🗳️✅</div>
          <h2 style="color: #1F5E43; text-align: center; margin-top: 0;">Your Vote Has Been Cast!</h2>
          <p style="color: #444; line-height: 1.7;">Dear <strong>${name}</strong>,</p>
          <p style="color: #444; line-height: 1.7;">Thank you for participating in <strong>"${electionTitle}"</strong>. Your vote has been recorded securely on the blockchain-secured platform.</p>
          <div style="background: #E8F4EE; border-radius: 12px; padding: 16px 20px; margin: 20px 0; text-align: center;">
            <p style="margin: 0; color: #1F5E43; font-size: 14px;">🇮🇳 <strong>You've made your voice heard!</strong></p>
          </div>
          <p style="color: #999; font-size: 12px; text-align: center;">This is an automated message from SecureVote.</p>
        </div>
      </div>
    `,
  };
}

function electionReminderEmail(name, email, electionTitle, startDate) {
  return {
    to: email,
    subject: `📢 Voting Opens Soon — ${electionTitle}`,
    html: `
      <div style="font-family: 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto;">
        <div style="background: #C58B2A; padding: 24px; border-radius: 16px 16px 0 0; text-align: center;">
          <h1 style="color: #fff; margin: 0; font-size: 24px;">🏛️ SecureVote</h1>
        </div>
        <div style="background: #fff; padding: 32px 28px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 16px 16px;">
          <div style="text-align: center; font-size: 48px; margin-bottom: 16px;">📢🗳️</div>
          <h2 style="color: #1F5E43; text-align: center; margin-top: 0;">Election Reminder</h2>
          <p style="color: #444; line-height: 1.7;">Dear <strong>${name}</strong>,</p>
          <p style="color: #444; line-height: 1.7;">The election <strong>"${electionTitle}"</strong> ${
      new Date(startDate) > new Date() ? "will open for voting" : "is now open"
    }!</p>
          <div style="background: #FEF3C7; border-radius: 12px; padding: 16px 20px; margin: 20px 0; text-align: center;">
            <p style="margin: 0; color: #92400E; font-size: 14px;">📅 ${new Date(startDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
          </div>
          <a href="${process.env.BASE_URL || "http://localhost:3000"}/citizen/dashboard"
             style="display: inline-block; background: #1F5E43; color: #fff; padding: 14px 32px;
                    border-radius: 12px; text-decoration: none; font-weight: 600;">
            Vote Now →
          </a>
        </div>
      </div>
    `,
  };
}

module.exports = {
  sendEmail,
  welcomeEmail,
  voteConfirmationEmail,
  electionReminderEmail,
};
