
import express from "express";

import {
  createHazard,
  getAllHazards,
  getHazardById,
  updateHazard,
  deleteHazard
} from "../controllers/hazardController.js";

import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect);
router.use(authorizeRoles("admin", "safety_manager"));

router.post("/", createHazard);
router.get("/", getAllHazards);
router.get("/:id", getHazardById);
router.put("/:id", updateHazard);
router.delete("/:id", deleteHazard);

export default router;
