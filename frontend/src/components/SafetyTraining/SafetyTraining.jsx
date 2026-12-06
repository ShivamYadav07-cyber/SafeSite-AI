
import { useEffect, useRef, useState } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  Edit,
  Trash2,
  X,
  GraduationCap,
  Award,
  AlertTriangle,
  CheckCircle,
  Clock,
  Eye,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import api from "../../services/api";
import "./SafetyTraining.css";

const initialForm = {
  worker: "",
  trainingName: "",
  trainerName: "",
  trainingDate: "",
  certificateIssueDate: "",
  certificateExpiryDate: "",
  notes: "",
};

const formatDate = (date) => {
  if (!date) return "N/A";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "N/A";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getInputDate = (date) => {
  if (!date) return "";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "";

  return parsedDate.toISOString().split("T")[0];
};

const escapeHTML = (value) => {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };

    return entities[character];
  });
};

const SafetyTraining = () => {
  const [trainings, setTrainings] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [stats, setStats] = useState({
    totalTrainings: 0,
    validCertificates: 0,
    expiringCertificates: 0,
    expiredCertificates: 0,
  });

  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [selectedCertificate, setSelectedCertificate] = useState(null);

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  const qrContainerRef = useRef(null);

  // Certificate verification URL
  const getVerificationUrl = (certificateNumber) => {
    return `${window.location.origin}/verify-certificate?number=${encodeURIComponent(
      certificateNumber
    )}`;
  };

  // Normalize API responses
  const normalizeArray = (response, key) => {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.[key])) return response[key];
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.data?.[key])) {
      return response.data[key];
    }

    return [];
  };

  // Fetch all data
  const fetchData = async () => {
    try {
      setLoading(true);

      const [trainingResponse, workerResponse, statsResponse] =
        await Promise.all([
          api.get("/trainings"),
          api.get("/workers"),
          api.get("/trainings/stats"),
        ]);

      const trainingData = normalizeArray(
        trainingResponse.data,
        "trainings"
      );

      const workerData = normalizeArray(
        workerResponse.data,
        "workers"
      );

      const statsData =
        statsResponse.data?.stats ||
        statsResponse.data?.data ||
        statsResponse.data ||
        {};

      setTrainings(trainingData);
      setWorkers(workerData);

      setStats({
        totalTrainings:
          statsData.totalTrainings ??
          statsData.total ??
          trainingData.length,

        validCertificates:
          statsData.validCertificates ??
          statsData.valid ??
          0,

        expiringCertificates:
          statsData.expiringCertificates ??
          statsData.expiringSoon ??
          0,

        expiredCertificates:
          statsData.expiredCertificates ??
          statsData.expired ??
          0,
      });
    } catch (error) {
      console.error("Safety training fetch error:", error);

      alert(
        error.response?.data?.message ||
          "Unable to load safety training data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Form input handler
  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Reset form
  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
    setShowForm(false);
  };

  // Open add form
  const handleAdd = () => {
    setForm(initialForm);
    setEditingId(null);
    setShowForm(true);
  };

  // Open edit form
  const handleEdit = (training) => {
    setEditingId(training._id);

    setForm({
      worker: training.worker?._id || training.worker || "",
      trainingName: training.trainingName || "",
      trainerName: training.trainerName || "",
      trainingDate: getInputDate(training.trainingDate),
      certificateIssueDate: getInputDate(
        training.certificateIssueDate
      ),
      certificateExpiryDate: getInputDate(
        training.certificateExpiryDate
      ),
      notes: training.notes || "",
    });

    setShowForm(true);
  };

  // Submit form
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (
      !form.worker ||
      !form.trainingName.trim() ||
      !form.trainerName.trim() ||
      !form.trainingDate
    ) {
      alert("Please fill all required fields.");
      return;
    }

    if (
      form.certificateIssueDate &&
      form.certificateExpiryDate &&
      new Date(form.certificateExpiryDate) <
        new Date(form.certificateIssueDate)
    ) {
      alert("Certificate expiry date cannot be before issue date.");
      return;
    }

    try {
      setSubmitting(true);

      const payload = {
        ...form,
        trainingName: form.trainingName.trim(),
        trainerName: form.trainerName.trim(),
      };

      if (editingId) {
        await api.put(`/trainings/${editingId}`, payload);
        alert("Training record updated successfully.");
      } else {
        await api.post("/trainings", payload);
        alert("Training record added successfully.");
      }

      resetForm();
      await fetchData();
    } catch (error) {
      console.error("Training save error:", error);

      alert(
        error.response?.data?.message ||
          "Unable to save training record."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Delete training
  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this training record?"
    );

    if (!confirmDelete) return;

    try {
      await api.delete(`/trainings/${id}`);

      alert("Training record deleted successfully.");

      if (selectedCertificate?._id === id) {
        setSelectedCertificate(null);
      }

      await fetchData();
    } catch (error) {
      console.error("Training delete error:", error);

      alert(
        error.response?.data?.message ||
          "Unable to delete training record."
      );
    }
  };

  // Open certificate preview
  const openCertificate = (training) => {
    setSelectedCertificate(training);
  };

  // Print certificate with QR code
  const handlePrintCertificate = () => {
    if (!selectedCertificate) {
      alert("Please select a certificate first.");
      return;
    }

    const training = selectedCertificate;
    const certificateNumber = training.certificateNumber;

    if (!certificateNumber) {
      alert("Certificate number is not available.");
      return;
    }

    const qrCodeSVG =
      qrContainerRef.current?.querySelector("svg")?.outerHTML || "";

    if (!qrCodeSVG) {
      alert("QR Code is not ready. Please try again.");
      return;
    }

    const workerName =
      training.worker?.name || "Worker";

    const employeeId =
      training.worker?.employeeId || "N/A";

    const siteName =
      training.site?.siteName ||
      training.site?.name ||
      "N/A";

    const verificationUrl =
      getVerificationUrl(certificateNumber);

    const printWindow = window.open(
      "",
      "_blank",
      "width=1000,height=800"
    );

    if (!printWindow) {
      alert("Please allow pop-ups to print the certificate.");
      return;
    }

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Safety Training Certificate</title>

        <style>
          * {
            box-sizing: border-box;
          }

          body {
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 30px;
            color: #1e293b;
          }

          .certificate {
            width: 100%;
            max-width: 900px;
            min-height: 650px;
            margin: auto;
            padding: 35px;
            border: 8px double #1e3a8a;
            text-align: center;
          }

          .heading {
            color: #1e3a8a;
            font-size: 30px;
            margin-bottom: 8px;
          }

          .subtitle {
            color: #64748b;
            font-size: 14px;
          }

          .award {
            font-size: 48px;
            margin: 20px 0;
          }

          .worker-name {
            font-size: 30px;
            font-weight: bold;
            color: #0f172a;
            margin: 20px 0;
          }

          .details {
            max-width: 650px;
            margin: 25px auto;
            text-align: left;
          }

          .details p {
            padding: 8px;
            border-bottom: 1px solid #e2e8f0;
            font-size: 14px;
          }

          .qr-section {
            margin: 20px auto;
            text-align: center;
          }

          .qr-section svg {
            width: 130px;
            height: 130px;
          }

          .qr-section p {
            font-size: 12px;
            color: #475569;
          }

          .qr-section small {
            font-size: 11px;
          }

          .signatures {
            display: flex;
            justify-content: space-between;
            margin-top: 45px;
          }

          .signature {
            width: 200px;
            border-top: 1px solid #334155;
            padding-top: 8px;
            font-size: 12px;
          }

          @media print {
            body {
              padding: 10px;
            }

            .certificate {
              min-height: 0;
              break-inside: avoid;
            }
          }
        </style>
      </head>

      <body>
        <div class="certificate">

          <h1 class="heading">
            SAFETY TRAINING CERTIFICATE
          </h1>

          <p class="subtitle">
            SiteSafe AI - Construction Safety Management Platform
          </p>

          <div class="award">🏆</div>

          <p>This certificate is proudly presented to</p>

          <div class="worker-name">
            ${escapeHTML(workerName)}
          </div>

          <p>
            For successfully completing the safety training program.
          </p>

          <div class="details">
            <p>
              <strong>Employee ID:</strong>
              ${escapeHTML(employeeId)}
            </p>

            <p>
              <strong>Training Name:</strong>
              ${escapeHTML(training.trainingName)}
            </p>

            <p>
              <strong>Trainer Name:</strong>
              ${escapeHTML(training.trainerName)}
            </p>

            <p>
              <strong>Training Date:</strong>
              ${escapeHTML(formatDate(training.trainingDate))}
            </p>

            <p>
              <strong>Issue Date:</strong>
              ${escapeHTML(formatDate(training.certificateIssueDate))}
            </p>

            <p>
              <strong>Expiry Date:</strong>
              ${escapeHTML(formatDate(training.certificateExpiryDate))}
            </p>

            <p>
              <strong>Site:</strong>
              ${escapeHTML(siteName)}
            </p>

            <p>
              <strong>Certificate Number:</strong>
              ${escapeHTML(certificateNumber)}
            </p>
          </div>

          <div class="qr-section">
            ${qrCodeSVG}

            <h3>Verify Certificate</h3>

            <p>
              Scan this QR code to verify certificate authenticity.
            </p>

            <small>${escapeHTML(certificateNumber)}</small>
          </div>

          <div class="signatures">
            <div class="signature">
              Authorized Signature
            </div>

            <div class="signature">
              Training Coordinator
            </div>
          </div>

        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };

  // Search and filter
  const filteredTrainings = trainings.filter((training) => {
    const workerName =
      training.worker?.name || "";

    const certificateNumber =
      training.certificateNumber || "";

    const matchesSearch = [
      workerName,
      training.trainingName,
      training.trainerName,
      certificateNumber,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());

    const status = (
      training.certificateStatus || "No Expiry"
    ).toLowerCase();

    const matchesStatus =
      filterStatus === "all" ||
      status === filterStatus.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  // Certificate status badge
  const getStatusBadge = (status) => {
    const normalized = (status || "No Expiry").toLowerCase();

    if (normalized === "valid" || normalized === "no expiry") {
      return (
        <span className="status-badge valid">
          <CheckCircle size={14} />
          {status || "No Expiry"}
        </span>
      );
    }

    if (normalized === "expired") {
      return (
        <span className="status-badge expired">
          <AlertTriangle size={14} />
          Expired
        </span>
      );
    }

    if (normalized === "expiring soon") {
      return (
        <span className="status-badge expiring">
          <Clock size={14} />
          Expiring Soon
        </span>
      );
    }

    return (
      <span className="status-badge">
        {status || "Unknown"}
      </span>
    );
  };

  return (
    <div className="safety-training-page">

      {/* PAGE HEADER */}
      <div className="page-header">
        <div>
          <h1>
            <GraduationCap size={28} />
            Safety Training
          </h1>

          <p>
            Manage worker safety training and certificates.
          </p>
        </div>

        <div className="header-actions">
          <button
            className="refresh-btn"
            onClick={fetchData}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            className="primary-btn"
            onClick={handleAdd}
          >
            <Plus size={17} />
            Add Training
          </button>
        </div>
      </div>

      {/* STATISTICS */}
      <div className="training-stats">

        <div className="stat-card">
          <div className="stat-icon blue">
            <GraduationCap />
          </div>

          <div>
            <h3>{stats.totalTrainings}</h3>
            <p>Total Trainings</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">
            <CheckCircle />
          </div>

          <div>
            <h3>{stats.validCertificates}</h3>
            <p>Valid Certificates</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon orange">
            <Clock />
          </div>

          <div>
            <h3>{stats.expiringCertificates}</h3>
            <p>Expiring Soon</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon red">
            <AlertTriangle />
          </div>

          <div>
            <h3>{stats.expiredCertificates}</h3>
            <p>Expired Certificates</p>
          </div>
        </div>

      </div>

      {/* SEARCH AND FILTER */}
      <div className="training-toolbar">

        <div className="search-box">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search worker, training or certificate..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={filterStatus}
          onChange={(event) => setFilterStatus(event.target.value)}
        >
          <option value="all">All Certificates</option>
          <option value="valid">Valid</option>
          <option value="expiring soon">Expiring Soon</option>
          <option value="expired">Expired</option>
          <option value="no expiry">No Expiry</option>
        </select>

      </div>

      {/* TRAINING TABLE */}
      <div className="training-table-container">

        <div className="table-heading">
          <h2>Training Records</h2>
          <span>{filteredTrainings.length} Records</span>
        </div>

        {loading ? (
          <div className="loading-state">
            <RefreshCw className="spin" size={24} />
            <p>Loading training records...</p>
          </div>
        ) : filteredTrainings.length === 0 ? (
          <div className="empty-state">
            <GraduationCap size={42} />
            <h3>No Training Records Found</h3>
            <p>Add a training record to get started.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="training-table">
              <thead>
                <tr>
                  <th>Worker</th>
                  <th>Training</th>
                  <th>Trainer</th>
                  <th>Training Date</th>
                  <th>Certificate Number</th>
                  <th>Expiry Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredTrainings.map((training) => (
                  <tr key={training._id}>

                    <td>
                      <strong>
                        {training.worker?.name || "Unknown Worker"}
                      </strong>

                      <small>
                        {training.worker?.employeeId || ""}
                      </small>
                    </td>

                    <td>{training.trainingName}</td>

                    <td>{training.trainerName}</td>

                    <td>
                      {formatDate(training.trainingDate)}
                    </td>

                    <td>
                      <span className="certificate-number">
                        {training.certificateNumber || "N/A"}
                      </span>
                    </td>

                    <td>
                      {formatDate(training.certificateExpiryDate)}
                    </td>

                    <td>
                      {getStatusBadge(training.certificateStatus)}
                    </td>

                    <td>
                      <div className="action-buttons">

                        <button
                          title="View Certificate"
                          className="view-action"
                          onClick={() => openCertificate(training)}
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          title="Edit Training"
                          className="edit-action"
                          onClick={() => handleEdit(training)}
                        >
                          <Edit size={16} />
                        </button>

                        <button
                          title="Delete Training"
                          className="delete-action"
                          onClick={() => handleDelete(training._id)}
                        >
                          <Trash2 size={16} />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

      {/* ADD / EDIT MODAL */}
      {showForm && (
        <div className="training-modal-overlay">

          <div className="training-modal">

            <div className="modal-header">
              <div>
                <h2>
                  {editingId ? "Edit Training" : "Add Safety Training"}
                </h2>

                <p>
                  Enter worker training and certificate details.
                </p>
              </div>

              <button
                className="close-btn"
                onClick={resetForm}
              >
                <X />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="form-group">
                <label>Worker *</label>

                <select
                  name="worker"
                  value={form.worker}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Worker</option>

                  {workers.map((worker) => (
                    <option
                      key={worker._id}
                      value={worker._id}
                    >
                      {worker.name} ({worker.employeeId})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-row">

                <div className="form-group">
                  <label>Training Name *</label>

                  <input
                    type="text"
                    name="trainingName"
                    value={form.trainingName}
                    onChange={handleChange}
                    placeholder="e.g. Fire Safety Training"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Trainer Name *</label>

                  <input
                    type="text"
                    name="trainerName"
                    value={form.trainerName}
                    onChange={handleChange}
                    placeholder="Enter trainer name"
                    required
                  />
                </div>

              </div>

              <div className="form-row">

                <div className="form-group">
                  <label>Training Date *</label>

                  <input
                    type="date"
                    name="trainingDate"
                    value={form.trainingDate}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Certificate Issue Date</label>

                  <input
                    type="date"
                    name="certificateIssueDate"
                    value={form.certificateIssueDate}
                    onChange={handleChange}
                  />
                </div>

              </div>

              <div className="form-group">
                <label>Certificate Expiry Date</label>

                <input
                  type="date"
                  name="certificateExpiryDate"
                  value={form.certificateExpiryDate}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label>Notes</label>

                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  rows="3"
                  placeholder="Additional training information..."
                />
              </div>

              <div className="form-note">
                <ShieldCheck size={16} />

                Certificate number will be generated automatically
                when a new training record is created.
              </div>

              <div className="modal-actions">

                <button
                  type="button"
                  className="cancel-btn"
                  onClick={resetForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={submitting}
                >
                  {submitting
                    ? "Saving..."
                    : editingId
                    ? "Update Training"
                    : "Save Training"}
                </button>

              </div>

            </form>

          </div>
        </div>
      )}

      {/* CERTIFICATE PREVIEW MODAL */}
      {selectedCertificate && (
        <div className="certificate-modal-overlay">

          <div className="certificate-preview-modal">

            <div className="certificate-modal-header">
              <h2>
                <Award size={22} />
                Certificate Preview
              </h2>

              <button
                className="close-btn"
                onClick={() => setSelectedCertificate(null)}
              >
                <X />
              </button>
            </div>

            <div className="certificate-paper">

              <div className="certificate-border">

                <div className="certificate-heading">
                  <ShieldCheck size={42} />

                  <h1>SAFETY TRAINING CERTIFICATE</h1>

                  <p>
                    SiteSafe AI - Construction Safety Management Platform
                  </p>
                </div>

                <div className="certificate-award">
                  <Award size={55} />
                </div>

                <p className="certificate-presented">
                  This certificate is proudly presented to
                </p>

                <h2 className="certificate-worker-name">
                  {selectedCertificate.worker?.name || "Worker"}
                </h2>

                <p className="certificate-description">
                  For successfully completing the safety training program.
                </p>

                <div className="certificate-details">

                  <div>
                    <span>Employee ID</span>
                    <strong>
                      {selectedCertificate.worker?.employeeId || "N/A"}
                    </strong>
                  </div>

                  <div>
                    <span>Training Name</span>
                    <strong>
                      {selectedCertificate.trainingName}
                    </strong>
                  </div>

                  <div>
                    <span>Trainer Name</span>
                    <strong>
                      {selectedCertificate.trainerName}
                    </strong>
                  </div>

                  <div>
                    <span>Training Date</span>
                    <strong>
                      {formatDate(selectedCertificate.trainingDate)}
                    </strong>
                  </div>

                  <div>
                    <span>Issue Date</span>
                    <strong>
                      {formatDate(selectedCertificate.certificateIssueDate)}
                    </strong>
                  </div>

                  <div>
                    <span>Expiry Date</span>
                    <strong>
                      {formatDate(selectedCertificate.certificateExpiryDate)}
                    </strong>
                  </div>

                  <div>
                    <span>Certificate Number</span>
                    <strong>
                      {selectedCertificate.certificateNumber || "N/A"}
                    </strong>
                  </div>

                </div>

                {/* CERTIFICATE QR CODE */}
                {selectedCertificate.certificateNumber && (
                  <div className="certificate-qr-section">

                    <div ref={qrContainerRef}>
                      <QRCodeSVG
                        value={getVerificationUrl(
                          selectedCertificate.certificateNumber
                        )}
                        size={130}
                        level="H"
                        includeMargin={true}
                      />
                    </div>

                    <h4>Verify Certificate</h4>

                    <p>
                      Scan this QR code to verify certificate authenticity.
                    </p>

                    <small>
                      {selectedCertificate.certificateNumber}
                    </small>

                  </div>
                )}

                <div className="certificate-signatures">

                  <div>
                    <span></span>
                    <p>Authorized Signature</p>
                  </div>

                  <div>
                    <span></span>
                    <p>Training Coordinator</p>
                  </div>

                </div>

              </div>
            </div>

            <div className="certificate-preview-actions">

              <button
                className="cancel-btn"
                onClick={() => setSelectedCertificate(null)}
              >
                Close
              </button>

              <button
                className="primary-btn"
                onClick={handlePrintCertificate}
              >
                <Printer size={17} />
                Print / Save PDF
              </button>

            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default SafetyTraining;
