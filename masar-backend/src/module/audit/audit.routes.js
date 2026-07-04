import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validationMiddleware } from "../../middleware/validation.js";
import { allAuditLogs } from "./audit.controller.js";
import { listAuditLogsQuerySchema } from "./audit.validation.js";

const router = Router();

router.get("/logs", authenticate, authorize("audit.view"), validationMiddleware.validate(listAuditLogsQuerySchema), allAuditLogs);

export default router;
