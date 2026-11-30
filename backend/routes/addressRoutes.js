const express = require("express");
const router = express.Router();
const Address = require("../models/Address");
const { isAuth } = require("../middleware/authMiddleware");

/* ===============================
   📍 VIEW ADDRESSES
================================= */
router.get("/", isAuth, async (req, res) => {
  try {

    const addresses = await Address
      .find({ user: req.user._id })
      .sort({ isDefault: -1, createdAt: -1 });

    res.render("addresses", {
      addresses
    });

  } catch (error) {
    console.log("Address Fetch Error:", error.message);
    res.status(500).render("error", {
      message: "Failed to load addresses"
    });
  }
});


/* ===============================
   ➕ ADD ADDRESS
================================= */
router.post("/add", isAuth, async (req, res) => {

  try {

    const {
      fullName,
      email,
      phone,
      addressLine,
      city,
      state,
      pincode,
      latitude,
      longitude,
      isDefault
    } = req.body;

    if (!fullName || !phone || !addressLine || !city || !state || !pincode) {
      return res.redirect("/address");
    }

    await Address.create({
      user: req.user._id,
      fullName,
      email: email || req.user.email,
      phone,
      addressLine,
      city,
      state,
      pincode,
      latitude: latitude || null,
      longitude: longitude || null,
      isDefault: isDefault === "on"
    });

    res.redirect("/address");

  } catch (error) {
    console.log("Address Add Error:", error.message);
    res.status(500).render("error", {
      message: "Failed to add address"
    });
  }
});


/* ===============================
   ❌ DELETE ADDRESS (SECURE)
================================= */
router.post("/delete/:id", isAuth, async (req, res) => {

  try {

    const address = await Address.findOne({
      _id: req.params.id,
      user: req.user._id   // Ownership check
    });

    if (!address) {
      return res.status(403).render("error", {
        message: "Unauthorized action"
      });
    }

    await Address.deleteOne({ _id: req.params.id });

    res.redirect("/address");

  } catch (error) {
    console.log("Address Delete Error:", error.message);
    res.status(500).render("error", {
      message: "Failed to delete address"
    });
  }
});


/* ===============================
   ⭐ SET DEFAULT ADDRESS
================================= */
router.post("/set-default/:id", isAuth, async (req, res) => {

  try {

    const address = await Address.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!address) {
      return res.redirect("/address");
    }

    address.isDefault = true;
    await address.save();

    res.redirect("/address");

  } catch (error) {
    console.log("Default Address Error:", error.message);
    res.redirect("/address");
  }
});

module.exports = router;