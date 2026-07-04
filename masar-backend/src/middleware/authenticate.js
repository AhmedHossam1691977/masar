import { AppError } from "../utils/appError.js";
import { resolveAuthenticatedUserFromToken } from "../utils/authSession.js";

const getTokenFromRequest = (req) => {
  const authorizationHeader = req.headers.authorization || req.headers.Authorization;

  if (!authorizationHeader || !String(authorizationHeader).startsWith("Bearer ")) {
    return null;
  }

  return String(authorizationHeader).slice(7).trim();
};

export const authenticate = async (req, res, next) => {
  try {
    const token = getTokenFromRequest(req);
    const user = await resolveAuthenticatedUserFromToken(token);
    req.user = user;
    return next();
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }

    return next(error);
  }
};

export default authenticate;
