const jwt = require("jsonwebtoken");
const User = require("../models/User");

// ──────────────────────────────────────────────
// 🛡️ Auth Middleware: Protect routes
// ──────────────────────────────────────────────
// This runs BEFORE the route handler.
// It checks for a valid JWT token and attaches the user to req.user
const protect = async (req, res, next) => {
  let token;

  // 1️⃣ Check if the Authorization header exists and starts with "Bearer"
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    // Extract the token: "Bearer <token>" → get just the <token> part
    token = req.headers.authorization.split(" ")[1];
  }

  // 2️⃣ If no token found, deny access
  if (!token) {
    return res.status(401).json({ message: "Not authorized — no token provided" });
  }

  try {
    // 3️⃣ Verify the token using our secret
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 4️⃣ Find the user by ID from the token payload
    //    (we stored userId in the token when logging in)
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    // 5️⃣ Attach the user to the request so the route handler can use it
    req.user = user;
    next(); // ✅ Proceed to the route handler
  } catch (error) {
    return res.status(403).json({ message: "Invalid or expired token" });
  }
};

// ──────────────────────────────────────────────
// 🎭 Role-based access: Only allow specific roles
// ──────────────────────────────────────────────
// Usage: router.get("/admin", protect, authorize("admin"), handler)
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Role '${req.user.role}' is not authorized to access this route`,
      });
    }
    next();
  };
};

module.exports = { protect, authorize };
