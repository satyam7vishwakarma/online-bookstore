
const nodemailer = require("nodemailer");

/* =========================================
   ENVIRONMENT VALIDATION
========================================= */

if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.error("EMAIL_USER or EMAIL_PASS is missing!");
}

/* =========================================
   GMAIL SMTP TRANSPORTER
========================================= */


const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,

    family: 4,

    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,

    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});


/* =========================================
   VERIFY EMAIL CONNECTION
========================================= */

transporter.verify()
    .then(() => {
        console.log("EMAIL SERVER READY");
    })
    .catch((error) => {
        console.error("EMAIL SERVER ERROR:", error.message);
    });

/* =========================================
   EMAIL TEMPLATE
========================================= */

const buildTemplate = (otp, type) => {

    const isReset = type === "reset";

    const subject = isReset
        ? "Password Reset OTP - Online BookStore"
        : "Email Verification OTP - Online BookStore";

    const title = isReset
        ? "Reset Your Password"
        : "Verify Your Email Address";

    return {
        subject,

        html: `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>${title}</title>
        </head>

        <body style="
            margin:0;
            padding:20px;
            background:#f4f6fb;
            font-family:Arial,sans-serif;
        ">

            <div style="
                max-width:600px;
                margin:auto;
                background:white;
                padding:30px;
                border-radius:12px;
                text-align:center;
            ">

                <h2 style="color:#2563eb;">
                    ${title}
                </h2>

                <p>Hello!</p>

                <p>Your One-Time Password (OTP) is:</p>

                <div style="
                    font-size:32px;
                    font-weight:bold;
                    background:#2563eb;
                    color:white;
                    padding:15px;
                    display:inline-block;
                    border-radius:8px;
                    letter-spacing:6px;
                    margin:15px 0;
                ">
                    ${otp}
                </div>

                <p>
                    This OTP will expire in
                    <strong>10 minutes</strong>.
                </p>

                <hr style="margin:25px 0;">

                <p style="font-size:12px;color:#777;">
                    If you did not request this OTP,
                    please ignore this email.
                </p>

                <p style="font-size:12px;color:#777;">
                    &copy; ${new Date().getFullYear()}
                    Online BookStore
                </p>

            </div>

        </body>
        </html>
        `
    };

};

/* =========================================
   SEND OTP EMAIL
========================================= */

const sendOTP = async (email, otp, type = "verify") => {

    try {

        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            throw new Error("Email credentials are not configured");
        }

        if (!email || !otp) {
            throw new Error("Email and OTP are required");
        }

        console.log("Sending OTP email...");

        const template = buildTemplate(otp, type);

        const info = await transporter.sendMail({

            from: {
                name: "Online BookStore",
                address: process.env.EMAIL_USER
            },

            to: email,

            subject: template.subject,

            html: template.html,

            text: `Your OTP is ${otp}. It expires in 10 minutes.`

        });

        console.log("OTP EMAIL SENT:", info.messageId);

        return true;

    } catch (error) {

        console.error("OTP EMAIL ERROR:", error.message);

        throw error;

    }

};

/* =========================================
   EXPORT FUNCTION
========================================= */

module.exports = sendOTP;
