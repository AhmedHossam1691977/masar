import { rateLimit } from "express-rate-limit";
import { AppError } from "../utils/appError.js";

export const createRateLimiter = ({ windowMs, max, message }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res, next) =>
      next(
        new AppError(message, 429, {
          limit: max,
          windowMs,
        })
      ),
  });

export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 8,
  message: "Too many authentication attempts. Please try again later.",
});

export default authRateLimiter;
