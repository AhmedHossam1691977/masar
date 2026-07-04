import nodemailer from "nodemailer";
import dotenv from "dotenv";
import { emailTemplate } from "./emailTemplate.js";

dotenv.config({ quiet: true });

const DEFAULT_FROM_NAME = process.env.EMAIL_FROM_NAME || "Masar";
const DEFAULT_SUBJECT = "Message from Masar Team";

const createTransporter = () => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    throw new Error("Missing EMAIL_USER or EMAIL_PASS environment variables");
  }

  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || "smtp.gmail.com",
    port: Number(process.env.EMAIL_PORT) || 465,
    secure: String(process.env.EMAIL_SECURE || "true") === "true",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });
};

export const sendEmail = async ({ to, email, subject = DEFAULT_SUBJECT, message = "", html, text, fromName }) => {
  const recipient = to || email;

  if (!recipient) {
    throw new Error("Email recipient is required");
  }

  if (!message && !html && !text) {
    throw new Error("Email message, html, or text is required");
  }

  const transporter = createTransporter();
  const mailHtml = html || emailTemplate({ title: subject, message });

  const info = await transporter.sendMail({
    from: `"${fromName || DEFAULT_FROM_NAME}" <${process.env.EMAIL_USER}>`,
    to: recipient,
    subject,
    text: text || message,
    html: mailHtml,
  });

  console.log("Email sent:", info.messageId);
  return info;
};

export const sendAdminEmail = sendEmail;

export default sendEmail;
