const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const userSchema = new mongoose.Schema({

  /* ===============================
     👤 BASIC INFO
  ================================ */

  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },

  email: {
    type: String,
    required: true,
    unique: true, // already creates index
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, "Invalid email format"]
  },

  password: {
    type: String,
    required: function () {
      return !this.googleId;
    },
    minlength: 6,
    select: false
  },

  googleId: {
    type: String,
    default: null
  },

  phone: {
    type: String,
    default: "",
    trim: true
  },

  address: {
    type: String,
    default: "",
    trim: true
  },

  profileImage: {
    type: String,
    default: "/uploads/default-user.png"
  },

  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user"
  },

  /* ===============================
     🔐 EMAIL VERIFICATION OTP
  ================================ */

  isVerified: {
    type: Boolean,
    default: false
  },

  verifyOTP: String,
  verifyOTPExpire: Date,

  /* ===============================
     🔑 FORGOT PASSWORD OTP
  ================================ */

  resetOTP: String,
  resetOTPExpire: Date,

  /* ===============================
     🟢 ACCOUNT STATUS
  ================================ */

  isBlocked: {
    type: Boolean,
    default: false
  }

}, { timestamps: true });


/* =========================================
   🔐 HASH PASSWORD BEFORE SAVE
========================================= */

userSchema.pre("save", async function (next) {

  if (!this.isModified("password") || !this.password) {
    return next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);

  next();
});


/* =========================================
   🔑 COMPARE PASSWORD
========================================= */

userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};


/* =========================================
   🔐 GENERATE OTP
========================================= */

userSchema.methods.generateOTP = function () {

  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  this.verifyOTP = crypto
    .createHash("sha256")
    .update(otp)
    .digest("hex");

  this.verifyOTPExpire = Date.now() + 10 * 60 * 1000;

  return otp;
};


module.exports = mongoose.model("User", userSchema);