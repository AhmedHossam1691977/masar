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
import orderRoutes from "./orders/orders.routes.js";
import rolesPermissionsRoutes from "./roles-permissions/roles-permissions.routes.js";
import supervisorDelegateRoutes from "./supervisor-delegates/supervisor-delegates.routes.js";
import trackingRoutes from "./tracking/tracking.routes.js";
import taskRoutes from "./tasks/tasks.routes.js";
import userRoutes from "./user/user.routes.js";
import vehicleRoutes from "./vehicles/vehicles.routes.js";
import authRouter from "./auth/auth.routes.js";
import keetaIntegrationRoutes from "./integrations/keeta.routes.js";

const mountedRouters = [
  { path: "/api/v1/assets", router: assetRoutes },
  { path: "/api/v1/audit", router: auditRoutes },
  { path: "/api/v1/branches", router: branchRoutes },
  { path: "/api/v1/chat", router: chatRoutes },
  { path: "/api/v1/dashboard", router: dashboardRoutes },
  { path: "/api/v1/fuel-logs", router: fuelLogRoutes },
  { path: "/api/v1/notifications", router: notificationRoutes },
  { path: "/api/v1/organization", router: organizationRoutes },
  { path: "/api/v1/orders", router: orderRoutes },
  { path: "/api/v1/roles-permissions", router: rolesPermissionsRoutes },
  { path: "/api/v1/supervisor-delegates", router: supervisorDelegateRoutes },
  { path: "/api/v1/tracking", router: trackingRoutes },
  { path: "/api/v1/tasks", router: taskRoutes },
  { path: "/api/v1/users", router: userRoutes },
  { path: "/api/v1/vehicles", router: vehicleRoutes },
  { path: "/api/v1/integrations/keeta", router: keetaIntegrationRoutes },
];

function bootstrap(app) {
  const httpDebug = process.env.HTTP_DEBUG !== "false";

  app.use("/uploads", express.static("uploads"));

  mountedRouters.forEach(({ path, router }) => {
    app.use(path, router);
  });

  if (httpDebug) {
    app.use("/api/v1/auth", (req, res, next) => {
      console.log(`[auth] reached authRouter ${req.method} ${req.originalUrl}`);
      next();
    });
  }

  app.use("/api/v1/auth", authRouter);
  app.set("mountedRouters", [...mountedRouters, { path: "/api/v1/auth", router: authRouter }]);

  app.get("/api/v1/", (req, res) => res.send("Masar API v1"));

  app.use((req, res, next) => {
    if (httpDebug) {
      console.log(`[404] Express handled unmatched route ${req.method} ${req.originalUrl}`);
    }

    next(new AppError(`Route ${req.originalUrl} not found`, 404));
  });

  app.use(errorHandling.handleError.bind(errorHandling));
}

export default bootstrap;
