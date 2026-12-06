
import express from "express";

import { protect } from "../middleware/authMiddleware.js";

import {
  authorizeRoles
} from "../middleware/roleMiddleware.js";

const router = express.Router();

// Admin only
router.get(
  "/dashboard",
  protect,
  authorizeRoles("admin"),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome to SiteSafe AI Admin Dashboard",
      user: req.user
    });
  }
);

// Admin and Safety Manager
router.get(
  "/manager-area",
  protect,
  authorizeRoles("admin", "safety_manager"),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome to SiteSafe AI Safety Management",
      user: req.user
    });
  }
);

export default router;
