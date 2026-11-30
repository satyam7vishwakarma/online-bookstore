const express = require("express");
const router = express.Router();

const { isAuth } = require("../middleware/authMiddleware");
const User = require("../models/User");

const multer = require("multer");
const path = require("path");
const fs = require("fs/promises");

/* =========================================
   📂 UPLOAD CONFIG (SECURE)
========================================= */

const uploadPath = path.join(__dirname, "../../frontend/public/uploads");
require("fs").mkdirSync(uploadPath, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadPath),
  filename: (req, file, cb) => {
    cb(null, "user-" + Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024 }, // 3MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    ext ? cb(null, true) : cb(new Error("Only image files allowed"));
  }
});

/* =========================================
   👤 PROFILE PAGE
========================================= */
router.get("/profile", isAuth, async (req, res) => {

  const user = await User.findById(req.user.id);

  res.render("profile", { 
    user,
    isProfilePage: true   // ✅ ADD THIS FLAG
  });

});

/* =========================================
   ✏ UPDATE PROFILE
========================================= */
router.post(
  "/profile/update",
  isAuth,
  upload.single("profileImage"),
  async (req, res) => {

    try {

      const { name, phone, address } = req.body;

      const user = await User.findById(req.user._id);

      if (!user) {
        return res.redirect("/auth/login");
      }

      user.name = name || user.name;
      user.phone = phone || "";
      user.address = address || "";

      /* 🔥 Replace Profile Image Safely */
      if (req.file) {

        if (
          user.profileImage &&
          !user.profileImage.includes("default-user.png")
        ) {
          const oldPath = path.join(
            uploadPath,
            path.basename(user.profileImage)
          );

          await fs.unlink(oldPath).catch(() => {});
        }

        user.profileImage = "/uploads/" + req.file.filename;
      }

      await user.save();

      res.redirect("/user/profile");

    } catch (err) {

      console.log("PROFILE UPDATE ERROR:", err.message);
      res.redirect("/user/profile");

    }
  }
);

module.exports = router;