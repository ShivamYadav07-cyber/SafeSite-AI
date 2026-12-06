
import express from "express";

import {
  createSafetyTraining,
  getAllSafetyTrainings,
  getSafetyTrainingById,
  updateSafetyTraining,
  deleteSafetyTraining,
  getSafetyTrainingStats,
  verifySafetyCertificate
} from "../controllers/safetyTrainingController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Public route: no login required.
// Keep this route before router.use(protect).
router.get(
  "/verify/:certificateNumber",
  verifySafetyCertificate
);

// All routes below require authentication.
router.use(protect);

// Statistics
router.get("/stats", getSafetyTrainingStats);

// CRUD routes
router.post("/", createSafetyTraining);
router.get("/", getAllSafetyTrainings);
router.get("/:id", getSafetyTrainingById);
router.put("/:id", updateSafetyTraining);
router.delete("/:id", deleteSafetyTraining);

export default router;
