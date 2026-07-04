import { userHasPermission } from "./authorize.js";
import { AppError } from "../utils/appError.js";

export const canAccessSelfOrPermission = async (req, ownerId, permissionKey) => {
  if (!req.user) {
    throw new AppError("Authentication required", 401);
  }

  if (String(req.user.id) === String(ownerId)) {
    return true;
  }

  return userHasPermission(req, permissionKey);
};

export const authorizeSelfOrPermission = (permissionKey, options = {}) => {
  const { paramKey = "id" } = options;

  return async (req, res, next) => {
    try {
      if (await canAccessSelfOrPermission(req, req.params[paramKey], permissionKey)) {
        return next();
      }

      return next(new AppError("Forbidden", 403));
    } catch (error) {
      return next(error);
    }
  };
};

export default authorizeSelfOrPermission;
