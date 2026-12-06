
import express from "express";

import {
  createSite,
  getAllSites,
  getSiteById,
  updateSite,
  deleteSite
} from "../controllers/siteController.js";

import { protect } from "../middleware/authMiddleware.js";

import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// All routes require authentication
router.use(protect);

// Admin and Safety Manager routes
router.post(
  "/",
  authorizeRoles("admin", "safety_manager"),
  createSite
);

router.get(
  "/",
  authorizeRoles("admin", "safety_manager"),
  getAllSites
);

router.get(
  "/:id",
  authorizeRoles("admin", "safety_manager"),
  getSiteById
);

router.put(
  "/:id",
  authorizeRoles("admin", "safety_manager"),
  updateSite
);

router.delete(
  "/:id",
  authorizeRoles("admin", "safety_manager"),
  deleteSite
);

export default router;
