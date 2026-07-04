import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { authorizeSelfOrPermission } from "../../middleware/authorizeSelfOrPermission.js";
import { validationMiddleware } from "../../middleware/validation.js";
import { uploadSingleFile } from "../../services/fileUplode/fileUplode.js";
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

const router = Router();

const uploadUserProfileImage = uploadSingleFile("image", {
  uploadPath: "uploads/users",
  maxFileSize: 5 * 1024 * 1024,
  allowedMimePrefixes: ["image/"],
});

router
  .route("/")
  .get(authenticate, authorize("users.view"), validationMiddleware.validate(listUsersQuerySchema), allUsers)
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
  .get(authenticate, validationMiddleware.validate(userIdSchema), authorizeSelfOrPermission("users.view"), oneUser)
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
