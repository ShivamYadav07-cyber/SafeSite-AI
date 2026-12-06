
import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import "./Inspections.css";

const defaultChecklist = [
  { item: "Personal Protective Equipment (PPE)", status: "pass", remarks: "" },
  { item: "Scaffolding and Fall Protection", status: "pass", remarks: "" },
  { item: "Electrical Safety", status: "pass", remarks: "" },
  { item: "Fire Safety Equipment", status: "pass", remarks: "" },
];

const emptyForm = {
  title: "",
  site: "",
  inspectionDate: new Date().toISOString().slice(0, 16),
  checklist: defaultChecklist.map((item) => ({ ...item })),
  observations: "",
  recommendations: "",
  status: "completed",
};

const calculateScore = (checklist) => {
  const applicable = checklist.filter(
    (item) => item.status !== "not-applicable"
  );

  if (!applicable.length) return 0;

  const passed = applicable.filter((item) => item.status === "pass").length;

  return Math.round((passed / applicable.length) * 100);
};

const formatDate = (date) => {
  if (!date) return "Not available";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const toDateTimeLocal = (date) => {
  const value = new Date(date || Date.now());
  const offset = value.getTimezoneOffset() * 60000;

  return new Date(value.getTime() - offset).toISOString().slice(0, 16);
};

function Inspections() {
  const [inspections, setInspections] = useState([]);
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [resultFilter, setResultFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [siteFilter, setSiteFilter] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [inspectionResponse, siteResponse] = await Promise.all([
        api.get("/inspections"),
        api.get("/sites"),
      ]);

      setInspections(inspectionResponse.data.inspections || []);
      setSites(siteResponse.data.sites || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load inspections."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredInspections = useMemo(() => {
    return inspections.filter((inspection) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        inspection.title?.toLowerCase().includes(searchText) ||
        inspection.site?.siteName?.toLowerCase().includes(searchText) ||
        inspection.inspector?.name?.toLowerCase().includes(searchText);

      const matchesResult =
        resultFilter === "all" || inspection.result === resultFilter;

      const matchesStatus =
        statusFilter === "all" || inspection.status === statusFilter;

      const matchesSite =
        siteFilter === "all" ||
        inspection.site?._id === siteFilter;

      return (
        matchesSearch &&
        matchesResult &&
        matchesStatus &&
        matchesSite
      );
    });
  }, [inspections, search, resultFilter, statusFilter, siteFilter]);

  const stats = useMemo(() => ({
    total: inspections.length,
    passed: inspections.filter((item) => item.result === "pass").length,
    failed: inspections.filter((item) => item.result === "fail").length,
    pending: inspections.filter((item) => item.status === "pending").length,
  }), [inspections]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      site: sites[0]?._id || "",
      checklist: defaultChecklist.map((item) => ({ ...item })),
    });
    setError("");
    setShowModal(true);
  };

  const openEditModal = (inspection) => {
    setEditingId(inspection._id);

    setForm({
      title: inspection.title || "",
      site: inspection.site?._id || "",
      inspectionDate: toDateTimeLocal(inspection.inspectionDate),
      checklist: (inspection.checklist || []).map((item) => ({
        item: item.item || "",
        status: item.status || "pass",
        remarks: item.remarks || "",
      })),
      observations: inspection.observations || "",
      recommendations: inspection.recommendations || "",
      status: inspection.status || "completed",
    });

    setError("");
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const updateChecklist = (index, field, value) => {
    setForm((previous) => ({
      ...previous,
      checklist: previous.checklist.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value }
          : item
      ),
    }));
  };

  const addChecklistItem = () => {
    setForm((previous) => ({
      ...previous,
      checklist: [
        ...previous.checklist,
        { item: "", status: "pass", remarks: "" },
      ],
    }));
  };

  const removeChecklistItem = (index) => {
    setForm((previous) => ({
      ...previous,
      checklist: previous.checklist.filter(
        (_, itemIndex) => itemIndex !== index
      ),
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.site) {
      setError("Please select a construction site.");
      return;
    }

    if (
      !form.checklist.length ||
      form.checklist.some(
        (item) => !item.item.trim() || !item.status
      )
    ) {
      setError("Please complete every checklist item.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        title: form.title.trim(),
        site: form.site,
        inspectionDate: new Date(form.inspectionDate).toISOString(),
        checklist: form.checklist.map((item) => ({
          item: item.item.trim(),
          status: item.status,
          remarks: item.remarks.trim(),
        })),
        observations: form.observations,
        recommendations: form.recommendations,
        status: form.status,
      };

      if (editingId) {
        await api.put(`/inspections/${editingId}`, payload);
      } else {
        await api.post("/inspections", payload);
      }

      setShowModal(false);
      setEditingId(null);
      setForm(emptyForm);

      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save inspection."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this inspection?"
    );

    if (!confirmed) return;

    try {
      setError("");
      await api.delete(`/inspections/${id}`);
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete inspection."
      );
    }
  };

  const currentScore = calculateScore(form.checklist);

  return (
    <div className="inspections-page">
      <div className="inspections-container">
        <header className="inspections-header">
          <div>
            <span className="inspection-eyebrow">
              CONSTRUCTION SAFETY
            </span>
            <h1>Inspection Management</h1>
            <p>
              Schedule, monitor and manage construction safety inspections.
            </p>
          </div>

          <button
            className="inspection-primary-btn"
            onClick={openCreateModal}
            disabled={!sites.length}
          >
            + Create Inspection
          </button>
        </header>

        {error && !showModal && (
          <div className="inspection-error">{error}</div>
        )}

        <section className="inspection-stats">
          <div className="inspection-stat-card">
            <span>Total Inspections</span>
            <h2>{stats.total}</h2>
            <small>All recorded inspections</small>
          </div>

          <div className="inspection-stat-card passed-stat">
            <span>Passed</span>
            <h2>{stats.passed}</h2>
            <small>Score of 80% or above</small>
          </div>

          <div className="inspection-stat-card failed-stat">
            <span>Failed</span>
            <h2>{stats.failed}</h2>
            <small>Require corrective action</small>
          </div>

          <div className="inspection-stat-card pending-stat">
            <span>Pending</span>
            <h2>{stats.pending}</h2>
            <small>Awaiting completion</small>
          </div>
        </section>

        <section className="inspection-toolbar">
          <input
            type="text"
            placeholder="Search title, site or inspector..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={resultFilter}
            onChange={(e) => setResultFilter(e.target.value)}
          >
            <option value="all">All Results</option>
            <option value="pass">Passed</option>
            <option value="fail">Failed</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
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
        </section>

        <div className="inspection-section-heading">
          <div>
            <h2>Safety Inspections</h2>
            <p>{filteredInspections.length} inspections found</p>
          </div>

          <button
            className="inspection-refresh-btn"
            onClick={loadData}
          >
            ↻ Refresh
          </button>
        </div>

        {loading ? (
          <div className="inspection-empty">
            Loading inspections...
          </div>
        ) : filteredInspections.length === 0 ? (
          <div className="inspection-empty">
            <div className="inspection-empty-icon">☑</div>
            <h3>No inspections found</h3>
            <p>
              Create an inspection or change your search filters.
            </p>
          </div>
        ) : (
          <div className="inspection-list">
            {filteredInspections.map((inspection) => (
              <article
                className="inspection-card"
                key={inspection._id}
              >
                <div className="inspection-card-top">
                  <div className="inspection-badges">
                    <span className={`inspection-result ${inspection.result}`}>
                      {inspection.result === "pass" ? "Passed" : "Failed"}
                    </span>

                    <span className={`inspection-status ${inspection.status}`}>
                      {inspection.status}
                    </span>
                  </div>

                  <span className="inspection-date">
                    {formatDate(inspection.inspectionDate)}
                  </span>
                </div>

                <h3>{inspection.title}</h3>

                <div className="inspection-meta">
                  <span>
                    <strong>Site:</strong>{" "}
                    {inspection.site?.siteName || "Unknown site"}
                  </span>
                  <span>
                    <strong>Inspector:</strong>{" "}
                    {inspection.inspector?.name || "Unknown"}
                  </span>
                </div>

                <div className="inspection-score-area">
                  <div>
                    <span>Safety Score</span>
                    <strong>{inspection.score ?? 0}%</strong>
                  </div>

                  <div className="inspection-progress">
                    <div
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, inspection.score || 0)
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="inspection-checklist-summary">
                  <strong>Checklist</strong>
                  <span>
                    {inspection.checklist?.filter(
                      (item) => item.status === "pass"
                    ).length || 0}{" "}
                    passed / {inspection.checklist?.length || 0} items
                  </span>
                </div>

                {inspection.observations && (
                  <p className="inspection-observation">
                    <strong>Observations:</strong>{" "}
                    {inspection.observations}
                  </p>
                )}

                <div className="inspection-card-actions">
                  <button
                    className="inspection-edit-btn"
                    onClick={() => openEditModal(inspection)}
                  >
                    Edit
                  </button>

                  <button
                    className="inspection-delete-btn"
                    onClick={() => handleDelete(inspection._id)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {showModal && (
          <div className="inspection-modal-overlay">
            <div className="inspection-modal">
              <div className="inspection-modal-header">
                <div>
                  <h2>
                    {editingId ? "Edit Inspection" : "Create Inspection"}
                  </h2>
                  <p>Enter inspection details and safety checklist.</p>
                </div>

                <button
                  className="inspection-close-btn"
                  onClick={closeModal}
                  type="button"
                >
                  ×
                </button>
              </div>

              {error && (
                <div className="inspection-error">{error}</div>
              )}

              <form onSubmit={handleSubmit}>
                <label>Inspection Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Monthly Site Safety Inspection"
                  value={form.title}
                  onChange={(e) => updateForm("title", e.target.value)}
                  required
                />

                <div className="inspection-form-grid">
                  <div>
                    <label>Construction Site *</label>
                    <select
                      value={form.site}
                      onChange={(e) => updateForm("site", e.target.value)}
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

                  <div>
                    <label>Inspection Date *</label>
                    <input
                      type="datetime-local"
                      value={form.inspectionDate}
                      onChange={(e) =>
                        updateForm("inspectionDate", e.target.value)
                      }
                      required
                    />
                  </div>
                </div>

                <div className="inspection-checklist-header">
                  <div>
                    <h3>Safety Checklist</h3>
                    <p>Mark each item according to site conditions.</p>
                  </div>

                  <button
                    type="button"
                    className="inspection-add-item-btn"
                    onClick={addChecklistItem}
                  >
                    + Add Item
                  </button>
                </div>

                <div className="inspection-live-score">
                  <span>Live Safety Score</span>
                  <strong>{currentScore}%</strong>
                  <span className={currentScore >= 80 ? "score-pass" : "score-fail"}>
                    {currentScore >= 80 ? "Pass" : "Fail"}
                  </span>
                </div>

                {form.checklist.map((item, index) => (
                  <div className="inspection-checklist-item" key={index}>
                    <div className="inspection-item-heading">
                      <strong>Checklist Item {index + 1}</strong>

                      <button
                        type="button"
                        onClick={() => removeChecklistItem(index)}
                        className="inspection-remove-item"
                        disabled={form.checklist.length === 1}
                      >
                        Remove
                      </button>
                    </div>

                    <input
                      type="text"
                      placeholder="Enter safety checklist item"
                      value={item.item}
                      onChange={(e) =>
                        updateChecklist(index, "item", e.target.value)
                      }
                      required
                    />

                    <div className="inspection-form-grid">
                      <div>
                        <label>Inspection Result</label>
                        <select
                          value={item.status}
                          onChange={(e) =>
                            updateChecklist(index, "status", e.target.value)
                          }
                        >
                          <option value="pass">Pass</option>
                          <option value="fail">Fail</option>
                          <option value="not-applicable">
                            Not Applicable
                          </option>
                        </select>
                      </div>

                      <div>
                        <label>Remarks</label>
                        <input
                          type="text"
                          placeholder="Optional remarks"
                          value={item.remarks}
                          onChange={(e) =>
                            updateChecklist(index, "remarks", e.target.value)
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))}

                <label>Observations</label>
                <textarea
                  placeholder="Describe the safety observations..."
                  value={form.observations}
                  onChange={(e) =>
                    updateForm("observations", e.target.value)
                  }
                />

                <label>Recommendations</label>
                <textarea
                  placeholder="Enter corrective actions or recommendations..."
                  value={form.recommendations}
                  onChange={(e) =>
                    updateForm("recommendations", e.target.value)
                  }
                />

                <label>Inspection Status</label>
                <select
                  value={form.status}
                  onChange={(e) => updateForm("status", e.target.value)}
                >
                  <option value="completed">Completed</option>
                  <option value="pending">Pending</option>
                </select>

                <div className="inspection-modal-actions">
                  <button
                    type="button"
                    className="inspection-cancel-btn"
                    onClick={closeModal}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="inspection-primary-btn"
                    disabled={saving}
                  >
                    {saving
                      ? "Saving..."
                      : editingId
                      ? "Update Inspection"
                      : "Create Inspection"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Inspections;
