
import { useEffect, useState } from "react";
import {
  Users,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  MapPin,
  Phone,
  Mail,
  CalendarDays,
  X,
  Save,
  ArrowLeft,
  ShieldCheck,
  ShieldAlert
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./Workers.css";

const initialForm = {
  name: "",
  employeeId: "",
  email: "",
  phone: "",
  jobRole: "",
  site: "",
  joiningDate: "",
  status: "active",
  safetyTrainingCompleted: false
};

function Workers() {
  const navigate = useNavigate();

  const [workers, setWorkers] = useState([]);
  const [sites, setSites] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);

  // Get response array safely
  const getArray = (data, key) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.[key])) return data[key];
    if (Array.isArray(data?.data?.[key])) return data.data[key];
    if (Array.isArray(data?.data)) return data.data;
    return [];
  };

  // Fetch workers and sites
  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [workerResponse, siteResponse] = await Promise.all([
        api.get("/workers"),
        api.get("/sites")
      ]);

      setWorkers(getArray(workerResponse.data, "workers"));
      setSites(getArray(siteResponse.data, "sites"));
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load workers and sites."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Input handler
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value
    }));
  };

  // Add worker form
  const openAddForm = () => {
    setEditingId(null);
    setForm(initialForm);
    setError("");
    setShowForm(true);
  };

  // Edit worker form
  const openEditForm = (worker) => {
    setEditingId(worker._id);

    setForm({
      name: worker.name || "",
      employeeId: worker.employeeId || "",
      email: worker.email || "",
      phone: worker.phone || "",
      jobRole: worker.jobRole || "",
      site: worker.site?._id || worker.site || "",
      joiningDate: worker.joiningDate
        ? new Date(worker.joiningDate).toISOString().slice(0, 10)
        : "",
      status: worker.status || "active",
      safetyTrainingCompleted: Boolean(
        worker.safetyTrainingCompleted
      )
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

  // Create or update worker
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      const payload = {
        ...form,
        safetyTrainingCompleted: Boolean(
          form.safetyTrainingCompleted
        )
      };

      if (!payload.joiningDate) {
        delete payload.joiningDate;
      }

      if (editingId) {
        await api.put(`/workers/${editingId}`, payload);
      } else {
        await api.post("/workers", payload);
      }

      closeForm();
      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save worker. Please check the details."
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete worker
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this worker?"
    );

    if (!confirmed) return;

    try {
      setError("");
      await api.delete(`/workers/${id}`);
      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to delete worker."
      );
    }
  };

  // Get site name
  const getSiteName = (worker) => {
    if (worker.site && typeof worker.site === "object") {
      return worker.site.siteName || "Assigned Site";
    }

    const foundSite = sites.find(
      (site) => site._id === worker.site
    );

    return foundSite?.siteName || "Site not found";
  };

  // Search workers
  const filteredWorkers = workers.filter((worker) => {
    const query = search.toLowerCase();

    return (
      worker.name?.toLowerCase().includes(query) ||
      worker.employeeId?.toLowerCase().includes(query) ||
      worker.jobRole?.toLowerCase().includes(query) ||
      worker.phone?.toLowerCase().includes(query) ||
      getSiteName(worker).toLowerCase().includes(query)
    );
  });

  // Statistics
  const activeCount = workers.filter(
    (worker) => worker.status === "active"
  ).length;

  const inactiveCount = workers.filter(
    (worker) => worker.status === "inactive"
  ).length;

  const trainedCount = workers.filter(
    (worker) => worker.safetyTrainingCompleted
  ).length;

  return (
    <div className="workers-page">

      {/* Header */}
      <div className="workers-header">
        <div>
          <button
            className="workers-back-button"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft size={17} />
            Dashboard
          </button>

          <span className="workers-eyebrow">
            CONSTRUCTION SAFETY MANAGEMENT
          </span>

          <h1>Worker Management</h1>

          <p>
            Manage your construction workforce and safety records.
          </p>
        </div>

        <div className="workers-header-actions">
          <button
            className="workers-refresh-button"
            onClick={fetchData}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          <button
            className="workers-add-button"
            onClick={openAddForm}
          >
            <Plus size={19} />
            Add New Worker
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="workers-stats">

        <div className="worker-stat-card">
          <div className="worker-stat-icon blue">
            <Users />
          </div>
          <div>
            <p>Total Workers</p>
            <h2>{workers.length}</h2>
          </div>
        </div>

        <div className="worker-stat-card">
          <div className="worker-stat-icon green">
            <ShieldCheck />
          </div>
          <div>
            <p>Active Workers</p>
            <h2>{activeCount}</h2>
          </div>
        </div>

        <div className="worker-stat-card">
          <div className="worker-stat-icon orange">
            <Users />
          </div>
          <div>
            <p>Inactive Workers</p>
            <h2>{inactiveCount}</h2>
          </div>
        </div>

        <div className="worker-stat-card">
          <div className="worker-stat-icon purple">
            <ShieldCheck />
          </div>
          <div>
            <p>Safety Trained</p>
            <h2>{trainedCount}</h2>
          </div>
        </div>

      </div>

      {/* Error */}
      {error && (
        <div className="workers-error">
          {error}
        </div>
      )}

      {/* Worker List */}
      <div className="workers-content">

        <div className="workers-toolbar">
          <div>
            <h2>All Workers</h2>
            <p>View and manage your registered workforce.</p>
          </div>

          <div className="workers-search">
            <Search size={19} />
            <input
              type="text"
              placeholder="Search by name, ID, role or site..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="workers-message">
            <div className="workers-loader"></div>
            <p>Loading workers...</p>
          </div>
        ) : filteredWorkers.length === 0 ? (
          <div className="workers-empty">
            <div className="workers-empty-icon">
              <Users size={35} />
            </div>

            <h3>
              {search
                ? "No matching workers found"
                : "No Workers Added Yet"}
            </h3>

            <p>
              {search
                ? "Try another search keyword."
                : "Add your first worker and assign them to a construction site."}
            </p>

            {!search && (
              <button
                className="workers-add-button"
                onClick={openAddForm}
              >
                <Plus size={18} />
                Add First Worker
              </button>
            )}
          </div>
        ) : (
          <div className="workers-grid">
            {filteredWorkers.map((worker) => (
              <div className="worker-card" key={worker._id}>

                <div className="worker-card-top">
                  <div className="worker-avatar">
                    {worker.name?.charAt(0)?.toUpperCase() || "W"}
                  </div>

                  <span className={`worker-status ${worker.status}`}>
                    {worker.status}
                  </span>
                </div>

                <h3>{worker.name}</h3>

                <span className="worker-id">
                  ID: {worker.employeeId}
                </span>

                <div className="worker-detail">
                  <Users size={16} />
                  <span>{worker.jobRole}</span>
                </div>

                <div className="worker-detail">
                  <MapPin size={16} />
                  <span>{getSiteName(worker)}</span>
                </div>

                <div className="worker-detail">
                  <Phone size={16} />
                  <span>{worker.phone}</span>
                </div>

                {worker.email && (
                  <div className="worker-detail">
                    <Mail size={16} />
                    <span>{worker.email}</span>
                  </div>
                )}

                <div className="worker-detail">
                  <CalendarDays size={16} />
                  <span>
                    {worker.joiningDate
                      ? new Date(worker.joiningDate).toLocaleDateString()
                      : "Joining date not set"}
                  </span>
                </div>

                <div className={`worker-training ${
                  worker.safetyTrainingCompleted
                    ? "trained"
                    : "not-trained"
                }`}>
                  {worker.safetyTrainingCompleted
                    ? <ShieldCheck size={16} />
                    : <ShieldAlert size={16} />
                  }

                  {worker.safetyTrainingCompleted
                    ? "Safety Training Completed"
                    : "Safety Training Pending"
                  }
                </div>

                <div className="worker-card-actions">
                  <button
                    className="worker-edit-button"
                    onClick={() => openEditForm(worker)}
                  >
                    <Pencil size={16} />
                    Edit
                  </button>

                  <button
                    className="worker-delete-button"
                    onClick={() => handleDelete(worker._id)}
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

      {/* Add/Edit Worker Modal */}
      {showForm && (
        <div
          className="worker-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeForm();
          }}
        >
          <div className="worker-modal">

            <div className="worker-modal-header">
              <div>
                <h2>
                  {editingId ? "Edit Worker" : "Add New Worker"}
                </h2>
                <p>
                  Enter worker details and assign a construction site.
                </p>
              </div>

              <button
                className="worker-modal-close"
                onClick={closeForm}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="worker-form-grid">

                <div className="worker-form-group">
                  <label>Worker Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter full name"
                    required
                  />
                </div>

                <div className="worker-form-group">
                  <label>Employee ID *</label>
                  <input
                    type="text"
                    name="employeeId"
                    value={form.employeeId}
                    onChange={handleChange}
                    placeholder="Example: EMP-001"
                    required
                  />
                </div>

                <div className="worker-form-group">
                  <label>Phone Number *</label>
                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                    required
                  />
                </div>

                <div className="worker-form-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="worker@example.com"
                  />
                </div>

                <div className="worker-form-group">
                  <label>Job Role *</label>
                  <input
                    type="text"
                    name="jobRole"
                    value={form.jobRole}
                    onChange={handleChange}
                    placeholder="Example: Electrician"
                    required
                  />
                </div>

                <div className="worker-form-group">
                  <label>Assign Construction Site *</label>
                  <select
                    name="site"
                    value={form.site}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select a site</option>

                    {sites.map((site) => (
                      <option key={site._id} value={site._id}>
                        {site.siteName} ({site.siteCode})
                      </option>
                    ))}
                  </select>

                  {sites.length === 0 && (
                    <small>
                      Add a construction site before adding workers.
                    </small>
                  )}
                </div>

                <div className="worker-form-group">
                  <label>Joining Date</label>
                  <input
                    type="date"
                    name="joiningDate"
                    value={form.joiningDate}
                    onChange={handleChange}
                  />
                </div>

                <div className="worker-form-group">
                  <label>Worker Status</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                <div className="worker-form-group full">
                  <label className="worker-checkbox-label">
                    <input
                      type="checkbox"
                      name="safetyTrainingCompleted"
                      checked={form.safetyTrainingCompleted}
                      onChange={handleChange}
                    />
                    <span>
                      Worker has completed safety training
                    </span>
                  </label>
                </div>

              </div>

              {error && (
                <div className="workers-error modal-error">
                  {error}
                </div>
              )}

              <div className="worker-form-actions">
                <button
                  type="button"
                  className="worker-cancel-button"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="workers-add-button"
                  disabled={saving || sites.length === 0}
                >
                  <Save size={17} />

                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Worker"
                      : "Create Worker"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default Workers;
