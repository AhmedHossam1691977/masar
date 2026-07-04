import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { AppError } from "../../utils/appError.js";
import { validationMiddleware } from "../../middleware/validation.js";
import {
  appendRoutePoints,
  delegateLocationHistory,
  endRoute,
  latestDelegateLocation,
  latestLocations,
  latestVisibleDelegateLocations,
  routeHistory,
  startRoute,
  submitLocationPing,
} from "./tracking.controller.js";
import {
  appendRoutePointsSchema,
  delegateIdSchema,
  delegateLocationHistoryQuerySchema,
  endRouteSchema,
  latestLocationQuerySchema,
  routeHistoryQuerySchema,
  routeIdSchema,
  startRouteSchema,
  submitLocationSchema,
} from "./tracking.validation.js";

const router = Router();

const authorizeOwnRouteHistoryOrTrackingView = async (req, res, next) => {
  if (!req.user) {
    return next(new AppError("Authentication required", 401));
  }

  if (!req.query.userId || String(req.query.userId) === String(req.user.id)) {
    req.query.userId = req.user.id;
    return next();
  }

  return authorize("tracking.view")(req, res, next);
};

router.post("/location", authenticate, authorize("tracking.submit"), validationMiddleware.validate(submitLocationSchema), submitLocationPing);
router.get("/latest", authenticate, authorize("tracking.view"), validationMiddleware.validate(latestLocationQuerySchema), latestLocations);
router.get("/delegates/latest", authenticate, authorize("tracking.view"), latestVisibleDelegateLocations);
router.get("/delegates/:delegateId/latest", authenticate, authorize("tracking.view"), validationMiddleware.validate(delegateIdSchema), latestDelegateLocation);
router.get(
  "/delegates/:delegateId/history",
  authenticate,
  authorize("tracking.view"),
  validationMiddleware.validate(delegateLocationHistoryQuerySchema),
  delegateLocationHistory
);
router.post("/routes/start", authenticate, authorize("tracking.submit"), validationMiddleware.validate(startRouteSchema), startRoute);
router.post("/routes/:id/points", authenticate, authorize("tracking.submit"), validationMiddleware.validate(appendRoutePointsSchema), appendRoutePoints);
router.patch("/routes/:id/end", authenticate, authorize("tracking.submit"), validationMiddleware.validate(endRouteSchema), endRoute);
router.get("/routes/history", authenticate, validationMiddleware.validate(routeHistoryQuerySchema), authorizeOwnRouteHistoryOrTrackingView, routeHistory);

export default router;
