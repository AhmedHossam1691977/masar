import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authRateLimiter } from "../../middleware/rateLimiter.js";
import { validationMiddleware } from "../../middleware/validation.js";
import {
  changePassword,
  forgotPassword,
  login,
  logout,
  me,
  register,
  resetPassword,
  verifyResetCode,
} from "./auth.controller.js";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  logoutSchema,
  registerSchema,
  resetPasswordSchema,
  verifyResetCodeSchema,
} from "./auth.validation.js";

const authRouter = Router();

authRouter.use((req, res, next) => {
  if (process.env.HTTP_DEBUG !== "false") {
    console.log(`[auth-router] matched ${req.method} ${req.originalUrl}`);
  }

  next();
});

authRouter.post("/register", validationMiddleware.validate(registerSchema), register);
authRouter.post("/login", authRateLimiter, validationMiddleware.validate(loginSchema), login);
authRouter.get("/me", authenticate, me);
authRouter.post("/logout", authenticate, validationMiddleware.validate(logoutSchema), logout);
authRouter.patch("/change-password", authenticate, validationMiddleware.validate(changePasswordSchema), changePassword);
authRouter.post("/forgot-password", authRateLimiter, validationMiddleware.validate(forgotPasswordSchema), forgotPassword);
authRouter.post("/verify-reset-code", authRateLimiter, validationMiddleware.validate(verifyResetCodeSchema), verifyResetCode);
authRouter.post("/reset-password", authRateLimiter, validationMiddleware.validate(resetPasswordSchema), resetPassword);

authRouter.post("/login-test", (req, res) => {
  res.json({ success: true, method: req.method, body: req.body });
});

export default authRouter;
