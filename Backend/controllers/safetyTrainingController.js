
import mongoose from "mongoose";
import crypto from "crypto";

import SafetyTraining from "../models/SafetyTraining.js";
import Worker from "../models/Worker.js";
import Site from "../models/Site.js";

// =====================================
// HELPER: CHECK SITE OWNERSHIP
// =====================================

const checkSiteOwnership = (site, user) => {
  if (!site || !user) return false;

  if (user.role === "admin") return true;

  if (!site.manager) return false;

  return String(site.manager) === String(user.id);
};

// =====================================
// HELPER: CALCULATE CERTIFICATE STATUS
// =====================================

const getCertificateStatus = (expiryDate) => {
  if (!expiryDate) return "No Expiry";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiry = new Date(expiryDate);
  expiry.setHours(0, 0, 0, 0);

  if (expiry < today) return "Expired";

  const daysRemaining = Math.ceil(
    (expiry - today) / (1000 * 60 * 60 * 24)
  );

  if (daysRemaining <= 30) return "Expiring Soon";

  return "Valid";
};

// =====================================
// HELPER: GENERATE UNIQUE CERTIFICATE NUMBER
// =====================================

const generateCertificateNumber = async () => {
  const year = new Date().getFullYear();

  for (let attempt = 0; attempt < 5; attempt++) {
    const randomCode = crypto
      .randomBytes(6)
      .toString("hex")
      .toUpperCase();

    const certificateNumber = `SSA-${year}-${randomCode}`;

    const existingCertificate = await SafetyTraining.findOne({
      certificateNumber
    }).select("_id");

    if (!existingCertificate) {
      return certificateNumber;
    }
  }

  throw new Error("Unable to generate a unique certificate number");
};

// =====================================
// HELPER: FORMAT TRAINING
// =====================================

const formatTraining = (training) => {
  const item = training.toObject();

  item.certificateStatus = getCertificateStatus(
    item.certificateExpiryDate
  );

  return item;
};

// =====================================
// 1. CREATE SAFETY TRAINING
// =====================================

export const createSafetyTraining = async (req, res) => {
  try {
    const {
      worker,
      trainingName,
      trainerName,
      trainingDate,
      certificateIssueDate,
      certificateExpiryDate,
      notes
    } = req.body;

    if (
      !worker ||
      !trainingName?.trim() ||
      !trainerName?.trim() ||
      !trainingDate
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Worker, training name, trainer name and training date are required"
      });
    }

    if (!mongoose.isValidObjectId(worker)) {
      return res.status(400).json({
        success: false,
        message: "Invalid worker ID"
      });
    }

    const workerRecord = await Worker.findById(worker);

    if (!workerRecord) {
      return res.status(404).json({
        success: false,
        message: "Worker not found"
      });
    }

    const site = await Site.findById(workerRecord.site);

    if (!checkSiteOwnership(site, req.user)) {
      return res.status(403).json({
        success: false,
        message:
          "Access denied: You do not manage this worker's site"
      });
    }

    const parsedTrainingDate = new Date(trainingDate);

    if (Number.isNaN(parsedTrainingDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid training date"
      });
    }

    const parsedIssueDate = certificateIssueDate
      ? new Date(certificateIssueDate)
      : null;

    const parsedExpiryDate = certificateExpiryDate
      ? new Date(certificateExpiryDate)
      : null;

    if (
      parsedIssueDate &&
      Number.isNaN(parsedIssueDate.getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid certificate issue date"
      });
    }

    if (
      parsedExpiryDate &&
      Number.isNaN(parsedExpiryDate.getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid certificate expiry date"
      });
    }

    if (
      parsedIssueDate &&
      parsedExpiryDate &&
      parsedExpiryDate < parsedIssueDate
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Certificate expiry date cannot be before issue date"
      });
    }

    // Generate certificate number automatically.
    const certificateNumber =
      await generateCertificateNumber();

    const training = await SafetyTraining.create({
      worker: workerRecord._id,
      site: workerRecord.site,
      trainingName: trainingName.trim(),
      trainerName: trainerName.trim(),
      trainingDate: parsedTrainingDate,
      certificateNumber,
      certificateIssueDate: parsedIssueDate,
      certificateExpiryDate: parsedExpiryDate,
      notes: notes?.trim() || ""
    });

    const populatedTraining = await SafetyTraining.findById(
      training._id
    )
      .populate("worker", "name employeeId jobRole")
      .populate("site", "siteName siteCode");

    return res.status(201).json({
      success: true,
      message: "Safety training record created successfully",
      training: formatTraining(populatedTraining)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          "Certificate number already exists. Please try again."
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// =====================================
// 2. GET ALL SAFETY TRAINING RECORDS
// =====================================

export const getAllSafetyTrainings = async (req, res) => {
  try {
    const { worker, site } = req.query;

    const filter = {};

    if (worker) {
      if (!mongoose.isValidObjectId(worker)) {
        return res.status(400).json({
          success: false,
          message: "Invalid worker ID"
        });
      }

      filter.worker = worker;
    }

    if (site) {
      if (!mongoose.isValidObjectId(site)) {
        return res.status(400).json({
          success: false,
          message: "Invalid site ID"
        });
      }

      filter.site = site;
    }

    if (req.user.role !== "admin") {
      const managedSites = await Site.find({
        manager: req.user.id
      }).select("_id");

      const siteIds = managedSites.map((item) =>
        String(item._id)
      );

      if (site && !siteIds.includes(String(site))) {
        return res.status(403).json({
          success: false,
          message:
            "You cannot access this site's training records"
        });
      }

      filter.site = {
        $in: siteIds
      };
    }

    const trainings = await SafetyTraining.find(filter)
      .populate("worker", "name employeeId jobRole status")
      .populate("site", "siteName siteCode")
      .sort({ trainingDate: -1 });

    const formattedTrainings = trainings.map(formatTraining);

    return res.status(200).json({
      success: true,
      totalTrainings: formattedTrainings.length,
      trainings: formattedTrainings
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// =====================================
// 3. GET SINGLE SAFETY TRAINING
// =====================================

export const getSafetyTrainingById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid training ID"
      });
    }

    const training = await SafetyTraining.findById(id)
      .populate("worker", "name employeeId jobRole")
      .populate("site", "siteName siteCode manager");

    if (!training) {
      return res.status(404).json({
        success: false,
        message: "Training record not found"
      });
    }

    if (!checkSiteOwnership(training.site, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    return res.status(200).json({
      success: true,
      training: formatTraining(training)
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// =====================================
// 4. UPDATE SAFETY TRAINING
// =====================================

export const updateSafetyTraining = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid training ID"
      });
    }

    const training = await SafetyTraining.findById(id);

    if (!training) {
      return res.status(404).json({
        success: false,
        message: "Training record not found"
      });
    }

    const site = await Site.findById(training.site);

    if (!checkSiteOwnership(site, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    // Certificate number is intentionally not editable.
    const allowedFields = [
      "trainingName",
      "trainerName",
      "trainingDate",
      "certificateIssueDate",
      "certificateExpiryDate",
      "notes"
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (
          [
            "trainingDate",
            "certificateIssueDate",
            "certificateExpiryDate"
          ].includes(field)
        ) {
          if (req.body[field] === "" || req.body[field] === null) {
            training[field] =
              field === "trainingDate" ? training[field] : null;
          } else {
            const date = new Date(req.body[field]);

            if (Number.isNaN(date.getTime())) {
              return res.status(400).json({
                success: false,
                message: `Invalid ${field}`
              });
            }

            training[field] = date;
          }
        } else if (typeof req.body[field] === "string") {
          training[field] = req.body[field].trim();
        }
      }
    }

    if (
      training.certificateIssueDate &&
      training.certificateExpiryDate &&
      training.certificateExpiryDate <
        training.certificateIssueDate
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Certificate expiry date cannot be before issue date"
      });
    }

    await training.save();

    const updatedTraining = await SafetyTraining.findById(
      training._id
    )
      .populate("worker", "name employeeId jobRole")
      .populate("site", "siteName siteCode");

    return res.status(200).json({
      success: true,
      message: "Training record updated successfully",
      training: formatTraining(updatedTraining)
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// =====================================
// 5. DELETE SAFETY TRAINING
// =====================================

export const deleteSafetyTraining = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid training ID"
      });
    }

    const training = await SafetyTraining.findById(id);

    if (!training) {
      return res.status(404).json({
        success: false,
        message: "Training record not found"
      });
    }

    const site = await Site.findById(training.site);

    if (!checkSiteOwnership(site, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    await training.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Training record deleted successfully"
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// =====================================
// 6. GET TRAINING STATISTICS
// =====================================

export const getSafetyTrainingStats = async (req, res) => {
  try {
    let siteFilter = {};

    if (req.user.role !== "admin") {
      const managedSites = await Site.find({
        manager: req.user.id
      }).select("_id");

      siteFilter = {
        site: {
          $in: managedSites.map((item) => item._id)
        }
      };
    }

    const trainings = await SafetyTraining.find(siteFilter);

    const stats = {
      total: trainings.length,
      valid: 0,
      expiringSoon: 0,
      expired: 0,
      noExpiry: 0
    };

    trainings.forEach((training) => {
      const status = getCertificateStatus(
        training.certificateExpiryDate
      );

      if (status === "Valid") stats.valid++;
      if (status === "Expiring Soon") stats.expiringSoon++;
      if (status === "Expired") stats.expired++;
      if (status === "No Expiry") stats.noExpiry++;
    });

    return res.status(200).json({
      success: true,
      stats
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// =====================================
// 7. PUBLIC CERTIFICATE VERIFICATION
// =====================================

export const verifySafetyCertificate = async (req, res) => {
  try {
    const certificateNumber = req.params.certificateNumber
      ?.trim()
      .toUpperCase();

    if (
      !certificateNumber ||
      !/^SSA-\d{4}-[A-F0-9]{12}$/.test(certificateNumber)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid certificate number format"
      });
    }

    const training = await SafetyTraining.findOne({
      certificateNumber
    })
      .populate("worker", "name")
      .populate("site", "siteName siteCode");

    if (!training) {
      return res.status(404).json({
        success: true,
        verified: false,
        message: "Certificate not found. This certificate could not be verified."
      });
    }

    const certificateStatus = getCertificateStatus(
      training.certificateExpiryDate
    );

    const isExpired = certificateStatus === "Expired";

    return res.status(200).json({
      success: true,
      verified: !isExpired,
      message: isExpired
        ? "Certificate found, but it has expired."
        : "Certificate verified successfully.",
      certificate: {
        certificateNumber: training.certificateNumber,
        workerName: training.worker?.name || "N/A",
        trainingName: training.trainingName,
        trainerName: training.trainerName,
        trainingDate: training.trainingDate,
        certificateIssueDate: training.certificateIssueDate,
        certificateExpiryDate: training.certificateExpiryDate,
        certificateStatus,
        siteName: training.site?.siteName || "N/A",
        siteCode: training.site?.siteCode || "N/A"
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      verified: false,
      message: "Unable to verify certificate at this time."
    });
  }
};
