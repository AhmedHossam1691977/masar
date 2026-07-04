import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { dashboardSummary } from "./dashboard.controller.js";

const router = Router();

router.get("/summary", authenticate, dashboardSummary);

export default router;
