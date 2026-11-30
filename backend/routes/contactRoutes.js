const express = require("express");
const router = express.Router();
const nodemailer = require("nodemailer");
const Contact = require("../models/Contact");

/* ===============================
   📞 CONTACT PAGE
================================ */
router.get("/contact", (req, res) => {
  res.render("contact");
});

/* ===============================
   📩 SEND MESSAGE
================================ */
router.post("/contact/send", async (req, res) => {

  try {

    const { name, email, subject, message } = req.body;

    if (!name || !email || !message) {
      req.flash("error", "All required fields must be filled");
      return res.redirect("/contact");
    }

    /* ===============================
       💾 SAVE TO DATABASE
    ================================= */
    await Contact.create({
      name,
      email,
      subject,
      message
    });

    /* ===============================
       📧 EMAIL CONFIG
    ================================= */

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    /* ===============================
       📩 SEND TO ADMIN
    ================================= */

    await transporter.sendMail({
      from: `"Online Bookstore" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER,
      subject: subject || "New Contact Message",
      html: `
        <h2>New Contact Message</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Subject:</strong> ${subject || "N/A"}</p>
        <p><strong>Message:</strong></p>
        <p>${message}</p>
      `
    });

    /* ===============================
       📬 AUTO REPLY TO USER
    ================================= */

    await transporter.sendMail({
      from: `"Online Bookstore Support" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "We received your message!",
      html: `
        <h2>Hello ${name},</h2>
        <p>Thank you for contacting Online Bookstore.</p>
        <p>We have received your message and will respond shortly.</p>
        <br>
        <p><strong>Your Message:</strong></p>
        <p>${message}</p>
        <br>
        <p>Regards,<br>Online Bookstore Team</p>
      `
    });

    req.flash("success", "Message sent successfully!");
    res.redirect("/contact");

  } catch (error) {

    console.log("CONTACT ERROR:", error);
    req.flash("error", "Message failed to send");
    res.redirect("/contact");

  }

});

module.exports = router;