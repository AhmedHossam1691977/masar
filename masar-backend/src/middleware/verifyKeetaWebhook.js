import crypto from "node:crypto";
import { AppError } from "../utils/appError.js";

const getKeetaSecret = () => process.env.KEETA_WEBHOOK_SECRET || process.env.KEETA_SECRET;

const safeEqual = (first, second) => {
  const firstBuffer = Buffer.from(String(first || ""));
  const secondBuffer = Buffer.from(String(second || ""));

  if (firstBuffer.length !== secondBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(firstBuffer, secondBuffer);
};

const normalizeSignature = (signature = "") => String(signature).replace(/^sha256=/i, "").trim();

export const verifyKeetaWebhook = (req, res, next) => {
  const secret = getKeetaSecret();

  if (!secret) {
    return next(new AppError("Keeta webhook secret is not configured", 500));
  }

  const sharedSecretHeader = req.headers["x-keeta-secret"];
  if (sharedSecretHeader && safeEqual(sharedSecretHeader, secret)) {
    return next();
  }

  const signature = req.headers["x-keeta-signature"] || req.headers["x-signature"];
  if (!signature) {
    return next(new AppError("Missing Keeta webhook signature", 401));
  }

  const rawBody = req.rawBody || JSON.stringify(req.body || {});
  const expectedSignature = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

  if (!safeEqual(normalizeSignature(signature), expectedSignature)) {
    return next(new AppError("Invalid Keeta webhook signature", 401));
  }

  return next();
};

export default verifyKeetaWebhook;
