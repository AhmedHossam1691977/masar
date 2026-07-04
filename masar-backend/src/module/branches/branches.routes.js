import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validationMiddleware } from "../../middleware/validation.js";
import {
  allBranches,
  addBranchMember,
  assignBranchSupervisor,
  branchMembers,
  branchSupervisors,
  createBranch,
  oneBranch,
  removeBranchMember,
  removeBranchSupervisor,
  updateBranch,
} from "./branches.controller.js";
import {
  assignBranchMemberSchema,
  assignBranchSupervisorSchema,
  branchIdSchema,
  branchMemberParamsSchema,
  branchSupervisorParamsSchema,
  createBranchSchema,
  updateBranchSchema,
} from "./branches.validation.js";

const router = Router();

router.use(authenticate, authorize("branches.manage"));

router.route("/").get(allBranches).post(validationMiddleware.validate(createBranchSchema), createBranch);
router.get("/:id/members", validationMiddleware.validate(branchIdSchema), branchMembers);
router.post("/:id/members", validationMiddleware.validate(assignBranchMemberSchema), addBranchMember);
router.delete("/:id/members/:userId", validationMiddleware.validate(branchMemberParamsSchema), removeBranchMember);
router.get("/:id/supervisors", validationMiddleware.validate(branchIdSchema), branchSupervisors);
router.post("/:id/supervisors", validationMiddleware.validate(assignBranchSupervisorSchema), assignBranchSupervisor);
router.delete("/:id/supervisors/:userId", validationMiddleware.validate(branchSupervisorParamsSchema), removeBranchSupervisor);
router.route("/:id").get(validationMiddleware.validate(branchIdSchema), oneBranch).patch(validationMiddleware.validate(updateBranchSchema), updateBranch);

export default router;
