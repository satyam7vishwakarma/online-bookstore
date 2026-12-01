const express = require("express");
const jwt = require("jsonwebtoken");
const validator = require("validator");
const crypto = require("crypto");

const User = require("../models/User");
const sendOTP = require("../utils/sendEmail");

const router = express.Router();

/* =================================================
   🔐 LOGIN PAGE
================================================= */
router.get("/login", (req, res) => {
  res.render("login");
});

/* =================================================
   📝 REGISTER PAGE
================================================= */
router.get("/register", (req, res) => {
  res.render("register");
});

/* =================================================
   🔍 REAL-TIME EMAIL CHECK
================================================= */
router.post("/check-email", async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    res.json({ exists: !!user });
  } catch {
    res.json({ exists: false });
  }
});

/* =================================================
   📝 REGISTER (STORE TEMP + SEND OTP)
================================================= */
router.post("/register", async (req, res) => {
  try {
    console.log("1. REGISTER STARTED");

    const { name, email, password } = req.body;

    if (!validator.isEmail(email)) {
      req.flash("error", "Invalid email format");
      return res.redirect("/auth/register");
    }

    console.log("2. CHECKING USER");

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      req.flash("error", "Email already registered");
      return res.redirect("/auth/register");
    }

    console.log("3. GENERATING OTP");

    const otp = crypto.randomInt(100000, 1000000).toString();

    req.session.tempUser = {
      name,
      email,
      password,
      otp: crypto.createHash("sha256").update(otp).digest("hex"),
      expire: Date.now() + 10 * 60 * 1000
    };

    console.log("4. SENDING OTP EMAIL");

    await sendOTP(email, otp, "verify");

    console.log("5. OTP EMAIL SENT");

    res.redirect("/auth/verify-otp");

  } catch (err) {
    console.error("REGISTER ERROR:", err.message);

    req.flash("error", "Registration failed. Please try again.");
    res.redirect("/auth/register");
  }
});

/* =================================================
   📧 VERIFY OTP PAGE
================================================= */
router.get("/verify-otp", (req, res) => {
  if (!req.session.tempUser) {
    return res.redirect("/auth/register");
  }
  res.render("verify-otp");
});

/* =================================================
   ✅ VERIFY OTP
================================================= */
router.post("/verify-otp", async (req, res) => {
  try {

    const temp = req.session.tempUser;

    if (!temp || Date.now() > temp.expire) {
      req.flash("error", "OTP expired");
      req.session.tempUser = null;
      return res.redirect("/auth/register");
    }

    const hashedOTP = crypto
      .createHash("sha256")
      .update(req.body.otp)
      .digest("hex");

    if (hashedOTP !== temp.otp) {
      req.flash("error", "Invalid OTP");
      return res.redirect("/auth/verify-otp");
    }

    await User.create({
      name: temp.name,
      email: temp.email,
      password: temp.password,
      isVerified: true
    });

    req.session.tempUser = null;

    req.flash("success", "Registration successful! Please login.");
    res.redirect("/auth/login");

  } catch (err) {
    console.error("VERIFY OTP ERROR:", err.message);
    res.redirect("/auth/register");
  }
});

/* =================================================
   🔐 LOGIN
================================================= */
router.post("/login", async (req, res) => {
  try {

    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      req.flash("error", "User not found");
      return res.redirect("/auth/login");
    }

    if (user.isBlocked) {
      req.flash("error", "Account is blocked");
      return res.redirect("/auth/login");
    }

    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      req.flash("error", "Invalid password");
      return res.redirect("/auth/login");
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict"
    });

    req.flash("success", "Welcome back!");
    res.redirect("/");

  } catch (err) {
    console.error("LOGIN ERROR:", err);
    res.redirect("/auth/login");
  }
});

/* =================================================
   🔑 FORGOT PASSWORD
================================================= */
router.get("/forgot-password", (req, res) => {
  res.render("forgotPassword");
});

router.post("/forgot-password", async (req, res) => {
  try {

    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      req.flash("error", "Email not found");
      return res.redirect("/auth/forgot-password");
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    user.resetOTP = crypto
      .createHash("sha256")
      .update(otp)
      .digest("hex");

    user.resetOTPExpire = Date.now() + 10 * 60 * 1000;

    await user.save();

    await sendOTP(email, otp, "reset");

    req.session.resetEmail = email;

    res.redirect("/auth/verify-reset-otp");

  } catch (err) {
    console.error("FORGOT ERROR:", err);
    res.redirect("/auth/forgot-password");
  }
});

/* =================================================
   🔑 VERIFY RESET OTP
================================================= */
router.get("/verify-reset-otp", (req, res) => {
  if (!req.session.resetEmail) {
    return res.redirect("/auth/forgot-password");
  }
  res.render("verifyResetOTP");
});

router.post("/verify-reset-otp", async (req, res) => {
  try {

    const email = req.session.resetEmail;

    const hashedOTP = crypto
      .createHash("sha256")
      .update(req.body.otp)
      .digest("hex");

    const user = await User.findOne({
      email,
      resetOTP: hashedOTP,
      resetOTPExpire: { $gt: Date.now() }
    });

    if (!user) {
      req.flash("error", "Invalid or expired OTP");
      return res.redirect("/auth/verify-reset-otp");
    }

    req.session.verifiedReset = true;
    res.redirect("/auth/reset-password");

  } catch {
    res.redirect("/auth/login");
  }
});

/* =================================================
   🔑 RESET PASSWORD
================================================= */
router.get("/reset-password", (req, res) => {
  if (!req.session.verifiedReset || !req.session.resetEmail) {
    return res.redirect("/auth/login");
  }
  res.render("resetPassword");
});

router.post("/reset-password", async (req, res) => {
  try {

    const { password, confirmPassword } = req.body;

    if (password !== confirmPassword) {
      req.flash("error", "Passwords do not match");
      return res.redirect("/auth/reset-password");
    }

    const user = await User.findOne({ email: req.session.resetEmail });

    user.password = password; // hashed in model pre-save
    user.resetOTP = undefined;
    user.resetOTPExpire = undefined;

    await user.save();

    req.session.destroy();

    req.flash("success", "Password updated successfully");
    res.redirect("/auth/login");

  } catch {
    res.redirect("/auth/login");
  }
});

/* =================================================
   🚪 LOGOUT
================================================= */
router.get("/logout", (req, res) => {
  res.clearCookie("token");
  req.session.destroy();
  res.redirect("/");
});

module.exports = router;