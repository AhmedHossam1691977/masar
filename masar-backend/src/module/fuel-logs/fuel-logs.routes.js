import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validationMiddleware } from "../../middleware/validation.js";
import { uploadSingleFile } from "../../services/fileUplode/fileUplode.js";
import { allFuelLogs, approveFuelLog, createFuelLog, deleteFuelLog, oneFuelLog, rejectFuelLog, updateFuelLog } from "./fuel-logs.controller.js";
import {
  approveFuelLogSchema,
  createFuelLogSchema,
  fuelLogIdSchema,
  listFuelLogsQuerySchema,
  rejectFuelLogSchema,
  updateFuelLogSchema,
} from "./fuel-logs.validation.js";

const router = Router();

const uploadFuelReceiptImage = uploadSingleFile("receiptImage", {
  uploadPath: "uploads/fuel-logs",
  maxFileSize: 5 * 1024 * 1024,
  allowedMimePrefixes: ["image/"],
});

router
  .route("/")
  .get(authenticate, authorize("fuel.view"), validationMiddleware.validate(listFuelLogsQuerySchema), allFuelLogs)
  .post(authenticate, authorize("fuel.create"), uploadFuelReceiptImage, validationMiddleware.validate(createFuelLogSchema), createFuelLog);

router
  .route("/:id")
  .get(authenticate, authorize("fuel.view"), validationMiddleware.validate(fuelLogIdSchema), oneFuelLog)
  .patch(
    authenticate,
    authorize("fuel.update"),
    validationMiddleware.validate(fuelLogIdSchema),
    uploadFuelReceiptImage,
    validationMiddleware.validate(updateFuelLogSchema),
    updateFuelLog
  )
  .delete(authenticate, authorize("fuel.delete"), validationMiddleware.validate(fuelLogIdSchema), deleteFuelLog);

router.patch("/:id/approve", authenticate, authorize("fuel.approve"), validationMiddleware.validate(approveFuelLogSchema), approveFuelLog);
router.patch("/:id/reject", authenticate, authorize("fuel.approve"), validationMiddleware.validate(rejectFuelLogSchema), rejectFuelLog);

export default router;
