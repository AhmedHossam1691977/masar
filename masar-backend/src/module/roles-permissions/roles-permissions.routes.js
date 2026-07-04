import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validationMiddleware } from "../../middleware/validation.js";
import {
  allPermissions,
  allRoles,
  createRole,
  deleteRole,
  oneRole,
  replaceRolePermissions,
  rolePermissions,
  updateRole,
} from "./roles-permissions.controller.js";
import {
  createRoleSchema,
  listPermissionsQuerySchema,
  listRolesQuerySchema,
  roleIdSchema,
  updateRoleSchema,
  updateRolePermissionsSchema,
} from "./roles-permissions.validation.js";

const router = Router();

router
  .route("/roles")
  .get(authenticate, authorize("roles.manage"), validationMiddleware.validate(listRolesQuerySchema), allRoles)
  .post(authenticate, authorize("roles.manage"), validationMiddleware.validate(createRoleSchema), createRole);

router.get("/permissions", authenticate, authorize("permissions.manage"), validationMiddleware.validate(listPermissionsQuerySchema), allPermissions);
router.get("/roles/:id", authenticate, authorize("roles.manage"), validationMiddleware.validate(roleIdSchema), oneRole);
// Judgment call: viewing a role's assigned permissions is treated as a role management read.
router.get("/roles/:id/permissions", authenticate, authorize("roles.manage"), validationMiddleware.validate(roleIdSchema), rolePermissions);
// Judgment call: replacing a role permission set is guarded by permissions.manage because it changes RBAC grants, not just role metadata.
router.put("/roles/:id/permissions", authenticate, authorize("permissions.manage"), validationMiddleware.validate(updateRolePermissionsSchema), replaceRolePermissions);
router
  .route("/roles/:id")
  .patch(authenticate, authorize("roles.manage"), validationMiddleware.validate(updateRoleSchema), updateRole)
  .delete(authenticate, authorize("roles.manage"), validationMiddleware.validate(roleIdSchema), deleteRole);

export default router;
