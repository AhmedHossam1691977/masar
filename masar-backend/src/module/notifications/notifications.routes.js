import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validationMiddleware } from "../../middleware/validation.js";
import { allNotifications, markAllNotificationsRead, markNotificationRead } from "./notifications.controller.js";
import { listNotificationsQuerySchema, notificationIdSchema } from "./notifications.validation.js";

const router = Router();

// Judgment call: notifications are scoped to the current user, so authenticate is required but no extra permission is enforced because there is no seeded notifications permission.
router.get("/", authenticate, validationMiddleware.validate(listNotificationsQuerySchema), allNotifications);
// Judgment call: notifications are scoped to the current user, so authenticate is required but no extra permission is enforced because there is no seeded notifications permission.
router.patch("/read-all", authenticate, markAllNotificationsRead);
// Judgment call: notifications are scoped to the current user, so authenticate is required but no extra permission is enforced because there is no seeded notifications permission.
router.patch("/:id/read", authenticate, validationMiddleware.validate(notificationIdSchema), markNotificationRead);

export default router;
