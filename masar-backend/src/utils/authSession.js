import jwt from "jsonwebtoken";
import { Permission, Role, User } from "../../database/models/index.js";
import { AppError } from "./appError.js";

const userInclude = [
  {
    model: Role,
    as: "roleDetails",
    required: false,
    include: [
      {
        model: Permission,
        as: "permissions",
        through: { attributes: [] },
        required: false,
      },
    ],
  },
];

export const getJwtSecret = () => process.env.JWT_SECRET || process.env.JWT_SECRET_KEY;

export const getUserIdFromTokenPayload = (decodedToken) => decodedToken?.id || decodedToken?.userId || decodedToken?.sub || null;
export const getTokenVersionFromTokenPayload = (decodedToken) =>
  decodedToken?.tokenVersion === undefined ? null : Number(decodedToken.tokenVersion);

export const verifyJwtToken = (token) => {
  const jwtSecret = getJwtSecret();

  if (!jwtSecret) {
    throw new AppError("JWT secret is not configured", 500);
  }

  return jwt.verify(token, jwtSecret);
};

export const loadAuthenticatedUserById = async (userId) => {
  const user = await User.findByPk(userId, {
    include: userInclude,
  });

  if (!user || user.isDeleted || user.is_deleted || !user.isActive || user.isBlocked || user.isBlock) {
    throw new AppError("User no longer exists or is inactive", 401);
  }

  return user;
};

export const resolveAuthenticatedUserFromToken = async (token) => {
  if (!token) {
    throw new AppError("Authentication required", 401);
  }

  const decodedToken = verifyJwtToken(token);
  const userId = getUserIdFromTokenPayload(decodedToken);

  if (!userId) {
    throw new AppError("Invalid token payload", 401);
  }

  const user = await loadAuthenticatedUserById(userId);

  const tokenVersion = getTokenVersionFromTokenPayload(decodedToken);

  if (!Number.isInteger(tokenVersion) || Number(user.tokenVersion || 0) !== tokenVersion) {
    throw new AppError("Token has been invalidated", 401);
  }

  return user;
};

export default resolveAuthenticatedUserFromToken;
