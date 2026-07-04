import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import { validationMiddleware } from "../../middleware/validation.js";
import {
  allAssets,
  assignAsset,
  assetAssignments,
  createAsset,
  deleteAsset,
  oneAsset,
  returnAsset,
  updateAsset,
} from "./assets.controller.js";
import {
  assetIdSchema,
  assetAssignmentsQuerySchema,
  assignAssetSchema,
  createAssetSchema,
  listAssetsQuerySchema,
  returnAssetSchema,
  updateAssetSchema,
} from "./assets.validation.js";

const router = Router();

router
  .route("/")
  .get(authenticate, authorize("assets.view"), validationMiddleware.validate(listAssetsQuerySchema), allAssets)
  .post(authenticate, authorize("assets.manage"), validationMiddleware.validate(createAssetSchema), createAsset);

router.post("/:id/assign", authenticate, authorize("assets.manage"), validationMiddleware.validate(assignAssetSchema), assignAsset);
router.get("/:id/assignments", authenticate, authorize("assets.view"), validationMiddleware.validate(assetIdSchema), validationMiddleware.validate(assetAssignmentsQuerySchema), assetAssignments);
router.patch("/:id/return", authenticate, authorize("assets.manage"), validationMiddleware.validate(returnAssetSchema), returnAsset);

router
  .route("/:id")
  .get(authenticate, authorize("assets.view"), validationMiddleware.validate(assetIdSchema), oneAsset)
  .patch(authenticate, authorize("assets.manage"), validationMiddleware.validate(updateAssetSchema), updateAsset)
  .put(authenticate, authorize("assets.manage"), validationMiddleware.validate(updateAssetSchema), updateAsset)
  .delete(authenticate, authorize("assets.manage"), validationMiddleware.validate(assetIdSchema), deleteAsset);

export default router;
