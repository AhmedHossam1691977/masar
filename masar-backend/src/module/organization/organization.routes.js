import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validationMiddleware } from "../../middleware/validation.js";
import { getOrganization, saveOrganization } from "./organization.controller.js";
import { organizationSchema, updateOrganizationSchema } from "./organization.validation.js";

const router = Router();

router
  .route("/")
  .get(authenticate, getOrganization)
  .post(authenticate, authorize("organization.manage"), validationMiddleware.validate(organizationSchema), saveOrganization)
  .put(authenticate, authorize("organization.manage"), validationMiddleware.validate(organizationSchema), saveOrganization)
  .patch(authenticate, authorize("organization.manage"), validationMiddleware.validate(updateOrganizationSchema), saveOrganization);

export default router;
