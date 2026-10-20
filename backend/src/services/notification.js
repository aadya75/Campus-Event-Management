// Notification service: stores an in-app notification (when userId is given)
// and sends an e-mail when SMTP_* env vars are configured. Otherwise logs to console.
const nodemailer = require('nodemailer');
const { query } = require('../config/db');

let transporter = null;
if (process.env.SMTP_HOST) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });
}

async function sendEmail(to, subject, body) {
  if (!transporter || !to) return;
  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject,
      text: body,
    });
  } catch (err) {
    console.error(`[NOTIFY] email to ${to} failed: ${err.message}`);
  }
}

/**
 * notify(email, subject, body, opts)
 * opts: { userId, type, link, subject, body } — pass userId to also store an in-app
 * notification; `subject`/`body` are reused for the email.
 */
async function notify(to, subject, body, opts = {}) {
  if (opts.userId) {
    try {
      await query(
        `INSERT INTO notifications (user_id, type, title, body, link) VALUES ($1,$2,$3,$4,$5)`,
        [opts.userId, opts.type || 'info', subject, body, opts.link || null]
      );
    } catch (err) {
      console.error(`[NOTIFY] in-app insert failed: ${err.message}`);
    }
  }
  if (process.env.NODE_ENV !== 'test' && !transporter) {
    console.log(`[NOTIFY] to=${to} | ${subject} | ${body}`);
  }
  await sendEmail(to, subject, body);
}

module.exports = { notify, sendEmail };
