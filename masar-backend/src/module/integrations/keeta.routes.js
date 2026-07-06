import { Router } from "express";
import { verifyKeetaWebhook } from "../../middleware/verifyKeetaWebhook.js";
import { validationMiddleware } from "../../middleware/validation.js";
import { keetaOrderWebhookSchema } from "../orders/orders.validation.js";
import { receiveKeetaOrder } from "./keeta.controller.js";

const router = Router();

router.post("/orders", verifyKeetaWebhook, validationMiddleware.validate(keetaOrderWebhookSchema), receiveKeetaOrder);

export default router;
