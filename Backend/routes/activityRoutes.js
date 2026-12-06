
import express from "express";

import {
  getActivityLogs,
  exportActivityLogs
} from "../controllers/activityController.js";

import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect);
router.use(authorizeRoles("admin"));

// Export all activity logs
router.get("/export", exportActivityLogs);

// Get paginated activity logs
router.get("/", getActivityLogs);

export default router;
