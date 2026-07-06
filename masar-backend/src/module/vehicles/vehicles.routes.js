import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validationMiddleware } from "../../middleware/validation.js";
import {
  createVehicle,
  allVehicles,
  oneVehicle,
  updateVehicle,
  deleteVehicle,
  currentVehicleHolder,
  createVehicleCheck,
  createVehicleStatusLog,
  handoverVehicle,
  listVehicleAssignments,
  listVehicleChecks,
  listVehicleStatusLogs,
  vehicleHandoverHistory,
  listPendingHandovers,
  acceptHandover,
  rejectHandover,
  getMyVehicle,
} from "./vehicles.controller.js";
import {
  createVehicleCheckSchema,
  createVehicleSchema,
  createVehicleStatusLogSchema,
  listVehiclesQuerySchema,
  updateVehicleSchema,
  vehicleHistoryQuerySchema,
  vehicleHandoverSchema,
  vehicleIdSchema,
  acceptHandoverSchema,
  rejectHandoverSchema,
} from "./vehicles.validation.js";
import { uploadSingleFile } from "../../services/fileUplode/fileUplode.js";

const uploadHandoverImage = uploadSingleFile("image", {
  uploadPath: "uploads/handovers",
  maxFileSize: 5 * 1024 * 1024,
  allowedMimePrefixes: ["image/"],
});

const authorizeVehiclesTrack = (req, res, next) => {
  const roleName = String(req.user?.roleDetails?.name || "").toLowerCase();
  if (roleName === "supervisor") {
    return next();
  }
  return authorize("vehicles.track")(req, res, next);
};

const router = Router();

router
  .route("/")
  // Judgment call: listing vehicles uses vehicles.track because it is a read-side fleet visibility action.
  .get(authenticate, authorizeVehiclesTrack, validationMiddleware.validate(listVehiclesQuerySchema), allVehicles)
  .post(authenticate, authorize("vehicles.manage"), validationMiddleware.validate(createVehicleSchema), createVehicle);

router.get("/handovers/pending", authenticate, listPendingHandovers);
router.get("/my-vehicle", authenticate, getMyVehicle);
router.patch("/handovers/:handoverId/accept", authenticate, uploadHandoverImage, validationMiddleware.validate(acceptHandoverSchema), acceptHandover);
router.patch("/handovers/:handoverId/reject", authenticate, validationMiddleware.validate(rejectHandoverSchema), rejectHandover);

router.get("/:id/current-holder", authenticate, authorize("vehicles.track"), validationMiddleware.validate(vehicleIdSchema), currentVehicleHolder);
router.get("/:id/handovers", authenticate, authorize("vehicles.track"), validationMiddleware.validate(vehicleIdSchema), vehicleHandoverHistory);
router.get("/:id/assignments", authenticate, authorize("vehicles.track"), validationMiddleware.validate(vehicleIdSchema), validationMiddleware.validate(vehicleHistoryQuerySchema), listVehicleAssignments);
router.get("/:id/checks", authenticate, authorize("vehicles.track"), validationMiddleware.validate(vehicleIdSchema), validationMiddleware.validate(vehicleHistoryQuerySchema), listVehicleChecks);
router.get("/:id/status-logs", authenticate, authorize("vehicles.track"), validationMiddleware.validate(vehicleIdSchema), validationMiddleware.validate(vehicleHistoryQuerySchema), listVehicleStatusLogs);
// Judgment call: inspection/check entries are treated as fleet management writes rather than tracking reads.
router.post("/:id/checks", authenticate, authorize("vehicles.manage"), validationMiddleware.validate(createVehicleCheckSchema), createVehicleCheck);
// Judgment call: status log writes are protected with vehicles.manage because they change operational fleet state.
router.post("/:id/status-logs", authenticate, authorize("vehicles.manage"), validationMiddleware.validate(createVehicleStatusLogSchema), createVehicleStatusLog);
// Judgment call: handovers are guarded inside controller because custody holders and supervisors can both initiate them.
router.post("/:id/handover", authenticate, validationMiddleware.validate(vehicleHandoverSchema), handoverVehicle);

router
  .route("/:id")
  .get(authenticate, authorizeVehiclesTrack, validationMiddleware.validate(vehicleIdSchema), oneVehicle)
  .patch(authenticate, authorize("vehicles.manage"), validationMiddleware.validate(updateVehicleSchema), updateVehicle)
  .put(authenticate, authorize("vehicles.manage"), validationMiddleware.validate(updateVehicleSchema), updateVehicle)
  .delete(authenticate, authorize("vehicles.manage"), validationMiddleware.validate(vehicleIdSchema), deleteVehicle);

export default router;
