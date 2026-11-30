const jwt = require("jsonwebtoken");
const User = require("../models/User");

/* ===============================
   🔐 AUTH MIDDLEWARE
================================ */

exports.isAuth = async (req, res, next) => {

  try {

    const token = req.cookies?.token;

    if (!token) {
      return handleUnauthorized(req, res);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Re-fetch user from DB (security)
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return handleUnauthorized(req, res);
    }

    req.user = user;
    res.locals.user = user;

    next();

  } catch (error) {

    console.log("Auth Error:", error.message);
    return handleUnauthorized(req, res);

  }
};


/* ===============================
   👑 ADMIN MIDDLEWARE
================================ */

exports.isAdmin = async (req, res, next) => {

  try {

    if (!req.user) {
      return handleUnauthorized(req, res);
    }

    if (req.user.role !== "admin") {

      // API request
      if (req.originalUrl.startsWith("/api")) {
        return res.status(403).json({ success: false, message: "Access Denied" });
      }

      return res.status(403).render("error", {
        message: "Access Denied. Admin Only."
      });
    }

    next();

  } catch (error) {

    return res.status(500).render("error", {
      message: "Authorization Error"
    });

  }
};


/* ===============================
   🚫 HANDLE UNAUTHORIZED
================================ */

function handleUnauthorized(req, res) {

  // API request
  if (req.originalUrl.startsWith("/api")) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized"
    });
  }

  return res.redirect("/auth/login");
}