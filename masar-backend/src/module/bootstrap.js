import express from "express";
import { AppError } from "../utils/appError.js";
import { errorHandling } from "../middleware/globalErrorHandler.js";
import assetRoutes from "./assets/assets.routes.js";
import auditRoutes from "./audit/audit.routes.js";
import branchRoutes from "./branches/branches.routes.js";
import chatRoutes from "./chat/chat.routes.js";
import dashboardRoutes from "./dashboard/dashboard.routes.js";
import fuelLogRoutes from "./fuel-logs/fuel-logs.routes.js";
import notificationRoutes from "./notifications/notifications.routes.js";
import organizationRoutes from "./organization/organization.routes.js";
import rolesPermissionsRoutes from "./roles-permissions/roles-permissions.routes.js";
import supervisorDelegateRoutes from "./supervisor-delegates/supervisor-delegates.routes.js";
import trackingRoutes from "./tracking/tracking.routes.js";
import taskRoutes from "./tasks/tasks.routes.js";
import userRoutes from "./user/user.routes.js";
import vehicleRoutes from "./vehicles/vehicles.routes.js";
import authRouter from "./auth/auth.routes.js";

function bootstrap(app) {
  app.use("/uploads", express.static("uploads"));
  app.use("/api/v1/assets", assetRoutes);
  app.use("/api/v1/audit", auditRoutes);
  app.use("/api/v1/branches", branchRoutes);
  app.use("/api/v1/chat", chatRoutes);
  app.use("/api/v1/dashboard", dashboardRoutes);
  app.use("/api/v1/fuel-logs", fuelLogRoutes);
  app.use("/api/v1/notifications", notificationRoutes);
  app.use("/api/v1/organization", organizationRoutes);
  app.use("/api/v1/roles-permissions", rolesPermissionsRoutes);
  app.use("/api/v1/supervisor-delegates", supervisorDelegateRoutes);
  app.use("/api/v1/tracking", trackingRoutes);
  app.use("/api/v1/tasks", taskRoutes);
  app.use("/api/v1/users", userRoutes);
  app.use("/api/v1/vehicles", vehicleRoutes);

  app.use("/api/v1/auth", authRouter);

  app.get('/api/v1/', (req, res) => res.send('Masar API v1'))

  app.use((req, res, next) => {
    next(new AppError(`Route ${req.originalUrl} not found`, 404));
  });

  app.use(errorHandling.handleError.bind(errorHandling));
}

export default bootstrap;
