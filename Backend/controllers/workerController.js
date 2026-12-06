
import mongoose from "mongoose";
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
// 1. CREATE WORKER
// =====================================

export const createWorker = async (req, res) => {
  try {
    const {
      name,
      employeeId,
      email,
      phone,
      jobRole,
      site,
      joiningDate,
    } = req.body;

    if (!name || !employeeId || !phone || !jobRole || !site) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required worker details",
      });
    }

    if (!mongoose.isValidObjectId(site)) {
      return res.status(400).json({
        success: false,
        message: "Invalid site ID",
      });
    }

    const siteFilter =
      req.user.role === "admin"
        ? { _id: site }
        : { _id: site, manager: req.user.id };

    const existingSite = await Site.findOne(siteFilter);

    if (!existingSite) {
      return res.status(404).json({
        success: false,
        message: "Site not found or access denied",
      });
    }

    const existingWorker = await Worker.findOne({
      employeeId: employeeId.trim(),
    });

    if (existingWorker) {
      return res.status(409).json({
        success: false,
        message: "Employee ID already exists",
      });
    }

    const worker = await Worker.create({
      name: name.trim(),
      employeeId: employeeId.trim(),
      email,
      phone,
      jobRole,
      site: existingSite._id,
      joiningDate,
    });

    existingSite.totalWorkers =
      (existingSite.totalWorkers || 0) + 1;

    await existingSite.save();

    return res.status(201).json({
      success: true,
      message: "Worker registered successfully",
      worker,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================
// 2. GET ALL WORKERS
// =====================================


export const getAllWorkers = async (req, res) => {
  try {
    const { site, status } = req.query;

    console.log("\n========== WORKER DEBUG ==========");
    console.log("Logged-in Role:", req.user.role);
    console.log("MongoDB Database:", mongoose.connection.name);
    console.log("Worker Collection:", Worker.collection.name);

    const databaseWorkerCount = await Worker.countDocuments({});

    console.log(
      "Total Workers in Database:",
      databaseWorkerCount
    );

    const filter = {};

    if (site) {
      if (!mongoose.isValidObjectId(site)) {
        return res.status(400).json({
          success: false,
          message: "Invalid site ID",
        });
      }

      filter.site = site;
    }

    if (status) {
      if (!["active", "inactive"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid worker status",
        });
      }

      filter.status = status;
    }

    if (req.user.role !== "admin") {
      const managedSites = await Site.find({
        manager: req.user.id,
      }).select("_id");

      const siteIds = managedSites.map((item) => item._id);

      if (
        site &&
        !siteIds.some((id) => String(id) === String(site))
      ) {
        return res.status(403).json({
          success: false,
          message: "You cannot access this site's workers",
        });
      }

      filter.site = {
        $in: siteIds,
      };
    }

    console.log("Applied Worker Filter:", filter);

    const workers = await Worker.find(filter)
      .populate({
        path: "site",
        select: "siteName siteCode location manager",
        populate: {
          path: "manager",
          select: "name email",
        },
      })
      .sort({ createdAt: -1 });

    console.log("Workers Returned:", workers.length);
    console.log("========== END DEBUG ==========\n");

    return res.status(200).json({
      success: true,
      totalWorkers: workers.length,
      workers,
    });

  } catch (error) {
    console.error("Get All Workers Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


// =====================================
// 3. GET SINGLE WORKER
// =====================================

export const getWorkerById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid worker ID",
      });
    }

    const worker = await Worker.findById(id).populate({
      path: "site",
      select: "siteName siteCode location manager",
      populate: {
        path: "manager",
        select: "name email",
      },
    });

    if (!worker) {
      return res.status(404).json({
        success: false,
        message: "Worker not found",
      });
    }

    if (!checkSiteOwnership(worker.site, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Access denied: You do not manage this site",
      });
    }

    return res.status(200).json({
      success: true,
      worker,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================
// 4. UPDATE WORKER
// =====================================

export const updateWorker = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid worker ID",
      });
    }

    const worker = await Worker.findById(id);

    if (!worker) {
      return res.status(404).json({
        success: false,
        message: "Worker not found",
      });
    }

    // Verify current site ownership
    const currentSite = await Site.findById(worker.site);

    if (!checkSiteOwnership(currentSite, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Access denied: You do not manage this site",
      });
    }

    const allowedFields = [
      "name",
      "email",
      "phone",
      "jobRole",
      "joiningDate",
      "status",
      "safetyTrainingCompleted",
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        worker[field] = req.body[field];
      }
    }

    // Verify and handle site reassignment
    if (req.body.site !== undefined) {
      if (!mongoose.isValidObjectId(req.body.site)) {
        return res.status(400).json({
          success: false,
          message: "Invalid new site ID",
        });
      }

      const newSite = await Site.findById(req.body.site);

      if (!newSite || !checkSiteOwnership(newSite, req.user)) {
        return res.status(403).json({
          success: false,
          message: "New site not found or access denied",
        });
      }

      const oldSiteId = String(worker.site);
      const newSiteId = String(newSite._id);

      if (oldSiteId !== newSiteId) {
        currentSite.totalWorkers = Math.max(
          0,
          (currentSite.totalWorkers || 0) - 1
        );

        newSite.totalWorkers =
          (newSite.totalWorkers || 0) + 1;

        await currentSite.save();
        await newSite.save();

        worker.site = newSite._id;
      }
    }

    await worker.save();

    const updatedWorker = await Worker.findById(worker._id)
      .populate({
        path: "site",
        select: "siteName siteCode location manager",
        populate: {
          path: "manager",
          select: "name email",
        },
      });

    return res.status(200).json({
      success: true,
      message: "Worker updated successfully",
      worker: updatedWorker,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================
// 5. DELETE WORKER
// =====================================

export const deleteWorker = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid worker ID",
      });
    }

    const worker = await Worker.findById(id);

    if (!worker) {
      return res.status(404).json({
        success: false,
        message: "Worker not found",
      });
    }

    const site = await Site.findById(worker.site);

    if (!checkSiteOwnership(site, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Access denied: You do not manage this site",
      });
    }

    await worker.deleteOne();

    if (site) {
      site.totalWorkers = Math.max(
        0,
        (site.totalWorkers || 0) - 1
      );

      await site.save();
    }

    return res.status(200).json({
      success: true,
      message: "Worker deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
