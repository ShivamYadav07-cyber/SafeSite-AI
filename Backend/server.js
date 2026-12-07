
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import connectDB from "./config/db.js";

import testRoutes from "./routes/testRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import siteRoutes from "./routes/siteRoutes.js";
import workerRoutes from "./routes/workerRoutes.js";
import hazardRoutes from "./routes/hazardRoutes.js";
import inspectionRoutes from "./routes/inspectionRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import activityRoutes from "./routes/activityRoutes.js";
import safetyTrainingRoutes from "./routes/safetyTrainingRoutes.js";

import {
  startCertificateExpiryReminder
} from "./utils/certificateExpiryReminder.js";

import {
  startTrainingReminder
} from "./utils/trainingReminder.js";

dotenv.config();

const app = express();

// =====================================
// MIDDLEWARE
// =====================================

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// =====================================
// API ROUTES
// =====================================

app.use("/api", testRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/sites", siteRoutes);
app.use("/api/workers", workerRoutes);
app.use("/api/hazards", hazardRoutes);
app.use("/api/inspections", inspectionRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/activities", activityRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/users", userRoutes);
app.use("/api/trainings", safetyTrainingRoutes);

// =====================================
// DEBUG
// =====================================

console.log(
  "USER ROUTES MOUNTED:",
  userRoutes.stack?.map(route => route.route?.path)
);

// =====================================
// HOME ROUTE
// =====================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "SiteSafe AI Backend Running Successfully"
  });
});

// =====================================
// START SERVER
// =====================================

const startServer = async () => {
  try {
    await connectDB();

    // Start automatic reminder schedulers
    startCertificateExpiryReminder();
    startTrainingReminder();

    const PORT = process.env.PORT || 4000;

    app.listen(PORT,"0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
    });

  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
