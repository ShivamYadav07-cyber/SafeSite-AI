
import express from "express";

import {
  getDashboardStats,
  getRecentHazards,
  getRecentInspections
} from "../controllers/dashboardController.js";

import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect);
router.use(authorizeRoles("admin", "safety_manager"));

router.get("/stats", getDashboardStats);
router.get("/recent-hazards", getRecentHazards);
router.get("/recent-inspections", getRecentInspections);

export default router;
