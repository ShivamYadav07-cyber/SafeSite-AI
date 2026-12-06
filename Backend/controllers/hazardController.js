
import mongoose from "mongoose";
import Hazard from "../models/Hazard.js";
import Site from "../models/Site.js";
import { logActivity } from "./activityController.js";

// Check whether the logged-in user can access a site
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

// 1. Create Hazard
export const createHazard = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      severity,
      site,
      imageUrl
    } = req.body;

    if (!title || !description || !category || !site) {
      return res.status(400).json({
        success: false,
        message: "Title, description, category and site are required"
      });
    }

    const siteExists = await checkSiteAccess(site, req.user);

    if (!siteExists) {
      return res.status(404).json({
        success: false,
        message: "Site not found or access denied"
      });
    }

    const hazard = await Hazard.create({
      title,
      description,
      category,
      severity: severity || "medium",
      site,
      reportedBy: req.user.id,
      imageUrl: imageUrl || ""
    });

    // Activity Log
    await logActivity({
      user: req.user,
      action: "CREATE",
      module: "HAZARD",
      description: `Reported hazard: ${hazard.title}`,
      ipAddress: req.ip
    });

    return res.status(201).json({
      success: true,
      message: "Hazard reported successfully",
      hazard
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// 2. Get All Hazards
export const getAllHazards = async (req, res) => {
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

    if (req.query.status) {
      filter.status = req.query.status;
    }

    if (req.query.severity) {
      filter.severity = req.query.severity;
    }

    // Safety managers can only see hazards from their own sites
    if (req.user.role !== "admin") {
      const managedSites = await Site.find({
        manager: req.user.id
      }).select("_id");

      const siteIds = managedSites.map((item) => item._id);
      filter.site = filter.site
        ? {
            $in: siteIds.filter(
              (id) => id.toString() === filter.site.toString()
            )
          }
        : { $in: siteIds };
    }

    const hazards = await Hazard.find(filter)
      .populate("site", "siteName siteCode location")
      .populate("reportedBy", "name email")
      .populate("assignedTo", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: hazards.length,
      hazards
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// 3. Get Single Hazard
export const getHazardById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid hazard ID"
      });
    }

    const hazard = await Hazard.findById(req.params.id)
      .populate("site", "siteName siteCode location manager")
      .populate("reportedBy", "name email")
      .populate("assignedTo", "name email");

    if (!hazard) {
      return res.status(404).json({
        success: false,
        message: "Hazard not found"
      });
    }

    if (
      req.user.role !== "admin" &&
      hazard.site.manager.toString() !== req.user.id
    ) {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    return res.status(200).json({
      success: true,
      hazard
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// 4. Update Hazard
export const updateHazard = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid hazard ID"
      });
    }

    const hazard = await Hazard.findById(req.params.id);

    if (!hazard) {
      return res.status(404).json({
        success: false,
        message: "Hazard not found"
      });
    }

    const siteExists = await checkSiteAccess(
      hazard.site.toString(),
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
      "description",
      "category",
      "severity",
      "status",
      "imageUrl"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        hazard[field] = req.body[field];
      }
    });

    if (hazard.status === "resolved") {
      hazard.resolvedAt = hazard.resolvedAt || new Date();
    } else {
      hazard.resolvedAt = null;
    }

    await hazard.save();

    // Activity Log
    const actionDescription =
      hazard.status === "resolved"
        ? `Resolved hazard: ${hazard.title}`
        : `Updated hazard: ${hazard.title}`;

    await logActivity({
      user: req.user,
      action: "UPDATE",
      module: "HAZARD",
      description: actionDescription,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: "Hazard updated successfully",
      hazard
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// 5. Delete Hazard
export const deleteHazard = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid hazard ID"
      });
    }

    const hazard = await Hazard.findById(req.params.id);

    if (!hazard) {
      return res.status(404).json({
        success: false,
        message: "Hazard not found"
      });
    }

    const siteExists = await checkSiteAccess(
      hazard.site.toString(),
      req.user
    );

    if (!siteExists) {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    const deletedHazardTitle = hazard.title;

    await hazard.deleteOne();

    // Activity Log
    await logActivity({
      user: req.user,
      action: "DELETE",
      module: "HAZARD",
      description: `Deleted hazard: ${deletedHazardTitle}`,
      ipAddress: req.ip
    });

    return res.status(200).json({
      success: true,
      message: "Hazard deleted successfully"
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
