
import ActivityLog from "../models/ActivityLog.js";

// Create Activity Log
export const logActivity = async ({
  user,
  action,
  module,
  description,
  status = "SUCCESS",
  ipAddress = ""
}) => {
  try {
    if (!user || !user.id) {
      console.error("Activity Log Error: User information missing");
      return null;
    }

    const activity = await ActivityLog.create({
      user: user.id,
      userName: user.name,
      userRole: user.role,
      action,
      module,
      description,
      status,
      ipAddress
    });

    return activity;
  } catch (error) {
    // Activity logging failure should not break the main operation
    console.error("Activity Log Error:", error.message);
    return null;
  }
};

// Get All Activity Logs (Admin)
export const getActivityLogs = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      action,
      module,
      search
    } = req.query;

    const currentPage = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(
      100,
      Math.max(1, Number(limit) || 10)
    );

    const filter = {};

    if (action) {
      filter.action = action.toUpperCase();
    }

    if (module) {
      filter.module = module.toUpperCase();
    }

    if (search) {
      filter.$or = [
        { userName: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } }
      ];
    }

    const totalActivities = await ActivityLog.countDocuments(filter);

    const activities = await ActivityLog.find(filter)
      .populate("user", "name email role")
      .sort({ createdAt: -1 })
      .skip((currentPage - 1) * pageLimit)
      .limit(pageLimit);

    res.status(200).json({
      success: true,
      totalActivities,
      currentPage,
      totalPages: Math.ceil(totalActivities / pageLimit),
      activities
    });

  } catch (error) {
    console.error("Get Activity Logs Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to fetch activity logs",
      error: error.message
    });
  }
};




// Export All Activity Logs
export const exportActivityLogs = async (req, res) => {
  try {
    const { action, module, search } = req.query;

    const filter = {};

    if (action) {
      filter.action = action.toUpperCase();
    }

    if (module) {
      filter.module = module.toUpperCase();
    }

    if (search) {
      filter.$or = [
        {
          userName: {
            $regex: search,
            $options: "i"
          }
        },
        {
          description: {
            $regex: search,
            $options: "i"
          }
        }
      ];
    }

    const activities = await ActivityLog.find(filter)
      .sort({ createdAt: -1 });

    const escapeCSV = (value) => {
      const text = String(value ?? "");
      return `"${text.replace(/"/g, '""')}"`;
    };

    const headers = [
      "User",
      "Role",
      "Action",
      "Module",
      "Description",
      "Status",
      "IP Address",
      "Date & Time"
    ];

    const rows = activities.map((item) => [
      item.userName,
      item.userRole,
      item.action,
      item.module,
      item.description,
      item.status,
      item.ipAddress,
      item.createdAt
        ? new Date(item.createdAt).toLocaleString("en-IN")
        : ""
    ]);

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) =>
        row.map(escapeCSV).join(",")
      )
    ].join("\r\n");

    res.setHeader(
      "Content-Type",
      "text/csv; charset=utf-8"
    );

    res.setHeader(
      "Content-Disposition",
      'attachment; filename="SiteSafeAI_All_ActivityLogs.csv"'
    );

    return res.status(200).send("\uFEFF" + csvContent);

  } catch (error) {
    console.error("Export Activity Logs Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to export activity logs",
      error: error.message
    });
  }
};
