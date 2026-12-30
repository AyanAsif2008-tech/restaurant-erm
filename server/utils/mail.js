import nodemailer from 'nodemailer';
import { mail } from '../config/env.js';

/** Returns null when sent, or a short reason when it was not. Never throws. */
export async function sendMail({ to, subject, text, replyTo }) {
  if (!mail.host || !mail.user || !mail.pass) return 'email is not set up (add the SMTP settings)';
  try {
    const transport = nodemailer.createTransport({
      host: mail.host, port: mail.port, secure: mail.port === 465,
      auth: { user: mail.user, pass: mail.pass }, connectionTimeout: 10000, socketTimeout: 15000,
    });
    await transport.sendMail({ from: mail.from, to, subject, text, replyTo });
    return null;
  } catch (error) {
    console.error('Email failed:', error.message);
    return 'the mail server rejected it (check the SMTP settings)';
  }
}
