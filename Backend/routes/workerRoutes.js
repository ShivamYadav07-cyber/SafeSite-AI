
import express from "express";

import {
  createWorker,
  getAllWorkers,
  getWorkerById,
  updateWorker,
  deleteWorker
} from "../controllers/workerController.js";

import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// All worker APIs require login
router.use(protect);

router.use(authorizeRoles("admin", "safety_manager"));

// Create Worker
router.post("/", createWorker);

// Get All Workers / Filter by site or status
router.get("/", getAllWorkers);

// Get Single Worker
router.get("/:id", getWorkerById);

// Update Worker
router.put("/:id", updateWorker);

// Delete Worker
router.delete("/:id", deleteWorker);

export default router;
