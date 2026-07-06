import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validationMiddleware } from "../../middleware/validation.js";
import { allOrders, oneOrder, updateOrderStatus } from "./orders.controller.js";
import { listOrdersQuerySchema, orderIdSchema, updateOrderStatusSchema } from "./orders.validation.js";

const router = Router();

router.get("/", authenticate, validationMiddleware.validate(listOrdersQuerySchema), allOrders);
router.get("/:id", authenticate, validationMiddleware.validate(orderIdSchema), oneOrder);
router.patch("/:id/status", authenticate, validationMiddleware.validate(updateOrderStatusSchema), updateOrderStatus);

export default router;
