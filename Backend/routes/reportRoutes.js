
import express from "express";

import {
  getReportOverview,
  getSitePerformance
} from "../controllers/reportController.js";

import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect);
router.use(authorizeRoles("admin", "safety_manager"));

router.get("/overview", getReportOverview);
router.get("/site-performance", getSitePerformance);

export default router;
