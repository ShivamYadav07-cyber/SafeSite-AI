
import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import "./Hazards.css";

const initialForm = {
  title: "",
  description: "",
  category: "fall",
  severity: "medium",
  status: "open",
  site: "",
  imageUrl: "",
};

const categories = [
  { value: "fall", label: "Fall Hazard" },
  { value: "fire", label: "Fire" },
  { value: "electrical", label: "Electrical" },
  { value: "chemical", label: "Chemical" },
  { value: "equipment", label: "Equipment" },
  { value: "ppe", label: "PPE" },
  { value: "structural", label: "Structural" },
  { value: "other", label: "Other" },
];

const severityOptions = ["low", "medium", "high", "critical"];

const statusOptions = [
  { value: "open", label: "Open" },
  { value: "in-progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
];

const formatLabel = (value = "") =>
  value.replace("-", " ").replace(/\b\w/g, (char) => char.toUpperCase());

function Hazards() {
  const [hazards, setHazards] = useState([]);
  const [sites, setSites] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [siteFilter, setSiteFilter] = useState("all");

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // =====================================
  // FETCH SITES AND HAZARDS
  // =====================================

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [hazardResponse, siteResponse] = await Promise.all([
        api.get("/hazards"),
        api.get("/sites"),
      ]);

      setHazards(hazardResponse.data.hazards || []);
      setSites(siteResponse.data.sites || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load hazards. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // =====================================
  // FILTER HAZARDS
  // =====================================

  const filteredHazards = useMemo(() => {
    return hazards.filter((hazard) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        hazard.title?.toLowerCase().includes(searchText) ||
        hazard.description?.toLowerCase().includes(searchText) ||
        hazard.category?.toLowerCase().includes(searchText) ||
        hazard.site?.siteName?.toLowerCase().includes(searchText);

      const matchesSeverity =
        severityFilter === "all" ||
        hazard.severity === severityFilter;

      const matchesStatus =
        statusFilter === "all" ||
        hazard.status === statusFilter;

      const matchesSite =
        siteFilter === "all" ||
        String(hazard.site?._id) === siteFilter;

      return (
        matchesSearch &&
        matchesSeverity &&
        matchesStatus &&
        matchesSite
      );
    });
  }, [hazards, search, severityFilter, statusFilter, siteFilter]);

  // =====================================
  // DASHBOARD COUNTS
  // =====================================

  const criticalCount = hazards.filter(
    (item) => item.severity === "critical"
  ).length;

  const openCount = hazards.filter(
    (item) => item.status === "open"
  ).length;

  const resolvedCount = hazards.filter(
    (item) => item.status === "resolved"
  ).length;

  // =====================================
  // FORM HANDLERS
  // =====================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const openAddForm = () => {
    setEditingId(null);
    setForm({
      ...initialForm,
      site: sites[0]?._id || "",
    });
    setError("");
    setShowForm(true);
  };

  const openEditForm = (hazard) => {
    setEditingId(hazard._id);

    setForm({
      title: hazard.title || "",
      description: hazard.description || "",
      category: hazard.category || "other",
      severity: hazard.severity || "medium",
      status: hazard.status || "open",
      site: hazard.site?._id || "",
      imageUrl: hazard.imageUrl || "",
    });

    setError("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(initialForm);
  };

  // =====================================
  // CREATE / UPDATE HAZARD
  // =====================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.site) {
      setError("Please select a construction site.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      if (editingId) {
        await api.put(`/hazards/${editingId}`, form);
      } else {
        await api.post("/hazards", form);
      }

      closeForm();
      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save hazard. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================
  // DELETE HAZARD
  // =====================================

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this hazard?"
    );

    if (!confirmed) return;

    try {
      setError("");
      await api.delete(`/hazards/${id}`);
      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to delete hazard."
      );
    }
  };

  return (
    <div className="hazards-page">
      <div className="hazards-container">

        {/* HEADER */}

        <div className="hazards-header">
          <div>
            <span className="hazards-eyebrow">
              CONSTRUCTION SAFETY
            </span>

            <h1>Hazard Management</h1>

            <p>
              Identify, monitor and manage construction site hazards.
            </p>
          </div>

          <button
            className="hazard-primary-btn"
            onClick={openAddForm}
            disabled={sites.length === 0}
          >
            + Report New Hazard
          </button>
        </div>

        {/* ERROR */}

        {error && (
          <div className="hazard-error">
            {error}
          </div>
        )}

        {/* STATISTICS */}

        <div className="hazard-stats">

          <div className="hazard-stat-card">
            <span>Total Hazards</span>
            <h2>{hazards.length}</h2>
            <small>All reported hazards</small>
          </div>

          <div className="hazard-stat-card critical-stat">
            <span>Critical Hazards</span>
            <h2>{criticalCount}</h2>
            <small>Require urgent attention</small>
          </div>

          <div className="hazard-stat-card open-stat">
            <span>Open Hazards</span>
            <h2>{openCount}</h2>
            <small>Awaiting action</small>
          </div>

          <div className="hazard-stat-card resolved-stat">
            <span>Resolved Hazards</span>
            <h2>{resolvedCount}</h2>
            <small>Successfully resolved</small>
          </div>

        </div>

        {/* FILTERS */}

        <div className="hazard-toolbar">
          <input
            type="text"
            placeholder="Search title, description, category or site..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
          >
            <option value="all">All Severities</option>
            {severityOptions.map((item) => (
              <option key={item} value={item}>
                {formatLabel(item)}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            {statusOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <select
            value={siteFilter}
            onChange={(e) => setSiteFilter(e.target.value)}
          >
            <option value="all">All Sites</option>
            {sites.map((site) => (
              <option key={site._id} value={site._id}>
                {site.siteName}
              </option>
            ))}
          </select>
        </div>

        {/* HAZARD LIST */}

        <div className="hazards-section-header">
          <div>
            <h2>Reported Hazards</h2>
            <p>{filteredHazards.length} hazards found</p>
          </div>

          <button
            className="hazard-refresh-btn"
            onClick={fetchData}
          >
            ↻ Refresh
          </button>
        </div>

        {loading ? (
          <div className="hazard-empty">
            Loading hazards...
          </div>
        ) : filteredHazards.length === 0 ? (
          <div className="hazard-empty">
            <div className="hazard-empty-icon">⚠</div>
            <h3>No hazards found</h3>
            <p>
              Report a new hazard or change your search filters.
            </p>
          </div>
        ) : (
          <div className="hazard-list">

            {filteredHazards.map((hazard) => (
              <div className="hazard-card" key={hazard._id}>

                <div className="hazard-card-top">
                  <div>
                    <span className={`severity-badge ${hazard.severity}`}>
                      {formatLabel(hazard.severity)}
                    </span>

                    <span className={`status-badge ${hazard.status}`}>
                      {formatLabel(hazard.status)}
                    </span>
                  </div>

                  <span className="hazard-category">
                    {formatLabel(hazard.category)}
                  </span>
                </div>

                <h3>{hazard.title}</h3>

                <p className="hazard-description">
                  {hazard.description}
                </p>

                {hazard.imageUrl && (
                  <a
                    href={hazard.imageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="hazard-image-link"
                  >
                    View Hazard Image
                  </a>
                )}

                <div className="hazard-card-details">
                  <span>
                    <strong>Site:</strong>{" "}
                    {hazard.site?.siteName || "Unknown Site"}
                  </span>

                  <span>
                    <strong>Reported by:</strong>{" "}
                    {hazard.reportedBy?.name || "Unknown"}
                  </span>

                  <span>
                    <strong>Date:</strong>{" "}
                    {hazard.createdAt
                      ? new Date(hazard.createdAt).toLocaleDateString()
                      : "N/A"}
                  </span>
                </div>

                <div className="hazard-card-actions">
                  <button
                    className="hazard-edit-btn"
                    onClick={() => openEditForm(hazard)}
                  >
                    Edit Hazard
                  </button>

                  <button
                    className="hazard-delete-btn"
                    onClick={() => handleDelete(hazard._id)}
                  >
                    Delete
                  </button>
                </div>

              </div>
            ))}

          </div>
        )}

      </div>

      {/* ADD / EDIT MODAL */}

      {showForm && (
        <div className="hazard-modal-overlay">
          <div className="hazard-modal">

            <div className="hazard-modal-header">
              <div>
                <h2>
                  {editingId ? "Edit Hazard" : "Report New Hazard"}
                </h2>
                <p>Enter the hazard details below.</p>
              </div>

              <button
                className="hazard-close-btn"
                onClick={closeForm}
                type="button"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <label>Hazard Title *</label>
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Example: Unsafe scaffolding"
                required
              />

              <label>Description *</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe the hazard and its possible impact..."
                rows="4"
                required
              />

              <div className="hazard-form-grid">

                <div>
                  <label>Category *</label>
                  <select
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    required
                  >
                    {categories.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label>Severity *</label>
                  <select
                    name="severity"
                    value={form.severity}
                    onChange={handleChange}
                    required
                  >
                    {severityOptions.map((item) => (
                      <option key={item} value={item}>
                        {formatLabel(item)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label>Status *</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    required
                  >
                    {statusOptions.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label>Construction Site *</label>
                  <select
                    name="site"
                    value={form.site}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Site</option>

                    {sites.map((site) => (
                      <option key={site._id} value={site._id}>
                        {site.siteName}
                      </option>
                    ))}
                  </select>
                </div>

              </div>

              <label>Image URL (Optional)</label>
              <input
                name="imageUrl"
                type="url"
                value={form.imageUrl}
                onChange={handleChange}
                placeholder="https://example.com/hazard-image.jpg"
              />

              <div className="hazard-modal-actions">
                <button
                  type="button"
                  className="hazard-cancel-btn"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="hazard-primary-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Hazard"
                      : "Report Hazard"}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}

export default Hazards;
