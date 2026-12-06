
import mongoose from "mongoose";
import Inspection from "../models/Inspection.js";
import Site from "../models/Site.js";
import { logActivity } from "./activityController.js";

// Check site access
const checkSiteAccess = async (siteId, user) => {
  if (!mongoose.Types.ObjectId.isValid(siteId)) {
    return null;
  }

  const filter = { _id: siteId };

  if (user.role !== "admin") {
    filter.manager = user.id;
  }

  return await Site.findOne(filter);
};

// Calculate inspection score
const calculateScore = (checklist) => {
  const applicableItems = checklist.filter(
    (item) => item.status !== "not-applicable"
  );

  if (applicableItems.length === 0) {
    return 0;
  }

  const passedItems = applicableItems.filter(
    (item) => item.status === "pass"
  );

  return Math.round(
    (passedItems.length / applicableItems.length) * 100
  );
};

// 1. Create Inspection
export const createInspection = async (req, res) => {
  try {
    const {
      title,
      site,
      checklist,
      observations,
      recommendations,
      inspectionDate
    } = req.body;

    if (!title || !site || !Array.isArray(checklist) || checklist.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Title, site and checklist are required"
      });
    }

    const siteExists = await checkSiteAccess(site, req.user);

    if (!siteExists) {
      return res.status(404).json({
        success: false,
        message: "Site not found or access denied"
      });
    }

    const validStatuses = ["pass", "fail", "not-applicable"];

    for (const item of checklist) {
      if (!item.item || !validStatuses.includes(item.status)) {
        return res.status(400).json({
          success: false,
          message: "Each checklist item needs a valid item name and status"
        });
      }
    }

    const score = calculateScore(checklist);

    const inspection = await Inspection.create({
      title,
      site,
      inspector: req.user.id,
      checklist,
      score,
      result: score >= 80 ? "pass" : "fail",
      observations: observations || "",
      recommendations: recommendations || "",
      inspectionDate: inspectionDate || Date.now()
    });

    // Activity Log
    await logActivity({
      user: req.user,
      action: "CREATE",
      module: "INSPECTION",
      description: `Created inspection: ${inspection.title}`,
      ipAddress: req.ip
    });

    return res.status(201).json({
      success: true,
      message: "Inspection created successfully",
      inspection
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// 2. Get All Inspections
export const getAllInspections = async (req, res) => {
  try {
    const filter = {};

    if (req.query.site) {
      if (!mongoose.Types.ObjectId.isValid(req.query.site)) {
        return res.status(400).json({
          success: false,
          message: "Invalid site ID"
        });
      }
      filter.site = req.query.site;
    }

    if (req.query.result) {
      if (!["pass", "fail"].includes(req.query.result)) {
        return res.status(400).json({
          success: false,
          message: "Invalid result filter"
        });
      }
      filter.result = req.query.result;
    }

    if (req.user.role !== "admin") {
      const sites = await Site.find({
        manager: req.user.id
      }).select("_id");

      const siteIds = sites.map((item) => item._id);

      if (filter.site) {
        const hasAccess = siteIds.some(
          (id) => id.toString() === filter.site.toString()
        );

        if (!hasAccess) {
          return res.status(403).json({
            success: false,
            message: "Access denied to this site"
          });
        }
      } else {
        filter.site = { $in: siteIds };
      }
    }

    const inspections = await Inspection.find(filter)
      .populate("site", "siteName siteCode location")
      .populate("inspector", "name email")
      .sort({ inspectionDate: -1 });

    return res.status(200).json({
      success: true,
      count: inspections.length,
      inspections
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// 3. Get Single Inspection
export const getInspectionById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid inspection ID"
      });
    }

    const inspection = await Inspection.findById(req.params.id)
      .populate("site", "siteName siteCode location manager")
      .populate("inspector", "name email");

    if (!inspection) {
      return res.status(404).json({
        success: false,
        message: "Inspection not found"
      });
    }

    if (
      req.user.role !== "admin" &&
      inspection.site.manager.toString() !== req.user.id
    ) {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    return res.status(200).json({
      success: true,
      inspection
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// 4. Update Inspection
export const updateInspection = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid inspection ID"
      });
    }

    const inspection = await Inspection.findById(req.params.id);

    if (!inspection) {
      return res.status(404).json({
        success: false,
        message: "Inspection not found"
      });
    }

    const siteExists = await checkSiteAccess(
      inspection.site.toString(),
      req.user
    );

    if (!siteExists) {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    const allowedFields = [
      "title",
      "checklist",
      "observations",
      "recommendations",
      "status",
      "inspectionDate"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        inspection[field] = req.body[field];
      }
    });

    if (req.body.checklist !== undefined) {
      if (
        !Array.isArray(req.body.checklist) ||
        req.body.checklist.length === 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Checklist must contain at least one item"
        });
      }

      const validStatuses = ["pass", "fail", "not-applicable"];

      for (const item of inspection.checklist) {
        if (!item.item || !validStatuses.includes(item.status)) {
          return res.status(400).json({
            success: false,
            message: "Invalid checklist item"
          });
        }
      }

      inspection.score = calculateScore(inspection.checklist);
      inspection.result = inspection.score >= 80 ? "pass" : "fail";
    }

    await inspection.save();

    // Activity Log
    const description = inspection.status === "completed"
      ? `Completed inspection: ${inspection.title}`
      : `Updated inspection: ${inspection.title}`;

    await logActivity({
      user: req.user,
      action: "UPDATE",
      module: "INSPECTION",
      description,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: "Inspection updated successfully",
      inspection
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// 5. Delete Inspection
export const deleteInspection = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid inspection ID"
      });
    }

    const inspection = await Inspection.findById(req.params.id);

    if (!inspection) {
      return res.status(404).json({
        success: false,
        message: "Inspection not found"
      });
    }

    const siteExists = await checkSiteAccess(
      inspection.site.toString(),
      req.user
    );

    if (!siteExists) {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    const deletedInspectionTitle = inspection.title;

    await inspection.deleteOne();

    // Activity Log
    await logActivity({
      user: req.user,
      action: "DELETE",
      module: "INSPECTION",
      description: `Deleted inspection: ${deletedInspectionTitle}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: "Inspection deleted successfully"
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
