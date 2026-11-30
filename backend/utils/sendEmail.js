const nodemailer = require("nodemailer");

/* =========================================
   🔐 ENV VALIDATION
========================================= */
if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
  console.warn("⚠ Email credentials missing in .env");
}

/* =========================================
   📧 CREATE TRANSPORTER (SECURE)
========================================= */
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  },
  tls: {
    rejectUnauthorized: false
  }
});

/* Verify connection once */
transporter.verify((error) => {
  if (error) {
    console.error("❌ Email transporter error:", error.message);
  } else {
    console.log("📧 Email server ready");
  }
});

/* =========================================
   🎨 EMAIL TEMPLATE BUILDER
========================================= */
const buildTemplate = (otp, type) => {

  const subject =
    type === "reset"
      ? "Password Reset OTP - Online BookStore"
      : "Email Verification OTP - Online BookStore";

  const title =
    type === "reset"
      ? "Reset Your Password"
      : "Verify Your Email Address";

  return {
    subject,
    html: `
      <div style="
        font-family: Arial, sans-serif;
        max-width:600px;
        margin:auto;
        background:#f4f6fb;
        padding:30px;
        border-radius:12px;
      ">

        <h2 style="color:#2563eb;">${title}</h2>

        <p>Hello 👋,</p>

        <p>Your One-Time Password (OTP) is:</p>

        <div style="
          font-size:30px;
          font-weight:bold;
          background:#2563eb;
          color:white;
          padding:15px 25px;
          display:inline-block;
          border-radius:8px;
          letter-spacing:6px;
          margin:15px 0;
        ">
          ${otp}
        </div>

        <p>This OTP will expire in <strong>10 minutes</strong>.</p>

        <hr style="margin:30px 0;">

        <p style="font-size:12px; color:gray;">
          If you didn’t request this, please ignore this email.
        </p>

        <p style="font-size:12px; color:gray;">
          © ${new Date().getFullYear()} Online BookStore
        </p>

      </div>
    `
  };
};

/* =========================================
   🚀 SEND OTP FUNCTION
========================================= */
const sendOTP = async (email, otp, type = "verify") => {

  try {

    const template = buildTemplate(otp, type);

    await transporter.sendMail({
      from: `"Online BookStore" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: template.subject,
      html: template.html
    });

    console.log("✅ Email sent to:", email);

  } catch (error) {

    console.error("❌ Email sending failed:", error.message);

    throw new Error("Email could not be sent");
  }
};

module.exports = sendOTP;