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
} from "./vehicles.validation.js";

const router = Router();

router
  .route("/")
  // Judgment call: listing vehicles uses vehicles.track because it is a read-side fleet visibility action.
  .get(authenticate, authorize("vehicles.track"), validationMiddleware.validate(listVehiclesQuerySchema), allVehicles)
  .post(authenticate, authorize("vehicles.manage"), validationMiddleware.validate(createVehicleSchema), createVehicle);

router.get("/:id/current-holder", authenticate, authorize("vehicles.track"), validationMiddleware.validate(vehicleIdSchema), currentVehicleHolder);
router.get("/:id/handovers", authenticate, authorize("vehicles.track"), validationMiddleware.validate(vehicleIdSchema), vehicleHandoverHistory);
router.get("/:id/assignments", authenticate, authorize("vehicles.track"), validationMiddleware.validate(vehicleIdSchema), validationMiddleware.validate(vehicleHistoryQuerySchema), listVehicleAssignments);
router.get("/:id/checks", authenticate, authorize("vehicles.track"), validationMiddleware.validate(vehicleIdSchema), validationMiddleware.validate(vehicleHistoryQuerySchema), listVehicleChecks);
router.get("/:id/status-logs", authenticate, authorize("vehicles.track"), validationMiddleware.validate(vehicleIdSchema), validationMiddleware.validate(vehicleHistoryQuerySchema), listVehicleStatusLogs);
// Judgment call: inspection/check entries are treated as fleet management writes rather than tracking reads.
router.post("/:id/checks", authenticate, authorize("vehicles.manage"), validationMiddleware.validate(createVehicleCheckSchema), createVehicleCheck);
// Judgment call: status log writes are protected with vehicles.manage because they change operational fleet state.
router.post("/:id/status-logs", authenticate, authorize("vehicles.manage"), validationMiddleware.validate(createVehicleStatusLogSchema), createVehicleStatusLog);
// Judgment call: handovers are guarded by vehicles.manage because they alter custody and current holder state.
router.post("/:id/handover", authenticate, authorize("vehicles.manage"), validationMiddleware.validate(vehicleHandoverSchema), handoverVehicle);

router
  .route("/:id")
  .get(authenticate, authorize("vehicles.track"), validationMiddleware.validate(vehicleIdSchema), oneVehicle)
  .patch(authenticate, authorize("vehicles.manage"), validationMiddleware.validate(updateVehicleSchema), updateVehicle)
  .put(authenticate, authorize("vehicles.manage"), validationMiddleware.validate(updateVehicleSchema), updateVehicle)
  .delete(authenticate, authorize("vehicles.manage"), validationMiddleware.validate(vehicleIdSchema), deleteVehicle);

export default router;
