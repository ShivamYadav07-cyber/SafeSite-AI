
import express from "express";

import {
  createInspection,
  getAllInspections,
  getInspectionById,
  updateInspection,
  deleteInspection
} from "../controllers/inspectionController.js";

import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect);
router.use(authorizeRoles("admin", "safety_manager"));

router.post("/", createInspection);
router.get("/", getAllInspections);
router.get("/:id", getInspectionById);
router.put("/:id", updateInspection);
router.delete("/:id", deleteInspection);

export default router;
