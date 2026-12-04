
const express = require("express");
const router = express.Router();
const transporter = require("../utils/gmailService");
const Contact = require("../models/Contact");

const escapeHTML = (value) => String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/* ===============================
   CONTACT PAGE
================================ */

router.get("/contact", (req, res) => {
    res.render("contact");
});

/* ===============================
   SEND MESSAGE
================================ */

router.post("/contact/send", async (req, res) => {

    try {

        const { name, email, subject, message } = req.body;

        if (!name || !email || !message) {
            req.flash("error", "All required fields must be filled");
            return res.redirect("/contact");
        }

        /* SAVE TO DATABASE */

        await Contact.create({
            name,
            email,
            subject,
            message
        });

        /* SEND EMAIL TO ADMIN */

        await transporter.sendMail({

            from: {
                name: "Online Bookstore",
                address: process.env.EMAIL_USER
            },

            to: process.env.EMAIL_USER,

            replyTo: email,

            subject: subject || "New Contact Message",

            html: `
                <h2>New Contact Message</h2>

                <p><strong>Name:</strong>
                ${escapeHTML(name)}</p>

                <p><strong>Email:</strong>
                ${escapeHTML(email)}</p>

                <p><strong>Subject:</strong>
                ${escapeHTML(subject || "N/A")}</p>

                <p><strong>Message:</strong></p>

                <p>${escapeHTML(message)}</p>
            `
        });

        /* AUTO REPLY TO USER */

        await transporter.sendMail({

            from: {
                name: "Online Bookstore Support",
                address: process.env.EMAIL_USER
            },

            to: email,

            subject: "We received your message!",

            html: `
                <h2>Hello ${escapeHTML(name)},</h2>

                <p>Thank you for contacting Online Bookstore.</p>

                <p>We have received your message
                and will respond shortly.</p>

                <br>

                <p><strong>Your Message:</strong></p>

                <p>${escapeHTML(message)}</p>

                <br>

                <p>Regards,<br>Online Bookstore Team</p>
            `
        });

        req.flash("success", "Message sent successfully!");

        res.redirect("/contact");

    } catch (error) {

        console.error("CONTACT ERROR:", error.message);

        req.flash("error", "Message failed to send");

        res.redirect("/contact");
    }
});

module.exports = router;
