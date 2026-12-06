
import express from "express";

import {
  analyzeAndSaveHazards
} from "../controllers/aiController.js";

import { protect } from "../middleware/authMiddleware.js";

import { authorizeRoles } from "../middleware/roleMiddleware.js";

import { upload } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.post(
  "/analyze-hazard",
  protect,
  authorizeRoles("admin", "safety_manager"),
  upload.single("image"),
  analyzeAndSaveHazards
);

export default router;
