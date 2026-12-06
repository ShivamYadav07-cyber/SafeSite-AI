
import Site from "../models/Site.js";
import Worker from "../models/Worker.js";
import Hazard from "../models/Hazard.js";
import Inspection from "../models/Inspection.js";

// Get sites accessible to the logged-in user
const getAccessibleSiteIds = async (user) => {
  const filter = user.role === "admin"
    ? {}
    : { manager: user.id };

  const sites = await Site.find(filter).select("_id");

  return sites.map((site) => site._id);
};

// =====================================
// 1. REPORT OVERVIEW
// =====================================

export const getReportOverview = async (req, res) => {
  try {
    const siteIds = await getAccessibleSiteIds(req.user);

    const siteFilter = { _id: { $in: siteIds } };
    const workerFilter = { site: { $in: siteIds } };
    const hazardFilter = { site: { $in: siteIds } };
    const inspectionFilter = { site: { $in: siteIds } };

    const [
      totalSites,
      activeSites,
      completedSites,
      totalWorkers,
      activeWorkers,
      inactiveWorkers,
      totalHazards,
      openHazards,
      inProgressHazards,
      resolvedHazards,
      criticalHazards,
      totalInspections,
      passedInspections,
      failedInspections
    ] = await Promise.all([
      Site.countDocuments(siteFilter),
      Site.countDocuments({ ...siteFilter, status: "active" }),
      Site.countDocuments({ ...siteFilter, status: "completed" }),

      Worker.countDocuments(workerFilter),
      Worker.countDocuments({ ...workerFilter, status: "active" }),
      Worker.countDocuments({ ...workerFilter, status: "inactive" }),

      Hazard.countDocuments(hazardFilter),
      Hazard.countDocuments({ ...hazardFilter, status: "open" }),
      Hazard.countDocuments({ ...hazardFilter, status: "in-progress" }),
      Hazard.countDocuments({ ...hazardFilter, status: "resolved" }),
      Hazard.countDocuments({ ...hazardFilter, severity: "critical" }),

      Inspection.countDocuments(inspectionFilter),
      Inspection.countDocuments({ ...inspectionFilter, result: "pass" }),
      Inspection.countDocuments({ ...inspectionFilter, result: "fail" })
    ]);

    const inspectionPassPercentage = totalInspections > 0
      ? Math.round((passedInspections / totalInspections) * 100)
      : 0;

    return res.status(200).json({
      success: true,
      overview: {
        sites: {
          total: totalSites,
          active: activeSites,
          completed: completedSites
        },
        workers: {
          total: totalWorkers,
          active: activeWorkers,
          inactive: inactiveWorkers
        },
        hazards: {
          total: totalHazards,
          open: openHazards,
          inProgress: inProgressHazards,
          resolved: resolvedHazards,
          critical: criticalHazards
        },
        inspections: {
          total: totalInspections,
          passed: passedInspections,
          failed: failedInspections,
          passPercentage: inspectionPassPercentage
        }
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// =====================================
// 2. SITE-WISE SAFETY PERFORMANCE
// =====================================

export const getSitePerformance = async (req, res) => {
  try {
    const siteIds = await getAccessibleSiteIds(req.user);

    const sites = await Site.find({
      _id: { $in: siteIds }
    }).select("siteName siteCode location status");

    const [workerStats, hazardStats, inspectionStats] = await Promise.all([
      Worker.aggregate([
        { $match: { site: { $in: siteIds } } },
        {
          $group: {
            _id: "$site",
            totalWorkers: { $sum: 1 },
            activeWorkers: {
              $sum: {
                $cond: [{ $eq: ["$status", "active"] }, 1, 0]
              }
            }
          }
        }
      ]),

      Hazard.aggregate([
        { $match: { site: { $in: siteIds } } },
        {
          $group: {
            _id: "$site",
            totalHazards: { $sum: 1 },
            openHazards: {
              $sum: {
                $cond: [{ $eq: ["$status", "open"] }, 1, 0]
              }
            },
            resolvedHazards: {
              $sum: {
                $cond: [{ $eq: ["$status", "resolved"] }, 1, 0]
              }
            },
            criticalHazards: {
              $sum: {
                $cond: [{ $eq: ["$severity", "critical"] }, 1, 0]
              }
            }
          }
        }
      ]),

      Inspection.aggregate([
        { $match: { site: { $in: siteIds } } },
        {
          $group: {
            _id: "$site",
            totalInspections: { $sum: 1 },
            passedInspections: {
              $sum: {
                $cond: [{ $eq: ["$result", "pass"] }, 1, 0]
              }
            },
            failedInspections: {
              $sum: {
                $cond: [{ $eq: ["$result", "fail"] }, 1, 0]
              }
            },
            averageScore: { $avg: "$score" }
          }
        }
      ])
    ]);

    const workerMap = new Map(
      workerStats.map((item) => [item._id.toString(), item])
    );

    const hazardMap = new Map(
      hazardStats.map((item) => [item._id.toString(), item])
    );

    const inspectionMap = new Map(
      inspectionStats.map((item) => [item._id.toString(), item])
    );

    const performance = sites.map((site) => {
      const id = site._id.toString();

      const workers = workerMap.get(id) || {};
      const hazards = hazardMap.get(id) || {};
      const inspections = inspectionMap.get(id) || {};

      const totalInspections = inspections.totalInspections || 0;
      const passedInspections = inspections.passedInspections || 0;

      return {
        site: {
          _id: site._id,
          siteName: site.siteName,
          siteCode: site.siteCode,
          location: site.location,
          status: site.status
        },
        workers: {
          total: workers.totalWorkers || 0,
          active: workers.activeWorkers || 0
        },
        hazards: {
          total: hazards.totalHazards || 0,
          open: hazards.openHazards || 0,
          resolved: hazards.resolvedHazards || 0,
          critical: hazards.criticalHazards || 0
        },
        inspections: {
          total: totalInspections,
          passed: passedInspections,
          failed: inspections.failedInspections || 0,
          averageScore: Math.round(inspections.averageScore || 0),
          passPercentage: totalInspections > 0
            ? Math.round((passedInspections / totalInspections) * 100)
            : 0
        }
      };
    });

    return res.status(200).json({
      success: true,
      count: performance.length,
      performance
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
