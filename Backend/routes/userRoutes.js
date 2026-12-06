
import express from "express";

import {
  getAllUsers,
  getSingleUser,
  updateUserStatus,
  updateUserRole
} from "../controllers/userController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Admin authorization middleware
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Admin permission required"
      });
    }

    next();
  };
};

router.use(protect);
router.use(authorizeRoles("admin"));

router.get("/", getAllUsers);
router.get("/:id", getSingleUser);
router.patch("/:id/status", updateUserStatus);
router.patch("/:id/role", updateUserRole);

export default router;
