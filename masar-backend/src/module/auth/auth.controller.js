import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { Op } from "sequelize";
import { Branch, Role, User } from "../../../database/models/index.js";
import { logActivity } from "../../services/audit.service.js";
import { sendEmail } from "../../services/email/sendEmail.js";
import { AppError } from "../../utils/appError.js";
import { generateResetCode, getPasswordResetExpiryDate, isResetCodeExpired } from "../../utils/passwordReset.js";

const USER_SAFE_ATTRIBUTES = {
  exclude: ["password", "resetCode", "passwordResetTokenExpire"],
};

const userInclude = [
  { model: Role, as: "roleDetails", required: false },
  { model: Branch, as: "directBranch", required: false },
];

const normalizeNullableText = (value) => (value === "" ? null : value);
const normalizeEmail = (value) => {
  const normalizedValue = normalizeNullableText(value);
  return normalizedValue ? String(normalizedValue).trim().toLowerCase() : null;
};
const normalizeIdentifier = (identifier) => {
  const normalizedIdentifier = String(identifier).trim();
  return normalizedIdentifier.includes("@") ? normalizedIdentifier.toLowerCase() : normalizedIdentifier;
};

const getJwtSecret = () => process.env.JWT_SECRET || process.env.JWT_SECRET_KEY;

const signAuthToken = (user) => {
  const jwtSecret = getJwtSecret();

  if (!jwtSecret) {
    throw new AppError("JWT secret is not configured", 500);
  }

  return jwt.sign(
    {
      id: user.id,
      tokenVersion: Number(user.tokenVersion || 0),
    },
    jwtSecret,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    }
  );
};

const buildRegisterPayload = (body) => ({
  name: body.name,
  email: normalizeEmail(body.email),
  password: body.password,
  phone: normalizeNullableText(body.phone),
  nationalId: normalizeNullableText(body.nationalId),
});

const findUserByIdentifier = (identifier) => {
  const normalizedIdentifier = normalizeIdentifier(identifier);

  return User.findOne({
    where: {
      [Op.or]: [{ email: normalizedIdentifier }, { phone: normalizedIdentifier }],
    },
    include: userInclude,
  });
};

const isUserBlocked = (user) => Boolean(user?.isBlocked || user?.isBlock);
const isUserDeleted = (user) => Boolean(user?.isDeleted || user?.is_deleted);

const getSafeUserById = (userId) =>
  User.findByPk(userId, {
    attributes: USER_SAFE_ATTRIBUTES,
    include: userInclude,
  });

const authAuditRequest = (req, user) => ({
  user,
  headers: req.headers,
  ip: req.ip,
});

export const register = async (req, res, next) => {
  try {
    const user = await User.create(buildRegisterPayload(req.body));

    const safeUser = await getSafeUserById(user.id);
    await logActivity(
      authAuditRequest(req, user),
      {
        action: "created",
        module: "auth",
        targetType: "user",
        targetId: user.id,
        newValue: safeUser,
      }
    );

    return res.status(201).json({
      meta: { status: 201, success: true },
      message: "User registered successfully",
      data: { user: safeUser },
    });
  } catch (error) {
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { identifier, password } = req.body;
    const user = await findUserByIdentifier(identifier);

    if (!user) {
      return next(new AppError("Invalid credentials", 401));
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return next(new AppError("Invalid credentials", 401));
    }

    if (isUserBlocked(user) || isUserDeleted(user) || user.status !== "active" || !user.isActive) {
      return next(new AppError("User account is not allowed to sign in", 403));
    }

    await user.update({
      lastLoginAt: new Date(),
    });
    await logActivity(
      authAuditRequest(req, user),
      {
        action: "login",
        module: "auth",
        targetType: "user",
        targetId: user.id,
        newValue: {
          userId: user.id,
          lastLoginAt: user.lastLoginAt,
        },
      },
      { audit: false }
    );

    const token = signAuthToken(user);
    const safeUser = await getSafeUserById(user.id);

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Login successful",
      data: {
        token,
        user: safeUser,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const me = async (req, res, next) => {
  try {
    const user = await getSafeUserById(req.user.id);

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    return res.status(200).json({
      meta: { status: 200, success: true },
      data: {
        user,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user?.id);

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    // Stateless JWT tradeoff: bumping tokenVersion invalidates every active token for this user, not only the current device.
    await user.increment("tokenVersion");

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Logout successful",
      data: null,
    });
  } catch (error) {
    return next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user?.id);

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    const isPasswordValid = await bcrypt.compare(req.body.currentPassword, user.password);

    if (!isPasswordValid) {
      return next(new AppError("Current password is incorrect", 400));
    }

    user.password = req.body.newPassword;
    user.forceResetPassword = false;
    user.resetCode = null;
    user.passwordResetTokenExpire = null;
    // Stateless JWT tradeoff: password changes invalidate every active token for this user, not only the current device.
    user.tokenVersion = Number(user.tokenVersion || 0) + 1;

    await user.save();
    await logActivity(
      req,
      {
        action: "password_changed",
        module: "auth",
        targetType: "user",
        targetId: user.id,
        newValue: {
          userId: user.id,
          passwordChangedAt: user.passwordChangedAt,
        },
      },
      { audit: false }
    );

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Password changed successfully",
      data: null,
    });
  } catch (error) {
    return next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const user = await findUserByIdentifier(req.body.identifier);

    if (!user) {
      await logActivity(
        req,
        {
          action: "forgot_password_requested",
          module: "auth",
          targetType: "auth_identifier",
          targetId: null,
          newValue: {
            identifier: normalizeIdentifier(req.body.identifier),
            matchedUser: false,
          },
        },
        { audit: false }
      );

      return res.status(200).json({
        meta: { status: 200, success: true },
        message: "If an account matches that identifier, a reset code has been sent.",
        data: null,
      });
    }

    if (!user.email) {
      await logActivity(
        authAuditRequest(req, user),
        {
          action: "forgot_password_requested",
          module: "auth",
          targetType: "user",
          targetId: user.id,
          newValue: {
            userId: user.id,
            hasEmail: false,
          },
        },
        { audit: false }
      );

      return next(new AppError("This account does not have an email address for password reset", 400));
    }

    user.resetCode = generateResetCode(user.name);
    user.passwordResetTokenExpire = getPasswordResetExpiryDate();
    user.forceResetPassword = true;

    await user.save();
    await logActivity(
      authAuditRequest(req, user),
      {
        action: "forgot_password_requested",
        module: "auth",
        targetType: "user",
        targetId: user.id,
        newValue: {
          userId: user.id,
          passwordResetTokenExpire: user.passwordResetTokenExpire,
        },
      },
      { audit: false }
    );

    await sendEmail({
      email: user.email,
      subject: "Masar password reset code",
      message: `
        <p>Hello ${user.name}</p>
        <p>Your password reset code is:</p>
        <p><strong>${user.resetCode}</strong></p>
        <p>This code expires at ${user.passwordResetTokenExpire.toISOString()}.</p>
        <p>Use it with the existing reset-password endpoint to set a new password.</p>
      `,
    });

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "If an account matches that identifier, a reset code has been sent.",
      data: null,
    });
  } catch (error) {
    return next(error);
  }
};

export const verifyResetCode = async (req, res, next) => {
  try {
    const user = await User.findOne({
      where: {
        resetCode: req.body.code,
      },
      attributes: ["id", "resetCode", "passwordResetTokenExpire"],
    });

    if (!user || isResetCodeExpired(user.passwordResetTokenExpire)) {
      return next(new AppError("Expired or invalid code", 400));
    }

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Reset code verified successfully",
      data: {
        valid: true,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { code, newPassword, confirmPassword } = req.body;

    if (newPassword !== confirmPassword) {
      return next(new AppError("Passwords do not match", 400));
    }

    const user = await User.findOne({
      where: { resetCode: code },
    });

    if (!user || isResetCodeExpired(user.passwordResetTokenExpire)) {
      return next(new AppError("Expired or invalid code", 400));
    }

    user.password = newPassword;
    user.resetCode = null;
    user.passwordResetTokenExpire = null;
    user.isActive = true;
    user.status = "active";
    user.forceResetPassword = false;

    await user.save();
    await logActivity(
      authAuditRequest(req, user),
      {
        action: "password_reset",
        module: "auth",
        targetType: "user",
        targetId: user.id,
        newValue: {
          userId: user.id,
          passwordChangedAt: user.passwordChangedAt,
        },
      },
      { audit: false }
    );

    return res.status(200).json({
      meta: { status: 200, success: true },
      message: "Password reset successfully",
      data: null,
    });
  } catch (error) {
    return next(error);
  }
};
