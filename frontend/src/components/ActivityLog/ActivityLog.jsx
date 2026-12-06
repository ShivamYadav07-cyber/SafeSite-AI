
import { useEffect, useState } from "react";

import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Download,
  Activity,
  Clock,
  UserRound
} from "lucide-react";

import api from "../../services/api";
import "./ActivityLog.css";

function ActivityLog() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [module, setModule] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalActivities, setTotalActivities] = useState(0);

  const limit = 10;

  // Fetch Activity Logs
  const fetchActivities = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/activities", {
        params: {
          page,
          limit,
          search,
          action,
          module
        }
      });

      const data = response.data;

      setActivities(data.activities || []);
      setTotalActivities(data.totalActivities || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      console.error("Activity Log Error:", err);

      setError(
        err.response?.data?.message ||
        "Failed to load activity logs."
      );
    } finally {
      setLoading(false);
    }
  };

  // Load logs whenever filters or page changes
  useEffect(() => {
    fetchActivities();
  }, [page, search, action, module]);

  // Refresh Activity Logs
  const handleRefresh = () => {
    fetchActivities();
  };

  // Reset page when filters change
  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleActionChange = (value) => {
    setAction(value);
    setPage(1);
  };

  const handleModuleChange = (value) => {
    setModule(value);
    setPage(1);
  };

  // Format Date and Time
  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  // Export current page Activity Logs to CSV
  
const exportToCSV = async () => {
  try {
    const response = await api.get("/activities/export", {
      params: {
        search,
        action,
        module
      },
      responseType: "blob"
    });

    const blob = new Blob(
      ["\uFEFF", response.data],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = window.URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "SiteSafeAI_All_ActivityLogs.csv";

    document.body.appendChild(link);
    link.click();

    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

  } catch (error) {
    console.error("CSV Export Error:", error);
    alert("Unable to export activity logs. Please try again.");
  }
};

  // Action badge class
  const getActionClass = (value) => {
    return `action-badge ${value?.toLowerCase() || ""}`;
  };

  // Module badge class
  const getModuleClass = (value) => {
    return `module-badge ${value?.toLowerCase() || ""}`;
  };

  return (
    <div className="activity-log-page">

      {/* Page Header */}
      <div className="activity-header">

        <div>
          <span className="page-subtitle">
            SYSTEM MONITORING
          </span>

          <h1>Activity Log</h1>

          <p>
            Track user activities and system operations.
          </p>
        </div>

        <div className="activity-header-actions">

          <button
            className="export-btn"
            onClick={exportToCSV}
            disabled={activities.length === 0 || loading}
          >
            <Download size={18} />
            Export CSV
          </button>

          <button
            className="refresh-btn"
            onClick={handleRefresh}
            disabled={loading}
          >
            <RefreshCw
              size={18}
              className={loading ? "spin" : ""}
            />
            Refresh
          </button>

        </div>

      </div>

      {/* Statistics Cards */}
      <div className="activity-stats">

        <div className="stat-card">

          <div className="stat-icon">
            <Activity size={25} />
          </div>

          <div>
            <p>Total Activities</p>
            <h2>{totalActivities}</h2>
          </div>

        </div>

        <div className="stat-card">

          <div className="stat-icon">
            <Clock size={25} />
          </div>

          <div>
            <p>Current Page</p>

            <h2>
              {page} / {totalPages}
            </h2>
          </div>

        </div>

      </div>

      {/* Search and Filters */}
      <div className="activity-filters">

        <div className="search-box">
          <Search size={20} />

          <input
            type="text"
            placeholder="Search user or description..."
            value={search}
            onChange={(e) =>
              handleSearchChange(e.target.value)
            }
          />
        </div>

        <select
          value={action}
          onChange={(e) =>
            handleActionChange(e.target.value)
          }
        >
          <option value="">All Actions</option>
          <option value="CREATE">Create</option>
          <option value="UPDATE">Update</option>
          <option value="DELETE">Delete</option>
          <option value="LOGIN">Login</option>
          <option value="LOGOUT">Logout</option>
        </select>

        <select
          value={module}
          onChange={(e) =>
            handleModuleChange(e.target.value)
          }
        >
          <option value="">All Modules</option>
          <option value="AUTH">Auth</option>
          <option value="SITE">Site</option>
          <option value="WORKER">Worker</option>
          <option value="HAZARD">Hazard</option>
          <option value="INSPECTION">Inspection</option>
          <option value="USER">User</option>
          <option value="SYSTEM">System</option>
        </select>

      </div>

      {/* Activity Table */}
      <div className="activity-table-card">

        <div className="table-heading">

          <h3>Recent Activities</h3>

          <span>
            {totalActivities} records found
          </span>

        </div>

        {error && (
          <div className="activity-error">
            {error}
          </div>
        )}

        <div className="table-responsive">

          <table className="activity-table">

            <thead>
              <tr>
                <th>USER</th>
                <th>ACTION</th>
                <th>MODULE</th>
                <th>DESCRIPTION</th>
                <th>DATE &amp; TIME</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="5" className="table-message">
                    Loading activity logs...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="5" className="table-message">
                    Unable to load activity logs.
                  </td>
                </tr>
              ) : activities.length === 0 ? (
                <tr>
                  <td colSpan="5" className="table-message">
                    No activity records found.
                  </td>
                </tr>
              ) : (
                activities.map((item) => (
                  <tr key={item._id}>

                    {/* User */}
                    <td>
                      <div className="activity-user">

                        <div className="activity-user-icon">
                          <UserRound size={19} />
                        </div>

                        <div>
                          <strong>
                            {item.userName || "Unknown User"}
                          </strong>

                          <span>
                            {item.userRole || "User"}
                          </span>
                        </div>

                      </div>
                    </td>

                    {/* Action */}
                    <td>
                      <span className={getActionClass(item.action)}>
                        {item.action}
                      </span>
                    </td>

                    {/* Module */}
                    <td>
                      <span className={getModuleClass(item.module)}>
                        {item.module}
                      </span>
                    </td>

                    {/* Description */}
                    <td className="activity-description">
                      {item.description}
                    </td>

                    {/* Date */}
                    <td className="activity-date">
                      {formatDate(item.createdAt)}
                    </td>

                  </tr>
                ))
              )}

            </tbody>

          </table>

        </div>

        {/* Pagination */}
        <div className="activity-pagination">

          <p>
            Showing {activities.length} of {totalActivities} records
          </p>

          <div className="pagination-buttons">

            <button
              onClick={() =>
                setPage((previous) =>
                  Math.max(previous - 1, 1)
                )
              }
              disabled={page <= 1 || loading}
            >
              <ChevronLeft size={18} />
              Previous
            </button>

            <span>
              Page {page} of {totalPages}
            </span>

            <button
              onClick={() =>
                setPage((previous) =>
                  Math.min(previous + 1, totalPages)
                )
              }
              disabled={page >= totalPages || loading}
            >
              Next
              <ChevronRight size={18} />
            </button>

          </div>

        </div>

      </div>

    </div>
  );
}

export default ActivityLog;
