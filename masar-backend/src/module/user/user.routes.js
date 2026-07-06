import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { authorizeSelfOrPermission } from "../../middleware/authorizeSelfOrPermission.js";
import { validationMiddleware } from "../../middleware/validation.js";
import { uploadSingleFile } from "../../services/fileUplode/fileUplode.js";
import { Branch, Role, User } from "../../../database/models/index.js";
import { AppError } from "../../utils/appError.js";
import {
  addUser,
  allUsers,
  hardDeleteUser,
  oneUser,
  softDeleteUser,
  supervisedBranches,
  userBranches,
  updateUser,
  uploadUserImage,
} from "./user.controller.js";
import { createUserSchema, listUsersQuerySchema, updateUserSchema, userIdSchema } from "./user.validation.js";

const authorizeUsersView = (req, res, next) => {
  const roleName = String(req.user?.roleDetails?.name || "").toLowerCase();
  if (roleName === "supervisor") {
    return next();
  }
  return authorize("users.view")(req, res, next);
};

const authorizeOneUserView = async (req, res, next) => {
  const roleName = String(req.user?.roleDetails?.name || "").toLowerCase();
  if (roleName === "supervisor") {
    try {
      const targetUser = await User.findByPk(req.params.id, {
        include: [{ model: Role, as: "roleDetails", required: false }]
      });
      if (!targetUser) {
        return next(new AppError("User not found", 404));
      }
      
      // Allow if viewing self
      if (targetUser.id === req.user.id) {
        return next();
      }

      // Check if the target user is a delegate/representative
      const targetRole = String(targetUser.roleDetails?.slug || targetUser.roleDetails?.name || targetUser.role || "").toLowerCase();
      const isDelegate = targetRole === 'representative' || targetRole === 'delegate' || targetRole === 'rep';

      // Fetch supervisor's branches
      const supervisor = await User.findByPk(req.user.id, {
        include: [{ model: Branch, as: "supervisedBranches" }]
      });
      const branchIds = supervisor.supervisedBranches?.map(b => b.id) || [];
      if (supervisor.branchId) {
        branchIds.push(supervisor.branchId);
      }

      // Allow if target user is in supervisor's branches
      const inSupervisedBranch = targetUser.branchId && branchIds.includes(targetUser.branchId);

      if (isDelegate || inSupervisedBranch) {
        return next();
      }

      return next(new AppError("Forbidden: You can only view delegates or users in your supervised branches", 403));
    } catch (err) {
      return next(err);
    }
  }
  return authorizeSelfOrPermission("users.view")(req, res, next);
};

const router = Router();

const uploadUserProfileImage = uploadSingleFile("image", {
  uploadPath: "uploads/users",
  maxFileSize: 5 * 1024 * 1024,
  allowedMimePrefixes: ["image/"],
});

router
  .route("/")
  .get(authenticate, authorizeUsersView, validationMiddleware.validate(listUsersQuerySchema), allUsers)
  .post(authenticate, authorize("users.create"), validationMiddleware.validate(createUserSchema), addUser);

router.get(
  "/:id/supervised-branches",
  authenticate,
  validationMiddleware.validate(userIdSchema),
  authorizeSelfOrPermission("users.view"),
  supervisedBranches
);

router.get(
  "/:id/branches",
  authenticate,
  authorize("branches.manage"),
  validationMiddleware.validate(userIdSchema),
  userBranches
);

router
  .route("/:id")
  .get(authenticate, validationMiddleware.validate(userIdSchema), authorizeOneUserView, oneUser)
  .patch(authenticate, validationMiddleware.validate(updateUserSchema), authorizeSelfOrPermission("users.update"), updateUser)
  .put(authenticate, validationMiddleware.validate(updateUserSchema), authorizeSelfOrPermission("users.update"), updateUser)
  .delete(authenticate, validationMiddleware.validate(userIdSchema), authorize("users.delete"), softDeleteUser);

router.delete("/:id/hard", authenticate, validationMiddleware.validate(userIdSchema), authorize("users.delete"), hardDeleteUser);
router.delete("/:id/soft", authenticate, validationMiddleware.validate(userIdSchema), authorize("users.delete"), softDeleteUser);

router.patch(
  "/:id/image",
  authenticate,
  validationMiddleware.validate(userIdSchema),
  authorizeSelfOrPermission("users.update"),
  uploadUserProfileImage,
  uploadUserImage
);
router.patch(
  "/:id/profile-image",
  authenticate,
  validationMiddleware.validate(userIdSchema),
  authorizeSelfOrPermission("users.update"),
  uploadUserProfileImage,
  uploadUserImage
);

export default router;
