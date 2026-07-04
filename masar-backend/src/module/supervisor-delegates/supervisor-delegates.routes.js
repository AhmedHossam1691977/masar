import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validationMiddleware } from "../../middleware/validation.js";
import {
  allSupervisorDelegates,
  createSupervisorDelegate,
  delegatesForSupervisor,
  deleteSupervisorDelegate,
  oneSupervisorDelegate,
  supervisorsForDelegate,
  updateSupervisorDelegate,
} from "./supervisor-delegates.controller.js";
import {
  createSupervisorDelegateSchema,
  listSupervisorDelegatesQuerySchema,
  supervisorDelegateIdSchema,
  supervisorUserIdSchema,
  updateSupervisorDelegateSchema,
} from "./supervisor-delegates.validation.js";

const router = Router();

router.use(authenticate, authorize("supervisor_delegates.manage"));

router.get("/", validationMiddleware.validate(listSupervisorDelegatesQuerySchema), allSupervisorDelegates);
router.post("/", validationMiddleware.validate(createSupervisorDelegateSchema), createSupervisorDelegate);
router.get("/supervisors/:id/delegates", validationMiddleware.validate(supervisorUserIdSchema), delegatesForSupervisor);
router.get("/delegates/:id/supervisors", validationMiddleware.validate(supervisorUserIdSchema), supervisorsForDelegate);
router
  .route("/:id")
  .get(validationMiddleware.validate(supervisorDelegateIdSchema), oneSupervisorDelegate)
  .patch(validationMiddleware.validate(updateSupervisorDelegateSchema), updateSupervisorDelegate)
  .delete(validationMiddleware.validate(supervisorDelegateIdSchema), deleteSupervisorDelegate);

export default router;
