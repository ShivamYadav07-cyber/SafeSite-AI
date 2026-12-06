
import { useEffect, useState } from "react";
import {
  Building2,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  MapPin,
  CalendarDays,
  Users,
  X,
  Save,
  ArrowLeft
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./Sites.css";

const initialForm = {
  siteName: "",
  siteCode: "",
  location: "",
  description: "",
  startDate: "",
  expectedEndDate: "",
  status: "active",
  totalWorkers: 0
};

const statusOptions = [
  "planning",
  "active",
  "completed",
  "suspended"
];

function Sites() {
  const navigate = useNavigate();

  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);

  // Fetch all sites
  const fetchSites = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/sites");

      const data = response.data;

      const siteList = Array.isArray(data)
        ? data
        : data.sites || data.data?.sites || data.data || [];

      if (!Array.isArray(siteList)) {
        throw new Error("Unexpected sites API response");
      }

      setSites(siteList);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load sites"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSites();
  }, []);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: name === "totalWorkers"
        ? Number(value)
        : value
    }));
  };

  // Open add form
  const openAddForm = () => {
    setEditingId(null);
    setForm(initialForm);
    setError("");
    setShowForm(true);
  };

  // Open edit form
  const openEditForm = (site) => {
    setEditingId(site._id);

    setForm({
      siteName: site.siteName || "",
      siteCode: site.siteCode || "",
      location: site.location || "",
      description: site.description || "",
      startDate: site.startDate
        ? new Date(site.startDate).toISOString().slice(0, 10)
        : "",
      expectedEndDate: site.expectedEndDate
        ? new Date(site.expectedEndDate).toISOString().slice(0, 10)
        : "",
      status: site.status || "active",
      totalWorkers: site.totalWorkers || 0
    });

    setError("");
    setShowForm(true);
  };

  // Close form
  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(initialForm);
    setError("");
  };

  // Create or update site
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      const payload = {
        ...form,
        totalWorkers: Number(form.totalWorkers)
      };

      if (!payload.startDate) delete payload.startDate;
      if (!payload.expectedEndDate) delete payload.expectedEndDate;

      if (editingId) {
        await api.put(`/sites/${editingId}`, payload);
      } else {
        await api.post("/sites", payload);
      }

      closeForm();
      await fetchSites();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save site. Please check your details."
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete site
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this site?"
    );

    if (!confirmed) return;

    try {
      setError("");
      await api.delete(`/sites/${id}`);
      await fetchSites();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to delete site"
      );
    }
  };

  // Search filter
  const filteredSites = sites.filter((site) => {
    const searchText = search.toLowerCase();

    return (
      site.siteName?.toLowerCase().includes(searchText) ||
      site.siteCode?.toLowerCase().includes(searchText) ||
      site.location?.toLowerCase().includes(searchText) ||
      site.status?.toLowerCase().includes(searchText)
    );
  });

  const activeCount = sites.filter(
    (site) => site.status === "active"
  ).length;

  const completedCount = sites.filter(
    (site) => site.status === "completed"
  ).length;

  const totalWorkers = sites.reduce(
    (total, site) => total + Number(site.totalWorkers || 0),
    0
  );

  return (
    <div className="sites-page">

      {/* Header */}
      <div className="sites-header">
        <div>
          <button
            className="sites-back-button"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft size={17} />
            Dashboard
          </button>

          <span className="sites-eyebrow">
            CONSTRUCTION SAFETY MANAGEMENT
          </span>

          <h1>Site Management</h1>

          <p>
            Manage and monitor all your construction sites.
          </p>
        </div>

        <div className="sites-header-actions">
          <button
            className="sites-refresh-button"
            onClick={fetchSites}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          <button
            className="sites-add-button"
            onClick={openAddForm}
          >
            <Plus size={19} />
            Add New Site
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="sites-stats">

        <div className="site-stat-card">
          <div className="site-stat-icon blue">
            <Building2 />
          </div>
          <div>
            <p>Total Sites</p>
            <h2>{sites.length}</h2>
          </div>
        </div>

        <div className="site-stat-card">
          <div className="site-stat-icon green">
            <Building2 />
          </div>
          <div>
            <p>Active Sites</p>
            <h2>{activeCount}</h2>
          </div>
        </div>

        <div className="site-stat-card">
          <div className="site-stat-icon purple">
            <Users />
          </div>
          <div>
            <p>Total Workers</p>
            <h2>{totalWorkers}</h2>
          </div>
        </div>

        <div className="site-stat-card">
          <div className="site-stat-icon orange">
            <CalendarDays />
          </div>
          <div>
            <p>Completed Sites</p>
            <h2>{completedCount}</h2>
          </div>
        </div>

      </div>

      {/* Error */}
      {error && (
        <div className="sites-error">
          {error}
        </div>
      )}

      {/* Search and List */}
      <div className="sites-content">

        <div className="sites-toolbar">
          <div>
            <h2>All Construction Sites</h2>
            <p>View and manage your registered sites.</p>
          </div>

          <div className="sites-search">
            <Search size={19} />
            <input
              type="text"
              placeholder="Search sites..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="sites-message">
            <div className="sites-loader"></div>
            <p>Loading construction sites...</p>
          </div>
        ) : filteredSites.length === 0 ? (
          <div className="sites-empty">
            <div className="sites-empty-icon">
              <Building2 size={35} />
            </div>

            <h3>
              {search ? "No matching sites found" : "No Sites Added Yet"}
            </h3>

            <p>
              {search
                ? "Try searching with another name or location."
                : "Start managing your construction projects by adding your first site."}
            </p>

            {!search && (
              <button
                className="sites-add-button"
                onClick={openAddForm}
              >
                <Plus size={18} />
                Create First Site
              </button>
            )}
          </div>
        ) : (
          <div className="sites-grid">
            {filteredSites.map((site) => (
              <div className="site-card" key={site._id}>

                <div className="site-card-top">
                  <div className="site-card-icon">
                    <Building2 size={23} />
                  </div>

                  <span className={`site-status ${site.status}`}>
                    {site.status}
                  </span>
                </div>

                <h3>{site.siteName}</h3>

                <span className="site-code">
                  Site Code: {site.siteCode}
                </span>

                <div className="site-card-detail">
                  <MapPin size={17} />
                  <span>{site.location}</span>
                </div>

                <div className="site-card-detail">
                  <Users size={17} />
                  <span>{site.totalWorkers || 0} Workers</span>
                </div>

                <div className="site-card-detail">
                  <CalendarDays size={17} />
                  <span>
                    {site.startDate
                      ? new Date(site.startDate).toLocaleDateString()
                      : "Start date not set"}
                  </span>
                </div>

                {site.description && (
                  <p className="site-description">
                    {site.description}
                  </p>
                )}

                <div className="site-card-actions">
                  <button
                    className="site-edit-button"
                    onClick={() => openEditForm(site)}
                  >
                    <Pencil size={16} />
                    Edit
                  </button>

                  <button
                    className="site-delete-button"
                    onClick={() => handleDelete(site._id)}
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>
                </div>

              </div>
            ))}
          </div>
        )}

      </div>

      {/* Add/Edit Modal */}
      {showForm && (
        <div
          className="site-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeForm();
          }}
        >
          <div className="site-modal">

            <div className="site-modal-header">
              <div>
                <h2>
                  {editingId ? "Edit Construction Site" : "Add New Site"}
                </h2>
                <p>Enter the construction site information.</p>
              </div>

              <button
                className="site-modal-close"
                onClick={closeForm}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="site-form-grid">

                <div className="site-form-group">
                  <label>Site Name *</label>
                  <input
                    type="text"
                    name="siteName"
                    value={form.siteName}
                    onChange={handleChange}
                    placeholder="Example: City Mall Project"
                    required
                  />
                </div>

                <div className="site-form-group">
                  <label>Site Code *</label>
                  <input
                    type="text"
                    name="siteCode"
                    value={form.siteCode}
                    onChange={handleChange}
                    placeholder="Example: SITE-001"
                    required
                  />
                </div>

                <div className="site-form-group full">
                  <label>Site Location *</label>
                  <input
                    type="text"
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    placeholder="Enter complete site address"
                    required
                  />
                </div>

                <div className="site-form-group">
                  <label>Start Date</label>
                  <input
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleChange}
                  />
                </div>

                <div className="site-form-group">
                  <label>Expected End Date</label>
                  <input
                    type="date"
                    name="expectedEndDate"
                    value={form.expectedEndDate}
                    onChange={handleChange}
                  />
                </div>

                <div className="site-form-group">
                  <label>Site Status</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="site-form-group">
                  <label>Total Workers</label>
                  <input
                    type="number"
                    name="totalWorkers"
                    min="0"
                    value={form.totalWorkers}
                    onChange={handleChange}
                  />
                </div>

                <div className="site-form-group full">
                  <label>Description</label>
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Describe this construction project..."
                    rows="4"
                  />
                </div>

              </div>

              {error && (
                <div className="sites-error modal-error">
                  {error}
                </div>
              )}

              <div className="site-form-actions">
                <button
                  type="button"
                  className="site-cancel-button"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="sites-add-button"
                  disabled={saving}
                >
                  <Save size={17} />
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Site"
                      : "Create Site"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default Sites;
