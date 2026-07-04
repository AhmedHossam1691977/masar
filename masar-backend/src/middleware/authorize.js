import { Permission, Role } from "../../database/models/index.js";
import { AppError } from "../utils/appError.js";

export const hasPermission = (role, permissionKey) =>
  Array.isArray(role?.permissions) &&
  role.permissions.some((permission) => permission.key === permissionKey || permission.name === permissionKey);

export const userHasPermission = async (req, permissionKey) => {
  const roleId = req.user.roleId || req.user.roleDetails?.id;

  if (!roleId) {
    return false;
  }

  let role = req.user.roleDetails;

  if (!hasPermission(role, permissionKey)) {
    role = await Role.findByPk(roleId, {
      include: [
        {
          model: Permission,
          as: "permissions",
          through: { attributes: [] },
          required: false,
        },
      ],
    });
  }

  req.user.roleDetails = role;
  return hasPermission(role, permissionKey);
};

export const authorize = (permissionKey) => async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }

    if (!(await userHasPermission(req, permissionKey))) {
      return next(new AppError("Forbidden", 403));
    }

    return next();
  } catch (error) {
    return next(error);
  }
};

export default authorize;
