const express = require("express");
const router = express.Router();

/* ===============================
   📄 STATIC PAGES
================================ */

router.get("/about", (req, res) => {
  res.render("about");
});

router.get("/contact", (req, res) => {
    
  res.render("contact");
});

module.exports = router;