
import Site from "../models/Site.js";
import Worker from "../models/Worker.js";
import Hazard from "../models/Hazard.js";
import Inspection from "../models/Inspection.js";

// Get selected date range
const getDateRange = (range) => {
  if (range === "all") {
    return null;
  }

  const days = Number(range);

  const validDays = [7, 30, 180];

  if (!validDays.includes(days)) {
    return undefined;
  }

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  return startDate;
};

// Generate monthly chart labels
const getMonthlyLabels = (startDate, range) => {
  const months = [];
  const now = new Date();

  let start;

  if (range === "7" || range === "30") {
    start = new Date(startDate);
    start.setDate(1);
  } else {
    start = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth() - 5,
        1
      )
    );
  }

  while (start <= now) {
    const year = start.getUTCFullYear();
    const month = String(start.getUTCMonth() + 1).padStart(2, "0");

    months.push({
      key: `${year}-${month}`,
      label: start.toLocaleString("en-US", {
        month: "short",
        timeZone: "UTC"
      })
    });

    start.setUTCMonth(start.getUTCMonth() + 1);
  }

  return months;
};

// Dashboard Statistics + Analytics
export const getDashboardStats = async (req, res) => {
  try {
    const range = req.query.range || "180";

    const startDate = getDateRange(range);

    if (startDate === undefined) {
      return res.status(400).json({
        success: false,
        message: "Invalid date range. Use 7, 30, 180 or all."
      });
    }

    const siteFilter =
      req.user.role === "admin"
        ? {}
        : { manager: req.user.id };

    const sites = await Site.find(siteFilter).select("_id");
    const siteIds = sites.map((site) => site._id);

    const baseFilter =
      req.user.role === "admin"
        ? {}
        : { site: { $in: siteIds } };

    const dateFilter = startDate
      ? { createdAt: { $gte: startDate } }
      : {};

    const hazardFilter = {
      ...baseFilter,
      ...dateFilter
    };

    const inspectionFilter = {
      ...baseFilter,
      ...dateFilter
    };

    const months = getMonthlyLabels(startDate, range);

    const [
      totalSites,
      activeSites,
      totalWorkers,
      activeWorkers,
      totalHazards,
      openHazards,
      criticalHazards,
      resolvedHazards,
      totalInspections,
      passedInspections,
      failedInspections,
      averageInspection,
      hazardStatusData,
      monthlyHazardData,
      monthlyInspectionData
    ] = await Promise.all([
      Site.countDocuments(siteFilter),
      Site.countDocuments({
        ...siteFilter,
        status: "active"
      }),

      Worker.countDocuments(baseFilter),
      Worker.countDocuments({
        ...baseFilter,
        status: "active"
      }),

      Hazard.countDocuments(hazardFilter),
      Hazard.countDocuments({
        ...hazardFilter,
        status: "open"
      }),
      Hazard.countDocuments({
        ...hazardFilter,
        severity: "critical"
      }),
      Hazard.countDocuments({
        ...hazardFilter,
        status: "resolved"
      }),

      Inspection.countDocuments(inspectionFilter),
      Inspection.countDocuments({
        ...inspectionFilter,
        result: "pass"
      }),
      Inspection.countDocuments({
        ...inspectionFilter,
        result: "fail"
      }),

      Inspection.aggregate([
        { $match: inspectionFilter },
        {
          $group: {
            _id: null,
            averageScore: { $avg: "$score" }
          }
        }
      ]),

      // Hazard status distribution
      Hazard.aggregate([
        { $match: hazardFilter },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } }
      ]),

      // Monthly hazards
      Hazard.aggregate([
        { $match: hazardFilter },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m",
                date: "$createdAt"
              }
            },
            total: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      // Monthly inspection performance
      Inspection.aggregate([
        { $match: inspectionFilter },
        {
          $group: {
            _id: {
              month: {
                $dateToString: {
                  format: "%Y-%m",
                  date: "$createdAt"
                }
              },
              result: "$result"
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { "_id.month": 1 } }
      ])
    ]);

    const monthlyHazardMap = new Map(
      monthlyHazardData.map((item) => [
        item._id,
        item.total
      ])
    );

    const inspectionMap = new Map();

    monthlyInspectionData.forEach((item) => {
      const month = item._id.month;

      if (!inspectionMap.has(month)) {
        inspectionMap.set(month, {
          pass: 0,
          fail: 0
        });
      }

      const current = inspectionMap.get(month);

      if (item._id.result === "pass") {
        current.pass = item.count;
      }

      if (item._id.result === "fail") {
        current.fail = item.count;
      }
    });

    const monthlyHazards = months.map((month) => ({
      month: month.label,
      total: monthlyHazardMap.get(month.key) || 0
    }));

    const monthlyInspectionPerformance = months.map((month) => {
      const result = inspectionMap.get(month.key) || {
        pass: 0,
        fail: 0
      };

      return {
        month: month.label,
        passed: result.pass,
        failed: result.fail
      };
    });

    const hazardStatusDistribution = hazardStatusData.map((item) => ({
      status: item._id || "unknown",
      count: item.count
    }));

    res.status(200).json({
      success: true,
      selectedRange: range,

      dashboard: {
        totalSites,
        activeSites,
        totalWorkers,
        activeWorkers,

        totalHazards,
        openHazards,
        criticalHazards,
        resolvedHazards,

        totalInspections,
        passedInspections,
        failedInspections,

        averageInspectionScore: Math.round(
          averageInspection[0]?.averageScore || 0
        ),

        monthlyHazards,
        hazardStatusDistribution,
        monthlyInspectionPerformance
      }
    });

  } catch (error) {
    console.error("Dashboard Statistics Error:", error);

    res.status(500).json({
      success: false,
      message: "Dashboard statistics failed",
      error: error.message
    });
  }
};

// Recent Hazards
export const getRecentHazards = async (req, res) => {
  try {
    let filter = {};

    if (req.user.role !== "admin") {
      const sites = await Site.find({
        manager: req.user.id
      }).select("_id");

      filter.site = {
        $in: sites.map((site) => site._id)
      };
    }

    const hazards = await Hazard.find(filter)
      .populate("site", "siteName")
      .populate("reportedBy", "name email")
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      count: hazards.length,
      hazards
    });

  } catch (error) {
    console.error("Recent Hazards Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch recent hazards",
      error: error.message
    });
  }
};

// Recent Inspections
export const getRecentInspections = async (req, res) => {
  try {
    let filter = {};

    if (req.user.role !== "admin") {
      const sites = await Site.find({
        manager: req.user.id
      }).select("_id");

      filter.site = {
        $in: sites.map((site) => site._id)
      };
    }

    const inspections = await Inspection.find(filter)
      .populate("site", "siteName")
      .populate("inspector", "name email")
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      count: inspections.length,
      inspections
    });

  } catch (error) {
    console.error("Recent Inspections Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch recent inspections",
      error: error.message
    });
  }
};
