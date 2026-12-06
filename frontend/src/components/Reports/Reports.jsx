
import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import "./Reports.css";

const Reports = () => {
  const [overview, setOverview] = useState(null);
  const [performance, setPerformance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError("");

      const [overviewResponse, performanceResponse] = await Promise.all([
        api.get("/reports/overview"),
        api.get("/reports/site-performance")
      ]);

      if (
        !overviewResponse.data.success ||
        !performanceResponse.data.success
      ) {
        throw new Error("Unable to load reports");
      }

      setOverview(overviewResponse.data.overview);
      setPerformance(performanceResponse.data.performance || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Failed to load reports"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const filteredSites = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return performance;

    return performance.filter((item) =>
      [
        item.site?.siteName,
        item.site?.siteCode,
        item.site?.location
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    );
  }, [performance, search]);

  const downloadCSV = () => {
    const headers = [
      "Site Name",
      "Site Code",
      "Location",
      "Status",
      "Total Workers",
      "Active Workers",
      "Total Hazards",
      "Open Hazards",
      "Resolved Hazards",
      "Critical Hazards",
      "Total Inspections",
      "Passed Inspections",
      "Failed Inspections",
      "Average Inspection Score",
      "Inspection Pass Percentage"
    ];

    const rows = performance.map((item) => [
      item.site?.siteName,
      item.site?.siteCode,
      item.site?.location,
      item.site?.status,
      item.workers?.total,
      item.workers?.active,
      item.hazards?.total,
      item.hazards?.open,
      item.hazards?.resolved,
      item.hazards?.critical,
      item.inspections?.total,
      item.inspections?.passed,
      item.inspections?.failed,
      item.inspections?.averageScore,
      item.inspections?.passPercentage
    ]);

    const escapeCSV = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(","))
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "SiteSafe-AI-Reports.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="reports-page">
        <div className="reports-loading">
          <div className="reports-spinner"></div>
          <p>Loading safety reports...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="reports-page">
        <div className="reports-container">
          <div className="reports-error">
            <h3>Unable to load reports</h3>
            <p>{error}</p>
            <button onClick={fetchReports}>Try Again</button>
          </div>
        </div>
      </div>
    );
  }

  const sites = overview?.sites || {};
  const workers = overview?.workers || {};
  const hazards = overview?.hazards || {};
  const inspections = overview?.inspections || {};

  return (
    <div className="reports-page">
      <div className="reports-container">

        {/* Header */}
        <header className="reports-header">
          <div>
            <span className="reports-eyebrow">
              SAFETY INTELLIGENCE
            </span>
            <h1>Reports & Analytics</h1>
            <p>
              Monitor construction site safety and performance.
            </p>
          </div>

          <div className="reports-header-actions">
            <button
              className="reports-refresh-btn"
              onClick={fetchReports}
            >
              ↻ Refresh
            </button>

            <button
              className="reports-export-btn"
              onClick={downloadCSV}
              disabled={performance.length === 0}
            >
              ↓ Export CSV
            </button>

            <button
              className="reports-print-btn"
              onClick={() => window.print()}
            >
              Print / Save PDF
            </button>
          </div>
        </header>

        {/* Overall Summary */}
        <section className="reports-section">
          <div className="reports-section-title">
            <h2>Overall Summary</h2>
            <p>
              Current statistics across your accessible sites
            </p>
          </div>

          <div className="reports-stats-grid">

            <div className="report-stat-card blue">
              <div className="report-stat-top">
                <span>Total Sites</span>
                <span className="report-stat-icon">⌂</span>
              </div>
              <h2>{sites.total || 0}</h2>
              <small>{sites.active || 0} active sites</small>
            </div>

            <div className="report-stat-card purple">
              <div className="report-stat-top">
                <span>Total Workers</span>
                <span className="report-stat-icon">♙</span>
              </div>
              <h2>{workers.total || 0}</h2>
              <small>{workers.active || 0} active workers</small>
            </div>

            <div className="report-stat-card orange">
              <div className="report-stat-top">
                <span>Total Hazards</span>
                <span className="report-stat-icon">⚠</span>
              </div>
              <h2>{hazards.total || 0}</h2>
              <small>{hazards.open || 0} currently open</small>
            </div>

            <div className="report-stat-card green">
              <div className="report-stat-top">
                <span>Inspections</span>
                <span className="report-stat-icon">✓</span>
              </div>
              <h2>{inspections.total || 0}</h2>
              <small>
                {inspections.passPercentage || 0}% pass rate
              </small>
            </div>

          </div>
        </section>

        {/* Safety Performance */}
        <section className="reports-section">
          <div className="reports-section-title">
            <h2>Safety Performance</h2>
            <p>
              Detailed breakdown of hazards and inspections
            </p>
          </div>

          <div className="reports-analysis-grid">

            {/* Hazard Analysis */}
            <div className="reports-panel">
              <h3>Hazard Analysis</h3>

              <div className="report-analysis-row">
                <span>Open Hazards</span>
                <strong>{hazards.open || 0}</strong>
              </div>

              <div className="report-bar">
                <div
                  className="bar-orange"
                  style={{
                    width: `${
                      hazards.total
                        ? (hazards.open / hazards.total) * 100
                        : 0
                    }%`
                  }}
                ></div>
              </div>

              <div className="report-analysis-row">
                <span>In Progress</span>
                <strong>{hazards.inProgress || 0}</strong>
              </div>

              <div className="report-bar">
                <div
                  className="bar-blue"
                  style={{
                    width: `${
                      hazards.total
                        ? (hazards.inProgress / hazards.total) * 100
                        : 0
                    }%`
                  }}
                ></div>
              </div>

              <div className="report-analysis-row">
                <span>Resolved Hazards</span>
                <strong>{hazards.resolved || 0}</strong>
              </div>

              <div className="report-bar">
                <div
                  className="bar-green"
                  style={{
                    width: `${
                      hazards.total
                        ? (hazards.resolved / hazards.total) * 100
                        : 0
                    }%`
                  }}
                ></div>
              </div>

              <div className="report-analysis-row">
                <span>Critical Hazards</span>
                <strong className="critical-number">
                  {hazards.critical || 0}
                </strong>
              </div>
            </div>

            {/* Inspection Analysis */}
            <div className="reports-panel">
              <h3>Inspection Analysis</h3>

              <div
                className="report-pass-circle"
                style={{
                  "--pass-value": `${
                    inspections.passPercentage || 0
                  }%`
                }}
              >
                <div className="report-pass-inner">
                  <strong>
                    {inspections.passPercentage || 0}%
                  </strong>
                  <span>Pass Rate</span>
                </div>
              </div>

              <div className="report-analysis-row">
                <span>Total Inspections</span>
                <strong>{inspections.total || 0}</strong>
              </div>

              <div className="report-analysis-row">
                <span>Passed</span>
                <strong className="passed-number">
                  {inspections.passed || 0}
                </strong>
              </div>

              <div className="report-analysis-row">
                <span>Failed</span>
                <strong className="failed-number">
                  {inspections.failed || 0}
                </strong>
              </div>
            </div>

          </div>
        </section>

        {/* Site-wise Performance */}
        <section className="reports-section">
          <div className="reports-section-title">
            <h2>Site-wise Performance</h2>
            <p>
              Compare workers, hazards and inspection scores by site
            </p>
          </div>

          <div className="reports-table-toolbar">
            <input
              type="text"
              placeholder="Search site name, code or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <span>{filteredSites.length} sites found</span>
          </div>

          <div className="reports-table-wrapper">
            <table className="reports-table">
              <thead>
                <tr>
                  <th>Site</th>
                  <th>Status</th>
                  <th>Workers</th>
                  <th>Hazards</th>
                  <th>Open</th>
                  <th>Inspections</th>
                  <th>Average Score</th>
                  <th>Pass Rate</th>
                </tr>
              </thead>

              <tbody>
                {filteredSites.map((item) => (
                  <tr key={item.site?._id}>
                    <td>
                      <strong>{item.site?.siteName || "N/A"}</strong>
                      <small>{item.site?.siteCode || "N/A"}</small>
                      <small>{item.site?.location || "N/A"}</small>
                    </td>

                    <td>
                      <span
                        className={`report-site-status ${
                          item.site?.status || ""
                        }`}
                      >
                        {item.site?.status || "N/A"}
                      </span>
                    </td>

                    <td>{item.workers?.total || 0}</td>
                    <td>{item.hazards?.total || 0}</td>
                    <td>{item.hazards?.open || 0}</td>
                    <td>{item.inspections?.total || 0}</td>
                    <td>
                      {item.inspections?.averageScore ?? 0}%
                    </td>
                    <td>
                      <strong>
                        {item.inspections?.passPercentage ?? 0}%
                      </strong>
                    </td>
                  </tr>
                ))}

                {filteredSites.length === 0 && (
                  <tr>
                    <td colSpan="8" className="reports-no-data">
                      No matching sites found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

      </div>
    </div>
  );
};

export default Reports;
