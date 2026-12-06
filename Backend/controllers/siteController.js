
import mongoose from "mongoose";
import Site from "../models/Site.js";

// CREATE SITE
export const createSite = async (req, res) => {
  try {
    const {
      siteName,
      siteCode,
      location,
      description,
      startDate,
      expectedEndDate
    } = req.body;

    if (!siteName || !siteCode || !location) {
      return res.status(400).json({
        success: false,
        message: "Site name, site code and location are required"
      });
    }

    const existingSite = await Site.findOne({
      siteCode: siteCode.trim()
    });

    if (existingSite) {
      return res.status(409).json({
        success: false,
        message: "Site code already exists"
      });
    }

    const site = await Site.create({
      siteName,
      siteCode,
      location,
      description,
      startDate,
      expectedEndDate,
      manager: req.user.id,
      status: "planning"
    });

    res.status(201).json({
      success: true,
      message: "Construction site created successfully",
      site
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// GET ALL SITES
export const getAllSites = async (req, res) => {
  try {
    const filter =
      req.user.role === "admin"
        ? {}
        : { manager: req.user.id };

    const sites = await Site.find(filter)
      .populate("manager", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      totalSites: sites.length,
      sites
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// GET SINGLE SITE
export const getSiteById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid site ID"
      });
    }

    const filter =
      req.user.role === "admin"
        ? { _id: id }
        : { _id: id, manager: req.user.id };

    const site = await Site.findOne(filter)
      .populate("manager", "name email");

    if (!site) {
      return res.status(404).json({
        success: false,
        message: "Site not found"
      });
    }

    res.status(200).json({
      success: true,
      site
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// UPDATE SITE
export const updateSite = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid site ID"
      });
    }

    const filter =
      req.user.role === "admin"
        ? { _id: id }
        : { _id: id, manager: req.user.id };

    const allowedFields = [
      "siteName",
      "siteCode",
      "location",
      "description",
      "startDate",
      "expectedEndDate",
      "status"
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update"
      });
    }

    if (updates.siteCode) {
      const duplicate = await Site.findOne({
        siteCode: updates.siteCode.trim(),
        _id: { $ne: id }
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Site code already exists"
        });
      }
    }

    const site = await Site.findOneAndUpdate(
      filter,
      updates,
      {
        new: true,
        runValidators: true
      }
    ).populate("manager", "name email");

    if (!site) {
      return res.status(404).json({
        success: false,
        message: "Site not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Site updated successfully",
      site
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// DELETE SITE
export const deleteSite = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid site ID"
      });
    }

    const filter =
      req.user.role === "admin"
        ? { _id: id }
        : { _id: id, manager: req.user.id };

    const site = await Site.findOneAndDelete(filter);

    if (!site) {
      return res.status(404).json({
        success: false,
        message: "Site not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Site deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
