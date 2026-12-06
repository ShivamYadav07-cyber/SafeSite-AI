
import { useEffect, useState } from "react";

import {
  Building2,
  Users,
  AlertTriangle,
  ShieldCheck,
  ClipboardCheck,
  Activity,
  RefreshCw,
  TrendingUp,
  CalendarDays,
  Printer
} from "lucide-react";

import api from "../../services/api";
import "./Dashboard.css";

const RANGE_OPTIONS = [
  { label: "Last 7 Days", value: "7" },
  { label: "Last 30 Days", value: "30" },
  { label: "Last 6 Months", value: "180" },
  { label: "All Time", value: "all" }
];

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [hazards, setHazards] = useState([]);
  const [inspections, setInspections] = useState([]);

  const [dateRange, setDateRange] = useState("180");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = async (selectedRange = dateRange) => {
    try {
      setLoading(true);
      setError("");

      const [
        statsResponse,
        hazardsResponse,
        inspectionsResponse
      ] = await Promise.all([
        api.get("/dashboard/stats", {
          params: { range: selectedRange }
        }),
        api.get("/dashboard/recent-hazards"),
        api.get("/dashboard/recent-inspections")
      ]);

      setStats(statsResponse.data.dashboard);
      setHazards(hazardsResponse.data.hazards || []);
      setInspections(
        inspectionsResponse.data.inspections || []
      );

    } catch (err) {
      console.error("Dashboard Error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load dashboard. Please check your login and backend server."
      );

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard("180");
  }, []);

  const handleRangeChange = (value) => {
    setDateRange(value);
    fetchDashboard(value);
  };

  const handleExportPDF = () => {
    window.print();
  };

  const selectedRangeLabel =
    RANGE_OPTIONS.find(
      (option) => option.value === dateRange
    )?.label || "Last 6 Months";

  const cards = stats
    ? [
        {
          title: "Total Sites",
          value: stats.totalSites,
          icon: Building2,
          color: "blue"
        },
        {
          title: "Active Sites",
          value: stats.activeSites,
          icon: Activity,
          color: "green"
        },
        {
          title: "Total Workers",
          value: stats.totalWorkers,
          icon: Users,
          color: "purple"
        },
        {
          title: "Total Hazards",
          value: stats.totalHazards,
          icon: AlertTriangle,
          color: "orange"
        },
        {
          title: "Critical Hazards",
          value: stats.criticalHazards,
          icon: AlertTriangle,
          color: "red"
        },
        {
          title: "Resolved Hazards",
          value: stats.resolvedHazards,
          icon: ShieldCheck,
          color: "teal"
        },
        {
          title: "Total Inspections",
          value: stats.totalInspections,
          icon: ClipboardCheck,
          color: "indigo"
        },
        {
          title: "Average Inspection Score",
          value: `${stats.averageInspectionScore}%`,
          icon: TrendingUp,
          color: "pink"
        }
      ]
    : [];

  const formatStatus = (status) => {
    return status
      ? status.charAt(0).toUpperCase() + status.slice(1)
      : "Unknown";
  };

  if (loading && !stats) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>Loading Dashboard...</p>
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="dashboard-error">
        <AlertTriangle size={35} />
        <h3>Dashboard Error</h3>
        <p>{error}</p>

        <button onClick={() => fetchDashboard()}>
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="dashboard-container">

      {/* Dashboard Header */}
      <div className="dashboard-header">
        <div>
          <h1>Dashboard Overview</h1>
          <p>
            Monitor construction safety performance and activities.
          </p>
        </div>

        <div className="dashboard-header-actions">

          <button
            className="dashboard-export-btn"
            onClick={handleExportPDF}
            disabled={loading}
            title="Export Dashboard as PDF"
          >
            <Printer size={17} />
            Export PDF
          </button>

          <button
            className="dashboard-refresh-btn"
            onClick={() => fetchDashboard()}
            disabled={loading}
          >
            <RefreshCw
              size={17}
              className={loading ? "refresh-spinning" : ""}
            />
            Refresh
          </button>

        </div>
      </div>

      {/* Date Range Filter */}
      <div className="dashboard-filter-panel">

        <div className="filter-title">
          <CalendarDays size={21} />

          <div>
            <h3>Dashboard Date Range</h3>
            <p>Select a period to filter dashboard statistics</p>
          </div>
        </div>

        <div className="date-range-options">
          {RANGE_OPTIONS.map((option) => (
            <button
              key={option.value}
              className={`range-btn ${
                dateRange === option.value ? "active" : ""
              }`}
              onClick={() => handleRangeChange(option.value)}
              disabled={loading}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="print-range-label">
          Selected Report Period: <strong>{selectedRangeLabel}</strong>
        </div>

      </div>

      {error && (
        <div className="dashboard-inline-error">
          {error}
        </div>
      )}

      {/* Statistics Cards */}
      <div className="dashboard-section-heading">
        <div>
          <h2>Safety Statistics</h2>
          <p>Overview for {selectedRangeLabel}</p>
        </div>
      </div>

      <div className="dashboard-stats-grid">
        {cards.map((card, index) => {
          const Icon = card.icon;

          return (
            <div className="dashboard-stat-card" key={index}>
              <div className={`stat-icon ${card.color}`}>
                <Icon size={23} />
              </div>

              <div className="stat-info">
                <p>{card.title}</p>
                <h2>{card.value ?? 0}</h2>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Activities */}
      <div className="dashboard-section-heading">
        <div>
          <h2>Recent Activities</h2>
          <p>Latest hazards and site inspections</p>
        </div>
      </div>

      <div className="dashboard-section-grid">

        {/* Recent Hazards */}
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Recent Hazards</h2>
              <p>Latest reported safety hazards</p>
            </div>

            <AlertTriangle size={21} />
          </div>

          {hazards.length === 0 ? (
            <p className="empty-message">
              No hazards reported yet.
            </p>
          ) : (
            <div className="activity-list">
              {hazards.map((hazard) => (
                <div
                  className="activity-item"
                  key={hazard._id}
                >
                  <div className="activity-icon hazard-icon">
                    <AlertTriangle size={19} />
                  </div>

                  <div className="activity-content">
                    <h4>
                      {hazard.title || "Untitled Hazard"}
                    </h4>

                    <p>
                      {hazard.site?.siteName || "Unknown Site"}
                    </p>

                    <div className="activity-meta">
                      <span
                        className={`severity ${
                          hazard.severity?.toLowerCase() || "low"
                        }`}
                      >
                        {formatStatus(hazard.severity)}
                      </span>

                      <span className="status-text">
                        {formatStatus(hazard.status)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Inspections */}
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Recent Inspections</h2>
              <p>Latest site inspection records</p>
            </div>

            <ClipboardCheck size={21} />
          </div>

          {inspections.length === 0 ? (
            <p className="empty-message">
              No inspections available yet.
            </p>
          ) : (
            <div className="activity-list">
              {inspections.map((inspection) => (
                <div
                  className="activity-item"
                  key={inspection._id}
                >
                  <div className="activity-icon inspection-icon">
                    <ClipboardCheck size={19} />
                  </div>

                  <div className="activity-content">
                    <h4>
                      {inspection.title || "Site Inspection"}
                    </h4>

                    <p>
                      {inspection.site?.siteName || "Unknown Site"}
                    </p>

                    <div className="activity-meta">
                      <span
                        className={`severity ${
                          inspection.result === "pass"
                            ? "low"
                            : "critical"
                        }`}
                      >
                        {formatStatus(inspection.result)}
                      </span>

                      {inspection.score !== undefined && (
                        <span className="status-text">
                          Score: {inspection.score}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>

      <div className="dashboard-footer">
        SiteSafe AI – Construction Safety Monitoring System
      </div>

    </div>
  );
};

export default Dashboard;
