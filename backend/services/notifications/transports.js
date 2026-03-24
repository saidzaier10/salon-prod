const twilio = require("twilio");
const sgMail = require("@sendgrid/mail");

const { logger } = require("../logger");

sgMail.setApiKey(process.env.SENDGRID_API_KEY || "");

const twilioClient = process.env.TWILIO_ACCOUNT_SID
  ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  : null;

async function sendSMS(to, body) {
  if (!twilioClient) {
    logger.warn({ channel: "sms", to }, "Twilio non configuré — notification simulée");
    return;
  }

  const cleaned = to.replace(/\s/g, "");
  const intl = cleaned.startsWith("0") ? "+33" + cleaned.slice(1) : cleaned;

  await twilioClient.messages.create({
    from: process.env.TWILIO_FROM,
    to: intl,
    body,
  });
}

async function sendEmail(to, { subject, html }) {
  if (!process.env.SENDGRID_API_KEY) {
    logger.warn({ channel: "email", to, subject }, "SendGrid non configuré — notification simulée");
    return;
  }

  await sgMail.send({
    from: { email: process.env.MAIL_FROM, name: "L'Atelier" },
    to,
    subject,
    html,
  });
}

module.exports = { sendSMS, sendEmail };
