
const { google } = require("googleapis");
const MailComposer = require("nodemailer/lib/mail-composer");

const sendMail = async (options) => {
    const required = [
        "EMAIL_USER",
        "GOOGLE_CLIENT_ID",
        "GOOGLE_CLIENT_SECRET",
        "GOOGLE_REFRESH_TOKEN"
    ];

    for (const key of required) {
        if (!process.env[key]) {
            throw new Error(`${key} is missing`);
        }
    }

    const oauth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        "https://developers.google.com/oauthplayground"
    );

    oauth2Client.setCredentials({
        refresh_token: process.env.GOOGLE_REFRESH_TOKEN
    });

    const gmail = google.gmail({
        version: "v1",
        auth: oauth2Client
    });

    const mail = new MailComposer(options);
    const buffer = await mail.compile().build();

    const raw = buffer.toString("base64")
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");

    const response = await gmail.users.messages.send({
        userId: "me",
        requestBody: { raw }
    });

    console.log("GMAIL API EMAIL SENT:", response.data.id);

    return {
        messageId: response.data.id
    };
};

module.exports = { sendMail };
